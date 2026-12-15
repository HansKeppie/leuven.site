import { basketBase } from './basketMotion.ts';
import { views } from './balloon.ts';
import * as T from 'three';
import { castle, castlePoint, lawn, millCentre } from '../../../shared/arenberg.ts';
import { shopUniforms, U } from '../engine/env.ts';
import { historicSurface } from './begijnhof.ts';
import { modelFile } from './pedestrian.ts';
import { roofClearance } from './roofClearance.ts';
import { receiveStreetSun } from './streetLighting.ts';

// Path edges follow the park, so the gravel sits on the surveyed terrain.
function avenues() {
  const vertices: number[] = [];
  const uv: number[] = [];
  const indices: number[] = [];
  function strip(a: T.Vector2[], width: number) {
    for (let i = 0; i < a.length; i++) {
      const delta = a[Math.min(i + 1, a.length - 1)]
        .clone()
        .sub(a[Math.max(0, i - 1)])
        .normalize();
      const p = a[i],
        n = vertices.length / 3;
      for (const s of [-1, 1]) {
        vertices.push(p.x + s * width * delta.y, 0, p.y - s * width * delta.x);
        uv.push(s, i);
      }
      if (i) indices.push(n - 2, n, n + 1, n - 2, n + 1, n - 1);
    }
  }
  function line(x: number, z: number, u: number, d: number, r: number) {
    const n = Math.ceil(Math.hypot(u - x, d - z) / 1.45);
    strip(
      Array.from({ length: n + 1 }, (_, i) => new T.Vector2(x + ((u - x) * i) / n, z + ((d - z) * i) / n)),
      r,
    );
  }
  line(-44, 14.18, 49, 14.18, 1.43);
  line(7.2, 11.44, 7.2, 28, 1.953);
  line(7.2, -12.97, 7.2, -35.28, 1.62);
  line(-20, -26.91, 44, -26.91, 1.54);
  for (const s of [-1, 1]) {
    const side = Array.from({ length: 42 }, (_, i) => {
      const a = (i / 41) * Math.PI * 0.52;
      return new T.Vector2(7.2 + s * 31.72 * (1 - Math.cos(a)), 22.36 + 30.61 * Math.sin(a));
    });
    strip(side, 1.42);
  }
  const geo = new T.BufferGeometry();
  const pos = new T.Float32BufferAttribute(vertices, 3);
  geo.setAttribute('position', pos);
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  const surface = new T.MeshStandardMaterial({ color: 0xc2b7a3, side: T.DoubleSide, roughness: 0.96 });
  surface.customProgramCacheKey = () => 'castle-gravel';
  surface.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
      #include <color_fragment>
      vec2 sand=vStreetWorld.xz*73.;
      float tex=fract(52.982*fract(dot(floor(sand),vec2(.06711,.005837))));
      diffuseColor.rgb*=1.+(.5-tex)*.49*(1.-smoothstep(.41,2.,length(fwidth(sand))));
    `,
    );
  };
  const path = new T.Mesh(geo, surface);
  path.name = 'Arenberg · Parkpaden';
  function fit(floor: (x: number, z: number) => number) {
    for (let i = 0; i < pos.count; i++) {
      const { x, z } = castlePoint(pos.getX(i), pos.getZ(i));
      pos.setY(i, floor(x, z) - castle.y + 0.044);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
  }
  return {
    path,
    fit,
    dispose() {
      geo.dispose();
      surface.dispose();
    },
  };
}
function canal() {
  const mat = new T.MeshStandardMaterial({ roughness: 0.23, metalness: 0.27, color: 0x27463e });
  mat.customProgramCacheKey = () => 'castle-moat';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = U.uTime;
    shader.uniforms.dusk = U.uLamps;
    shader.fragmentShader =
      'uniform float seconds,dusk;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float a=sin(dot(vStreetWorld.xz,vec2(4.,12.))+seconds*1.14)*.5+
        sin(dot(vStreetWorld.xz,vec2(17.,8.))-seconds*1.68)*.31;
      float c=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),2.1);
      vec3 pool=mix(vec3(.32,.54,.66),vec3(.014,.029,.054),dusk);
      outgoingLight=mix(outgoingLight,pool,clamp(.24+c*.78+.12*a,.05,.91));
      outgoingLight+=vec3(.126,.157,.129)*smoothstep(.612,.806,a)*(1.-dusk);
      #include <opaque_fragment>
    `,
      );
  };
  return mat;
}

