import * as T from 'three';
import { modelFile } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';

/** Use the same market-house coordinate frame and TAW datum as stadhuis.py. */
export function stadhuis(scene: T.Scene) {
  const root = new T.Group();
  root.position.set(48.2, 29.5, 97.5);
  root.rotation.y = (-10.1 * Math.PI) / 180;
  scene.add(root);
  let loading = false,
    disposed = false;
  const casters: T.Mesh[] = [];
  async function build() {
    loading = true;
    const [window, niche, porch] = await Promise.all(['Maaswerk', 'Nissen', 'Bordes'].map(modelFile));
    if (disposed) return;
    const trim: T.Matrix4[] = [],
      figures: T.Matrix4[] = [];
    for (let i = 0; i < 3; i++) {
      const y = i * 7.24;
      for (let j = 0; j <= 10; j++) {
        const x = (j - 5) * 3.03;
        figures.push(new T.Matrix4().makeTranslation(x, y, -6.55));
        if (j < 10) trim.push(new T.Matrix4().makeTranslation(x + 1.515, y, -6.55));
      }
      for (const sign of [-1, 1]) {
        for (let j = -1; j <= 1; j++) {
          figures.push(new T.Matrix4().makeRotationY((-sign * Math.PI) / 2).setPosition(18 * sign, y, j * 4.53));
        }
        // Niches wrap the two outer faces of each octagonal stair tower.
        for (const z of [-5.88, 5.6]) {
          figures.push(new T.Matrix4().makeRotationY((-sign * Math.PI) / 4).setPosition(17.68 * sign, y, z - 1.02));
        }
      }
    }
    function instances(group: T.Group, placements: T.Matrix4[]) {
      group.updateMatrixWorld(true);
      group.traverse((o) => {
        if (!(o instanceof T.Mesh)) return;
        const batch = new T.InstancedMesh(o.geometry, o.material, placements.length);
        placements.forEach((m, i) => batch.setMatrixAt(i, m.clone().multiply(o.matrixWorld)));
        root.add(batch);
      });
    }
    instances(window.scene, trim);
    instances(niche.scene, figures);
    const stairs = porch.scene.clone();
    stairs.position.z = -6.55;
    root.add(stairs);
    receiveStreetSun(root);
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      if (o instanceof T.Mesh) casters.push(o);
    });
  }
  return {
    update(x: number, z: number) {
      root.visible = Math.hypot(x - 48.2, z - 97.5) < 170;
      if (root.visible && !loading) void build().catch((e) => console.warn('Town hall ornament unavailable', e));
    },
    get casters() {
      return root.visible ? casters : [];
    },
    dispose() {
      disposed = true;
      for (const o of casters) if (o instanceof T.InstancedMesh) o.dispose();
      root.removeFromParent();
    },
  };
}
