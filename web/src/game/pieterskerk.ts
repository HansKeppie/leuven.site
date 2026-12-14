import * as T from 'three';
import { portal } from '../../../shared/pieterskerk.ts';
import { historicSurface } from './begijnhof.ts';
import { modelFile } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';

export function pieterskerk(scene: T.Scene) {
  const stone = historicSurface('stone');
  const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: T.DoubleSide });
  const gold = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.28, roughness: 0.43, side: T.DoubleSide });
  const casters: T.Mesh[] = [];
  const root = new T.Group();
  root.name = 'Sint-Pieterskerk · south portal and Jacquemart';
  root.position.set(portal.x, portal.y, portal.z);
  root.rotation.y = portal.yaw;
  scene.add(root);
  let requested = false,
    disposed = false;
  async function load() {
    requested = true;
    const asset = await modelFile('Pietersportaal');
    if (disposed) return;
    const parts = asset.scene.clone();
    parts.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      o.material =
        o.name === 'Zuidportaal' || o.name === 'Dorpels'
          ? stone
          : o.name === 'Uurwerk' || o.name === 'Meester_Jan'
            ? gold
            : paint;
      casters.push(o);
    });
    receiveStreetSun(parts);
    root.add(parts);
    root.updateMatrixWorld(true);
  }
  return {
    update(x: number, z: number) {
      root.visible = Math.hypot(x - portal.x, z - portal.z) < 190;
      if (root.visible && !requested) void load().catch((e) => console.warn('Sint-Pieterskerk portal unavailable', e));
    },
    get casters() {
      return root.visible ? casters : [];
    },
    dispose() {
      disposed = true;
      root.removeFromParent();
      stone.dispose();
      paint.dispose();
      gold.dispose();
    },
  };
}
