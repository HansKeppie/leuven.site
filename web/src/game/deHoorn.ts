import * as T from 'three';
import { deHoorn, breweryPoint } from '../../../shared/deHoorn.ts';
import { shopUniforms, U } from '../engine/env.ts';
import { modelFile } from './pedestrian.ts';
import { historicSurface } from './begijnhof.ts';
import { marketWindows } from './marketWindows.ts';
import { receiveStreetSun } from './streetLighting.ts';
import { roofClearance } from './roofClearance.ts';

export function brewery(scene: T.Scene, changed: () => void) {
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
    Hardsteen: plinth,
    Metaal: fixtures,
    Ramen: marketWindows(),
    Dak: fixtures,
    Licht: light,
  };
  const casters: T.Mesh[] = [];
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
    update(x: number, z: number) {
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
      const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
      // The deep masonry reveals and the glazed corner replace the entire
      // street skin of the rectangular tile only after the new mesh loads.
      for (const [u, w, d] of [
        [-15.63, 15.77, 36.26],
        [-32.53, 1.31, 11.2],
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
      for (const material of new Set(Object.values(materials))) material.dispose();
    },
  };
}
