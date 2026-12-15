import * as T from 'three';
import { U, shopUniforms } from '../engine/env.ts';
import {
  beds,
  stops,
  gardenAngle,
  gardenPoint,
  hall,
  houses,
  island,
  lamps,
  origin,
  radius,
  shrubs,
  seats,
  willows,
  trellises,
} from '../../../shared/kruidtuin.ts';
import { modelFile } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { roofClearance } from './roofClearance.ts';

function exterior() {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.71 });
  mat.customProgramCacheKey = () => 'Kruidtuin stone';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.dusk = U.uLamps;
    shader.fragmentShader =
      `
 uniform float dusk;
 float mortarHash(vec2 q){
 vec3 p=fract(q.xyx*vec3(.1071,.1211,.0923));
 p+=dot(p,p.yzx+32.68);
 return fract((p.x+p.y)*p.z);
 }
 ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
 #include <color_fragment>
 vec3 garden=vStreetWorld-vec3(-721.5,23.88,169.6);
 vec2 frame=vec2(dot(garden.xz,vec2(.95913,.28294)),dot(garden.xz,vec2(-.28294,.95913)));
 vec2 stone=vec2(frame.x+frame.y,garden.y);
 if(abs(dFdy(vStreetWorld.y))+abs(dFdx(vStreetWorld.y))<.002)stone=frame;
 float fine=1.-smoothstep(.021,.172,length(fwidth(stone)));
 float grit=mortarHash(floor(stone*68.));
 diffuseColor.rgb*=1.+.19*(grit-.5)*fine;
 if(vColor.r>vColor.g*2.7 && vColor.r<.52){
 vec2 brick=stone*vec2(4.5,12.);
 brick.x+=.5*mod(floor(brick.y),2.);
 vec2 joint=abs(fract(brick)-.5);
 float t=max(smoothstep(.454,.506,joint.x),smoothstep(.397,.51,joint.y));
 diffuseColor.rgb*=.79+.41*mortarHash(floor(brick));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.54,.42),.52*fine*t);
 }
 `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
 if(vColor.b>vColor.r+.039&&garden.y>.3){
 vec3 view=normalize(vStreetWorld-cameraPosition);
 float sky=smoothstep(-.05,.26,view.y+.08*sin(frame.x*1.1));
 float panes=mortarHash(floor(stone*vec2(1.7,1.14)));
 outgoingLight=outgoingLight*.63+mix(mix(vec3(.07,.103,.071),vec3(.33,.46,.54),sky)*(.45+.31*panes),vec3(1.,.51,.19)*(.26+.63*panes),dusk);
 }
 if(vColor.r>.9&&vColor.g>.75&&vColor.b<.56)outgoingLight+=vec3(2.,1.4,.74)*dusk;
 outgoingLight+=diffuseColor.rgb*vec3(.27,.22,.21)*dusk;
 #include <opaque_fragment>
 `,
        );
  };
  return mat;
}
function foliage(clock: { value: number }) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.87, side: T.DoubleSide });
  mat.customProgramCacheKey = () => 'Kruidtuin planting';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = clock;
    shader.uniforms.dusk = U.uLamps;
    shader.vertexShader =
      'uniform float windTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
 #include <begin_vertex>
 #ifdef USE_INSTANCING
 float breeze=sin(instanceMatrix[3].x*1.9+instanceMatrix[3].z*.81+windTime*2.16);
 transformed.x+=.034*breeze*clamp(position.y,0.,1.1);
 #endif
 `,
      );
    shader.fragmentShader =
      'uniform float dusk;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
 float lit=.966+.085*sin(vStreetWorld.x*12.+vStreetWorld.z*22.)+.086*sin(vStreetWorld.z*6.+vStreetWorld.y*8.);
 outgoingLight=outgoingLight*lit+diffuseColor.rgb*(.133+.114*dusk);
 #include <opaque_fragment>`,
      );
  };
  return mat;
}
function ripple(clock: { value: number }) {
  const mat = new T.MeshStandardMaterial({ color: 0x214f48, side: T.DoubleSide, roughness: 0.17 });
  mat.customProgramCacheKey = () => 'Serre water';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.clock = clock;
    shader.uniforms.dusk = U.uLamps;
    shader.fragmentShader =
      'uniform float clock,dusk;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
 vec2 p=vStreetWorld.xz;
 vec3 ray=normalize(vStreetWorld-cameraPosition);
 float k=sin(p.x*34.+p.y*6.+clock)*cos(p.y*44.+clock*2.);
 vec2 roof=p+ray.xz*4.+.033*k;
 float rib=smoothstep(.445,.5,abs(fract(roof.x*1.56)-.5));
 float sky=smoothstep(.32,.44,fract(roof.y*.44));
 outgoingLight=mix(outgoingLight*.74,vec3(.48,.69,.67)*(sky*.41+rib*.42+.13),(.36+.46*pow(1.-abs(ray.y),2.))*(1.-dusk*.59));
 #include <opaque_fragment>
 `,
      );
  };
  return mat;
}
function sign(label: string) {
  const c = document.createElement('canvas'),
    g = c.getContext('2d')!;
  c.width = 768;
  c.height = 144;
  g.fillStyle = '#15382d';
  g.fillRect(0, 0, c.width, c.height);
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  g.fillStyle = '#f9ecc4';
  g.font = '600 82px Georgia';
  g.fillText(label, 384, 76, 709);
  g.strokeStyle = '#cfae64';
  g.lineWidth = 6;
  g.strokeRect(10, 10, 748, 124);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return new T.Mesh(new T.PlaneGeometry(2.42, 0.451), new T.MeshBasicMaterial({ map }));
}
export function botanicalGarden(
  scene: T.Scene,
  floor: (x: number, z: number) => number,
  changed: () => void,
  still: boolean,
) {
  const root = new T.Group();
  root.name = 'Kruidtuin';
  root.rotation.y = gardenAngle;
  root.position.set(origin.x, origin.y, origin.z);
  root.visible = false;
  scene.add(root);
  const clock = { value: 0 };
  const masonry = exterior(),
    plants = foliage(clock),
    pond = ripple(clock);
  const glass = new T.MeshStandardMaterial({
    color: 0xc5e2e4,
    opacity: 0.27,
    transparent: true,
    side: T.DoubleSide,
    roughness: 0.16,
    depthWrite: false,
    forceSinglePass: true,
  });
  const lit = lamps.map(([u, d]) => ({ ...gardenPoint(u, d), y: 0 }));
  const solids: T.Mesh[] = [],
    reflection: T.Mesh[] = [],
    all: T.Mesh[] = [],
    signs: ReturnType<typeof sign>[] = [],
    flowerBeds: T.InstancedMesh[] = [];
  let last = -1,
    ready = false,
    loading = false,
    after = 0,
    dead = false;
  let cover: ReturnType<ReturnType<typeof roofClearance>['finish']> | undefined;
  const scratch = new T.Object3D();
  const y = (u: number, d: number) => {
    const a = gardenPoint(u, d);
    return floor(a.x, a.z) - origin.y;
  };
  function instance(geo: T.BufferGeometry, mat: T.Material, poses: number[]) {
    const mesh = new T.InstancedMesh(geo, mat, poses.length / 5);
    for (let i = 0; i < poses.length; i += 5) {
      scratch.position.fromArray(poses, i);
      scratch.rotation.set(0, poses[i + 3], 0);
      scratch.scale.setScalar(poses[i + 4]);
      scratch.updateMatrix();
      mesh.setMatrixAt(i / 5, scratch.matrix);
    }
    mesh.computeBoundingSphere();
    return mesh;
  }
  // Keep the landing point in the same instance and wind field as the
  // pollen disc. Only reselect the closest tall bloom when replanting.
  const flowers = stops.map(() => ({ point: new T.Vector3(), sway: new T.Vector3(), phase: 0, score: Infinity }));
  const centre = new T.Vector3();
  function flower(i: number) {
    const f = flowers[i];
    return f.point.clone().addScaledVector(f.sway, Math.sin(f.phase + clock.value * 2.16));
  }
  function plant() {
    for (const f of flowers) f.score = Infinity;
    for (const mesh of flowerBeds) {
      const list = mesh.userData.beds as typeof beds;
      for (const [i, b] of list.entries()) {
        const { u, d, yaw } = b;
        scratch.position.set(u, y(u, d) + 0.019, d);
        scratch.rotation.set(0, yaw, 0);
        scratch.scale.setScalar(mesh.name.startsWith('Bloemen') ? 0.98 + 0.118 * Math.sin(u * 42 + d * 24) : 1.032);
        scratch.updateMatrix();
        mesh.setMatrixAt(i, scratch.matrix);
        const centres = mesh.userData.centres as number[] | undefined;
        if (!centres) continue;
        const at = gardenPoint(u, d);
        for (const [j, { bloom }] of stops.entries()) {
          if (Math.hypot(at.x - bloom.x, at.z - bloom.z) > 1.15) continue;
          for (let k = 0; k < centres.length; k += 3) {
            centre.fromArray(centres, k).applyMatrix4(scratch.matrix);
            const target = gardenPoint(centre.x, centre.z);
            const score = Math.hypot(target.x - bloom.x, target.z - bloom.z) - 0.76 * centres[k + 1];
            const f = flowers[j];
            if (score >= f.score) continue;
            f.score = score;
            f.point.set(target.x, origin.y + centre.y, target.z);
            f.phase = u * 1.9 + d * 0.81;
            const a = yaw + gardenAngle;
            f.sway.set(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(0.034 * centres[k + 1] * scratch.scale.x);
          }
        }
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
    for (const spot of lit) spot.y = floor(spot.x, spot.z) + 4.42;
  }
  function assemble(file: Awaited<ReturnType<typeof modelFile>>) {
    if (dead) return;
    const roofs = roofClearance();
    root.updateMatrixWorld(true);
    for (const obj of file.scene.children) {
      if (!(obj instanceof T.Mesh)) continue;
      const key = obj.name,
        geo = obj.geometry;
      let mesh: T.Mesh;
      const poses: number[] | undefined = obj.userData.poses;
      if (poses) {
        let batch = poses;
        if (key.startsWith('Waterlelie')) {
          batch = [...poses];
          // A second patch of floating lilies in the outdoor pond.
          for (let i = 0; i < poses.length; i += 5) {
            const u = poses[i] + 22.72,
              d = poses[i + 2] - island[2];
            batch.push(
              -52.3 + u * 1.27,
              23.602 - origin.y + (poses[i + 1] - 0.424),
              23.5 + 3 * d,
              poses[i + 3],
              poses[i + 4] * 1.8,
            );
          }
        }
        mesh = instance(geo, plants, batch);
      } else if (key.startsWith('Bloem')) {
        const soil = key === 'Bloembed';
        const list = soil ? beds : beds.filter((b) => b.kind === Number(key.slice(-1)));
        const batch = new T.InstancedMesh(geo, soil ? masonry : plants, list.length);
        batch.userData.beds = list;
        batch.userData.centres = obj.userData.centres;
        flowerBeds.push(batch);
        mesh = batch;
      } else if (key === 'Tuinbank') {
        mesh = instance(
          geo,
          masonry,
          seats.flatMap(([u, d, a]) => [u, y(u, d), d, a, 1]),
        );
      } else if (key === 'Klimrek') {
        mesh = instance(
          geo,
          masonry,
          trellises.flatMap(([u, d]) => [u, y(u, d), d, 0, 1]),
        );
      } else if (key === 'Treurwilg' || key === 'Wilgentakken') {
        const branches = key === 'Wilgentakken';
        mesh = instance(
          geo,
          branches ? plants : masonry,
          willows.flatMap(([u, d, size], i) =>
            Array.from({ length: branches ? 5 : 1 }, (_, j) => [
              u,
              y(u, d),
              d,
              i + j * Math.PI * 0.4,
              size * (1 + 0.08 * Math.sin(j * 13)),
            ]).flat(),
          ),
        );
      } else if (key === 'Taxus' || key === 'Lantaarn') {
        const group = key === 'Taxus' ? shrubs : lamps;
        mesh = instance(
          geo,
          key === 'Taxus' ? plants : masonry,
          group.flatMap(([u, d], i) => [u, y(u, d), d, i * 0.75, key === 'Taxus' ? 0.83 + 0.21 * Math.sin(i * 31) : 1]),
        );
      } else if (key === 'Water') {
        mesh = new T.Mesh(geo, pond);
        mesh.position.set(houses[0].u, houses[0].y - origin.y + 0.292, island[2]);
      } else
        mesh = new T.Mesh(
          geo,
          key === 'Serreglas' ? glass : ['Palmen', 'Cactussen', 'Hangplanten'].includes(key) ? plants : masonry,
        );
      mesh.name = key;
      root.add(mesh);
      all.push(mesh);
      if (
        ['Oranjerie', 'Serreglas', 'Smeedwerk', 'Treurwilg', 'Wilgentakken', 'Taxus', 'Lantaarn', 'Lisdodde'].includes(
          key,
        )
      )
        reflection.push(mesh);
      if (['Serreglas', 'Oranjerie', 'Tropische_tuin'].includes(key)) roofs.add(geo, root.matrixWorld);
      if ((mesh.material === masonry && !key.startsWith('Bloem')) || key === 'Taxus') solids.push(mesh);
    }
    for (const h of houses) {
      const plaque = sign(h.name);
      plaque.position.set(h.u, h.y - origin.y + 3.492, 8.758);
      root.add(plaque);
      signs.push(plaque);
    }
    for (const u of [-hall.door, hall.door]) {
      const plaque = sign('Orangerie');
      plaque.position.set(u, 3.64, 0.82);
      const exit = sign('Kruidtuin');
      exit.rotation.y = Math.PI;
      exit.position.set(u, 3.64, 0.45);
      root.add(plaque, exit);
      signs.push(plaque, exit);
    }
    plant();
    root.updateMatrixWorld(true);
    receiveStreetSun(root);
    cover = roofs.finish();
    loading = false;
    ready = true;
    changed();
  }
  return {
    flower,
    get ready() {
      return ready;
    },
    get lights() {
      return ready && root.visible ? lit : [];
    },
    get casters() {
      return root.visible ? solids : [];
    },
    get reflections() {
      return root.visible && ready ? reflection : [];
    },
    height(x: number, z: number) {
      return root.visible && cover ? cover(x, z) : -Infinity;
    },
    update(x: number, z: number, dt: number, revision: number) {
      root.visible = Math.abs(x - origin.x) < 330 && Math.abs(z - origin.z) < 330;
      if (!root.visible || dead) return;
      if (!ready && !loading && performance.now() > after) {
        loading = true;
        void modelFile('Kruidtuin')
          .then(assemble)
          .catch((e) => {
            loading = false;
            after = performance.now() + 8000;
            console.warn('Kruidtuin unavailable', e);
          });
      }
      if (!ready) return;
      if (!still) clock.value += dt;
      if (last !== revision) {
        plant();
        last = revision;
      }
      const nearby = Math.hypot(x - origin.x, z - origin.z) < 151;
      for (const bed of flowerBeds) bed.visible = nearby;
      // The old city mesh seals the glasshouses. Cut it and the rain together,
      // only while their replacements are present. Shop rooms reset these each frame.
      const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
      for (const h of houses) {
        const at = gardenPoint(h.u, 8.61);
        const i = uRoomCount.value++;
        uRooms.value[i].set(at.x, at.z, Math.sin(gardenAngle), Math.cos(gardenAngle));
        uRoomSize.value[i].set(6.96, h.y - 0.52, h.y + 8.07, 8.61);
      }
      const at = gardenPoint(0, 0.59);
      const i = uRoomCount.value++;
      uRooms.value[i].set(at.x, at.z, Math.sin(gardenAngle), Math.cos(gardenAngle));
      // Join both glasshouse cutouts so no strip of the old façade shows through.
      uRoomSize.value[i].set(houses[1].u - radius, origin.y - 0.52, origin.y + 8.76, 9.56);
    },
    dispose() {
      dead = true;
      root.removeFromParent();
      for (const mat of [masonry, glass, plants, pond]) mat.dispose();
      for (const m of all) if (m instanceof T.InstancedMesh) m.dispose();
      for (const plaque of signs) {
        plaque.geometry.dispose();
        plaque.material.map?.dispose();
        plaque.material.dispose();
      }
    },
  };
}
