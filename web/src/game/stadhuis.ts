import { hall, westEnd } from '../../../shared/stadhuis.ts';
import { historicSurface } from './begijnhof.ts';
import { marketWindows } from './marketWindows.ts';
import * as T from 'three';
import { modelFile } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';

/** Use the same market-house coordinate frame and TAW datum as stadhuis.py. */
export function stadhuis(scene: T.Scene) {
  const root = new T.Group();
  root.position.set(hall.x, hall.y, hall.z);
  root.rotation.y = hall.yaw;
  const stone = historicSurface('stone');
  const glass = marketWindows();
  const trimMaterial = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.71 });
  scene.add(root);
  let loading = false,
    disposed = false;
  const casters: T.Mesh[] = [];
  async function build() {
    loading = true;
    const [window, niche, porch, end] = await Promise.all([
      modelFile('Maaswerk'),
      modelFile('Nissen'),
      modelFile('Bordes'),
      modelFile('Raadhuis').catch((e) => {
        console.warn('Naamsestraat stonework unavailable', e);
        return undefined;
      }),
    ]);
    if (disposed) return;
    const trim: T.Matrix4[] = [],
      figures: T.Matrix4[] = [];
    if (end) {
      const side = end.scene.clone();
      side.name = 'Naamsestraat';
      side.position.set(westEnd.x, westEnd.base - hall.y, 0);
      side.rotation.y = -Math.PI / 2;
      for (const part of side.children)
        if (part instanceof T.Mesh) {
          part.material = part.name === 'Glasramen' ? glass : part.name === 'Kalkzandsteen' ? stone : trimMaterial;
        }
      root.add(side);
    }
    for (let i = 0; i < 3; i++) {
      const y = i * 7.24;
      for (let j = 0; j <= 10; j++) {
        const x = (j - 5) * 3.03;
        figures.push(new T.Matrix4().makeTranslation(x, y, -6.55));
        if (j < 10) trim.push(new T.Matrix4().makeTranslation(x + 1.515, y, -6.55));
      }
      for (const sign of [-1, 1]) {
        if (sign === -1 && end) {
          // Three narrower registers on the uphill side. The two middle
          // piers divide the windows. The niches turn with each drum.
          const sill = westEnd.base + westEnd.sills[i] - hall.y;
          const carving = (x: number, z: number, yaw: number, width: number) =>
            new T.Matrix4()
              .makeRotationY(Math.PI / 2 + yaw)
              .scale(new T.Vector3(width, 6.66 / 7.24, 0.84))
              .setPosition(x, sill, z);
          for (const z of westEnd.centres) trim.push(carving(westEnd.x - 0.106, z, 0, 1));
          for (const z of [-1.515, 1.515]) figures.push(carving(westEnd.x - 0.22, z, 0, 0.91));
          for (const z of westEnd.drums) {
            for (const step of [-1, 0, 1, 2 * Math.sign(z)]) {
              // The adjoining wing covers the lower two south-facing niches.
              if (step === 2 && i < 2) continue;
              const angle = (step * Math.PI) / 4;
              figures.push(carving(westEnd.x + 1.304 - 1.6 * Math.cos(angle), z + 1.6 * Math.sin(angle), angle, 0.87));
            }
          }
          continue;
        }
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
        batch.name = group === window.scene ? 'Maaswerk' : 'Nissen';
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
      root.visible = Math.hypot(x - hall.x, z - hall.z) < 170;
      if (root.visible && !loading) void build().catch((e) => console.warn('Town hall ornament unavailable', e));
    },
    get casters() {
      return root.visible ? casters : [];
    },
    dispose() {
      disposed = true;
      for (const o of casters) if (o instanceof T.InstancedMesh) o.dispose();
      stone.dispose();
      glass.dispose();
      trimMaterial.dispose();
      root.removeFromParent();
    },
  };
}