export function arenberg(scene: T.Scene, floor: (x: number, z: number) => number, changed: () => void) {
  const root = new T.Group();
  root.name = 'Arenbergkasteel';
  root.position.set(castle.x, castle.y, castle.z);
  root.rotation.y = castle.yaw;
  const paths = avenues();
  root.add(paths.path);
  const balloon = new T.Group();
  balloon.name = 'Luchtballon';
  const canopy: T.Mesh[] = [],
    shadow: T.Mesh[] = [],
    mirrors: T.Mesh[] = [],
    wheels: T.Mesh[] = [],
    batches: T.InstancedMesh[] = [];
  const lights = [-11.66, -7.06, -2.46, 1.21].map((d) => {
    const p = castlePoint(7.2, d);
    return new T.Vector3(p.x, castle.y + 2.598, p.z);
  });
  const mt = {
    clay: historicSurface('clay'),
    brick: historicSurface('clay', true),
    slate: historicSurface('tile', true),
    pier: historicSurface('stone', true),
    stone: historicSurface('stone'),
    tile: historicSurface('tile'),
    joinery: historicSurface('joinery'),
    leaf: historicSurface('leaf'),
    water: canal(),
    silk: new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: 0.81 }),
    basket: new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: 0.78 }),
  };
  const surfaces: Record<string, T.Material> = {
    Baksteen: mt.clay,
    Leien: mt.tile,
    Kalksteen: mt.stone,
    Hoek: mt.stone,
    Gracht: mt.water,
    Haag: mt.leaf,
    Lis: mt.leaf,
    Oeverriet: mt.leaf,
    Molenmuur: mt.brick,
    Molenlei: mt.slate,
    Pijlers: mt.pier,
  };
  mt.silk.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(.18,.115,.066);
    `,
    );
  };
  mt.silk.customProgramCacheKey = () => 'balloon-silk';
  const pilotLight = new T.Mesh(
    new T.ConeGeometry(0.221, 1.76, 12),
    new T.MeshBasicMaterial({ color: new T.Color(8, 3.8, 0.47) }),
  );
  pilotLight.position.y = 3.948;
  pilotLight.name = 'Brander';
  balloon.add(pilotLight);
  let height: ReturnType<ReturnType<typeof roofClearance>['finish']> | undefined;
  let loaded = false,
    disposed = false,
    retry = 0,
    grade = -1;
  function build(file: Awaited<ReturnType<typeof modelFile>>) {
    if (disposed) return;
    const roof = roofClearance();
    const transform = new T.Object3D();
    root.updateMatrixWorld(true);
    for (const obj of file.scene.children) {
      if (!(obj instanceof T.Mesh)) continue;
      const { name, geometry } = obj;
      if (name === 'Ballon' || name === 'Mand') {
        const mesh = new T.Mesh(geometry, name === 'Mand' ? mt.basket : mt.silk);
        mesh.name = name;
        balloon.add(mesh);
        canopy.push(mesh);
        continue;
      }
      const material = surfaces[name] ?? mt.joinery;
      const attach = (mesh: T.Mesh) => {
        mesh.name = 'Arenberg · ' + name;
        root.add(mesh);
        if (
          [
            'Baksteen',
            'Leien',
            'Kalksteen',
            'Erker',
            'Dakkapel',
            'Dakraam',
            'Poort',
            'Brug',
            'Haag',
            'Molenmuur',
            'Molenlei',
            'Sluis',
            'Pijlers',
            'Waterrad',
          ].includes(name)
        )
          shadow.push(mesh);
        if (name !== 'Gracht') mirrors.push(mesh);
      };
      const placements: number[] | undefined = obj.userData.placements;
      if (!placements) {
        attach(new T.Mesh(geometry, material));
        if (['Leien', 'Kalksteen', 'Baksteen', 'Erker', 'Molenmuur', 'Molenlei', 'Sluis'].includes(name))
          roof.add(geometry, root.matrixWorld);
      } else if (name === 'Waterrad') {
        for (let i = 0; i < placements.length; i += 7) {
          const wheel = new T.Mesh(geometry, material);
          wheel.position.fromArray(placements, i);
          wheel.rotation.set(0, placements[i + 3], 0, 'YXZ');
          wheels.push(wheel);
          attach(wheel);
        }
      } else {
        const batch = new T.InstancedMesh(geometry, material, placements.length / 7);
        for (let i = 0; i < placements.length; i += 7) {
          transform.position.fromArray(placements, i);
          transform.rotation.y = placements[i + 3];
          transform.scale.fromArray(placements, i + 4);
          transform.updateMatrix();
          batch.setMatrixAt(i / 7, transform.matrix);
        }
        batches.push(batch);
        attach(batch);
      }
    }
    height = roof.finish();
    receiveStreetSun(root);
    receiveStreetSun(balloon);
    scene.add(root, balloon);
    root.updateMatrixWorld(true);
    changed();
  }
  return {
    balloon,
    get ready() {
      return !!root.parent;
    },
    get casters() {
      return root.visible ? [...shadow, ...canopy] : balloon.visible ? canopy : [];
    },
    get reflections() {
      return root.visible ? mirrors : [];
    },
    get lights() {
      return root.visible && root.parent ? lights : [];
    },
    height(x: number, z: number) {
      return root.visible && height ? height(x, z) : -Infinity;
    },
    update(x: number, z: number, dt: number, revision: number, aboard: boolean, burn: boolean) {
      const distance = Math.hypot(x - castle.x, z - castle.z);
      root.visible = distance < 585;
      balloon.visible = aboard || distance < 485;
      if (!root.visible && !aboard) return;
      if (!loaded && performance.now() > retry) {
        loaded = true;
        void modelFile('Arenberg')
          .then(build)
          .catch((e) => {
            if (!disposed) console.warn('Arenberg unavailable', e);
            retry = performance.now() + 8000;
            loaded = false;
          });
      }
      if (!root.parent) return;
      if (!aboard) {
        balloon.position.set(lawn.x, floor(lawn.x, lawn.z) + basketBase, lawn.z);
        balloon.rotation.set(0, views[0].yaw, 0, 'YXZ');
        balloon.updateMatrixWorld(true);
      }
      pilotLight.visible = burn;
      pilotLight.scale.y = 0.94 + Math.sin(U.uTime.value * 22) * 0.134;
      if (!root.visible) return;
      if (revision !== grade) {
        paths.fit(floor);
        grade = revision;
      }
      if (Math.hypot(x - millCentre.x, z - millCentre.z) < 150) {
        // At the bottom the paddles travel downstream along local +Z.
        for (const [i, wheel] of wheels.entries()) wheel.rotation.x -= dt * (i === 0 ? 0.354 : 0.31);
      }
      // Replace only the front and back faces of the passage in the
      // original city shell. The rest of the castle remains solid.
      const gate = castlePoint(7.2, 3.676);
      const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
      if (uRoomCount.value < uRooms.value.length) {
        const i = uRoomCount.value++;
        uRooms.value[i].set(gate.x, gate.z, Math.sin(castle.yaw), Math.cos(castle.yaw));
        uRoomSize.value[i].set(1.984, castle.y - 0.84, castle.y + 5.23, 18.05);
      }
    },
    dispose() {
      disposed = true;
      root.removeFromParent();
      balloon.removeFromParent();
      paths.dispose();
      pilotLight.geometry.dispose();
      pilotLight.material.dispose();
      for (const batch of batches) batch.dispose();
      for (const material of Object.values(mt)) material.dispose();
    },
  };
}
