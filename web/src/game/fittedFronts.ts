import * as T from 'three';
import { frituur } from '../../../shared/fittedFronts.ts';
import { shopUniforms } from '../engine/env.ts';
import { historicSurface } from './begijnhof.ts';
import { marketWindows } from './marketWindows.ts';
import { modelFile } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';

function finish(kind: string) {
  switch (kind) {
    case 'Brick':
      return historicSurface('clay');
    case 'WestGlass':
    case 'Glass':
      return marketWindows();
    case 'Lime': {
      // A coat of lime softens the mortar joints and covers the variation
      // between individual fired bricks.
      const wall = historicSurface('clay');
      wall.customProgramCacheKey = () => 'Limewash';
      const brick = wall.onBeforeCompile;
      wall.onBeforeCompile = function (shader, renderer) {
        brick.call(this, shader, renderer);
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <roughnessmap_fragment>',
          `diffuseColor.rgb = mix(vColor.rgb, diffuseColor.rgb, .23);
          #include <roughnessmap_fragment>`,
        );
      };
      return wall;
    }
    case 'Tile':
      return historicSurface('tile');
    case 'Stone':
      return historicSurface('stone');
    case 'Screen':
      return new T.MeshStandardMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.23,
        depthWrite: false,
        side: T.DoubleSide,
      });
    default:
      return new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: T.DoubleSide });
  }
}

// Follow the same approach, terrain resampling and eviction as a
// normal display. modelFile retains the geometry for the return walk.
export function fittedDisplay(file: string, openings: Set<() => void>) {
  const shop = new T.Group();
  shop.name = file;
  const materials = new Map<string, T.Material>();
  let disposed = false;
  // The kiosk replaces the entire 8.55 × 3.86 m shell. Clear the
  // original walls and roof at 45 m above datum only once all its panels are present.
  function kioskOpening() {
    const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
    if (uRoomCount.value >= uRooms.value.length) return;
    const i = uRoomCount.value++;
    uRooms.value[i].set(frituur.x, frituur.z, Math.sin(frituur.yaw), Math.cos(frituur.yaw));
    uRoomSize.value[i].set(frituur.right + 0.06, shop.position.y - 0.68, 45.1, frituur.depth + 0.09);
  }
  function material(kind: string) {
    const cached = materials.get(kind);
    if (cached) return cached;
    const surface = finish(kind);
    materials.set(kind, surface);
    return surface;
  }
  void modelFile(file)
    .then(({ scene }) => {
      if (disposed) return;
      const model = scene.clone();
      model.traverse((o) => {
        if (o instanceof T.Mesh) o.material = material(o.name.split('_').at(-1)!);
      });
      receiveStreetSun(model);
      shop.add(model);
      if (file === frituur.file) openings.add(kioskOpening);
    })
    .catch((e) => {
      if (!disposed) console.warn(file + ' unavailable', e);
    });
  return {
    shop,
    stock: undefined,
    power: undefined,
    dispose() {
      disposed = true;
      openings.delete(kioskOpening);
      shop.removeFromParent();
      for (const finish of materials.values()) finish.dispose();
    },
  };
}
