import * as T from 'three';
import { deHoorn, breweryPoint, breweryTerrace } from '../../../shared/deHoorn.ts';
import { shopUniforms, U } from '../engine/env.ts';
import { modelFile } from './pedestrian.ts';
import { historicSurface } from './begijnhof.ts';
import { marketWindows } from './marketWindows.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { roofClearance } from './roofClearance.ts';

// Cool sky and broken roof silhouettes move with the viewer. Drawn blinds
// are opaque and the upper workspaces light up selectively at dusk.
function extensionWindows() {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.16 });
  mat.customProgramCacheKey = () => 'De Hoorn tower';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uLitWindows = U.uLamps;
    shader.fragmentShader =
      'uniform float uLitWindows;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 sight = normalize(vViewPosition);
      vec3 reflected = transformDirectionByInverseViewMatrix(reflect(-sight,normal),viewMatrix);
      float azimuth = atan(reflected.x,reflected.z);
      float roof = floor(azimuth*7.);
      float ridge = .08+.15*fract(sin(53.*roof)*88.) + .085*abs(fract(azimuth*7.)-.5);
      float sky = smoothstep(ridge-.011,ridge+.011,reflected.y);
      float fresnel = pow(1.-clamp(dot(normal,sight),0.,1.),3.);
      vec3 panes = mix(vec3(.139,.121,.108),uSkyCol,sky);
      float shade = smoothstep(.18,.31,diffuseColor.r);
      vec2 cell = floor(vec2((vStreetWorld.x+vStreetWorld.z)/4.,(vStreetWorld.y-19.25)/3.96));
      float occupied = step(.56,fract(57.15*sin(dot(cell,vec2(7.43,19.87)))));
      outgoingLight = mix(outgoingLight*.61+panes*(.31+.46*fresnel)*(1.-.85*uLitWindows),outgoingLight,shade);
      outgoingLight += uLitWindows*occupied*vec3(.44,.286,.139)*(.8-.5*shade);
      #include <opaque_fragment>
    `,
      );
  };
  return mat;
}

export function brewery(
  scene: T.Scene,
  changed: () => void,
  floor: (x: number, z: number) => number = () => deHoorn.y,
) {
  const root = new T.Group();
  root.name = 'De Hoorn';
  root.position.set(deHoorn.x, deHoorn.y, deHoorn.z);
  root.rotation.y = deHoorn.yaw;
  root.updateMatrixWorld(true);
  const c = Math.cos(deHoorn.yaw),
    s = Math.sin(deHoorn.yaw);
  const centre = breweryPoint(-16, 17.8);
  const fixtures = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.68 });
  const light = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0xffe6bc });
  const plinth = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.83 });
  plinth.customProgramCacheKey = () => 'Artois blue stone';
  plinth.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
      #include <color_fragment>
      vec2 q = vec2(vStreetWorld.x + vStreetWorld.z, vStreetWorld.y);
      vec2 cell = q / vec2(.93,.54);
      cell.x += .5 * mod(floor(cell.y),2.);
      vec2 joint = 1.-smoothstep(vec2(.002), vec2(.006) + fwidth(cell), abs(fract(cell+.5)-.5));
      float grain = fract(42.8 * sin(dot(floor(q * 86.), vec2(124.31, 78.72))));
      diffuseColor.rgb *= 1. + .135 * (grain - .5) - .16 * max(joint.x, joint.y);
    `,
    );
  };
  const materials = {
    Artois: historicSurface('clay'),
    Torensteen: historicSurface('clay'),
    Torenramen: extensionWindows(),
    Hardsteen: plinth,
    Metaal: fixtures,
    Ramen: marketWindows(),
    Dak: fixtures,
    Licht: light,
  };
  const casters: T.Mesh[] = [];
  const terrace = new Map<T.InstancedMesh, typeof breweryTerrace>();
  let terrainRevision = -1;
  function placeTerrace() {
    function grade(u: number, d: number) {
      const p = breweryPoint(u, d);
      return floor(p.x, p.z) - deHoorn.y;
    }
    const matrix = new T.Matrix4();
    for (const [mesh, sites] of terrace) {
      for (const [i, { u, d, yaw, name }] of sites.entries()) {
        matrix.makeRotationY(yaw);
        if (name === 'Kade') {
          // Meet the adjacent two-metre rail exactly without leaning posts.
          const left = grade(u - 1, d),
            right = grade(u + 1, d);
          matrix.elements[1] = (right - left) * 0.5;
          matrix.setPosition(u, (left + right) * 0.5, -d);
        } else matrix.setPosition(u, grade(u, d), -d);
        mesh.setMatrixAt(i, matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }
  let loading = false,
    disposed = false,
    retry = 0;
  let height = (_x: number, _z: number) => -Infinity;
  function build(file: Awaited<ReturnType<typeof modelFile>>) {
    if (disposed) return;
    const roof = roofClearance();
    for (const [name, material] of Object.entries(materials)) {
      const geometry = (file.scene.getObjectByName(name) as T.Mesh).geometry;
      const mesh = new T.Mesh(geometry, material);
      mesh.name = name;
      root.add(mesh);
      if (name === 'Dak') roof.add(geometry, root.matrixWorld);
      casters.push(mesh);
    }
    for (const name of new Set(breweryTerrace.map((p) => p.name))) {
      const sites = breweryTerrace.filter((p) => p.name === name);
      const source = file.scene.getObjectByName(name) as T.Mesh;
      const mesh = new T.InstancedMesh(source.geometry, fixtures, sites.length);
      mesh.name = name;
      terrace.set(mesh, sites);
      root.add(mesh);
      casters.push(mesh);
    }
    placeTerrace();
    height = roof.finish();
    receiveStreetSun(root, true);
    scene.add(root);
    changed();
  }
  return {
    height(x: number, z: number) {
      return root.visible ? height(x, z) : -Infinity;
    },
    get casters() {
      return root.visible ? casters : [];
    },
    update(x: number, z: number, revision = 0) {
      root.visible = Math.hypot(x - centre.x, z - centre.z) < 280;
      if (!root.visible) return;
      if (!loading && performance.now() > retry) {
        loading = true;
        void modelFile('DeHoorn')
          .then(build)
          .catch((error) => {
            if (!disposed) console.warn('De Hoorn unavailable', error);
            loading = false;
            retry = performance.now() + 8000;
          });
      }
      if (!root.parent) return;
      if (terrainRevision !== revision) {
        terrainRevision = revision;
        placeTerrace();
      }
      const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
      // The deep masonry reveals and the glazed corner replace the entire
      // street skin of the rectangular tile only after the new mesh loads.
      for (const [u, w, d] of [
        [-15.63, 15.77, 36.26],
        [-40.76, 9.69, 34.38],
        [-34.89, 3.91, 36.3],
      ]) {
        if (uRoomCount.value >= uRooms.value.length) break;
        const p = breweryPoint(u, 0);
        const i = uRoomCount.value++;
        uRooms.value[i].set(p.x, p.z, s, c);
        uRoomSize.value[i].set(w, 18.3, 40.5, d);
      }
      light.emissiveIntensity = 0.07 + U.uLamps.value * 1.14;
    },
    dispose() {
      disposed = true;
      root.removeFromParent();
      for (const mesh of terrace.keys()) mesh.dispose();
      for (const material of new Set(Object.values(materials))) material.dispose();
    },
  };
}
