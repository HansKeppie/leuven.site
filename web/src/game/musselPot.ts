import { Group, type Object3D, MathUtils, Mesh, MeshStandardMaterial, TorusGeometry, Vector3 } from 'three';
import { streetModel } from './streetModel.ts';
import { survivorRunStride, survivorWalkStride } from './survivorRun.ts';
import { musselRoom, valckPlan } from '../../../shared/valck.ts';

const iron = '#15212a',
  rim = '#bacacc',
  enamel = '#27374a';
const handle = 0.188;

export function musselPot() {
  const vessel = streetModel(),
    cover = streetModel();
  vessel.disk(0, 0.015, 0, 0.127, 0.106, 0.03, iron, 32);
  vessel.disk(0, 0.088, 0, 0.145, 0.127, 0.118, enamel, 32);
  vessel.disk(0, 0.148, 0, 0.15, 0.15, 0.008, rim, 32);
  for (const s of [-1, 1]) {
    for (const z of [-0.045, 0.045]) vessel.rod([s * 0.133, 0.116, z], [s * handle, 0.13, z], 0.009, iron, 8);
    vessel.rod([s * handle, 0.13, -0.046], [s * handle, 0.13, 0.046], 0.013, iron, 10);
  }
  cover.disk(0, 0.004, 0, 0.149, 0.149, 0.008, iron, 32);
  cover.disk(0, 0.03, 0, 0.129, 0.143, 0.044, enamel, 32);
  cover.disk(0, 0.055, 0, 0.099, 0.129, 0.01, enamel, 32);
  cover.paint(new TorusGeometry(0.113, 0.002, 5, 32).rotateX(Math.PI / 2).translate(0, 0.058, 0), rim);
  for (const s of [-1, 1]) cover.rod([s * 0.04, 0.057, 0], [s * 0.036, 0.083, 0], 0.006, rim);
  cover.rod([-0.039, 0.083, 0], [0.039, 0.083, 0], 0.01, iron, 10);
  const surface = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.34,
    metalness: 0.16,
    emissive: 0x15151a,
  });
  const pot = new Group();
  const base = new Mesh(vessel.finish(), surface),
    lid = new Mesh(cover.finish(), surface);
  pot.name = 'De Valck · Mosselen';
  lid.position.y = 0.152;
  pot.add(base, lid);
  const centre = new Vector3();
  let stride = 0,
    bounce = 0;
  return {
    pot,
    update(dt: number, speed: number, still: boolean, first: boolean) {
      const rate = MathUtils.clamp(speed, 0, 6.8);
      stride =
        (stride + (2 * Math.PI * rate * dt) / (rate > 4.7 ? survivorRunStride : survivorWalkStride)) % (2 * Math.PI);
      bounce = still ? 0 : MathUtils.damp(bounce, Math.min(1, rate / 3), 9, dt);
      centre.set(
        0.009 * bounce * Math.sin(stride),
        (first ? 1.364 : 1.04) + 0.011 * bounce * Math.cos(2 * stride),
        first ? 0.497 : 0.439,
      );
    },
    place(floor: number, table?: number) {
      const p =
        table === undefined ? musselRoom.at(0.64, -10.51) : musselRoom.at(2.163, valckPlan.tables[table] + 0.017);
      pot.position.set(p.x, floor + (table === undefined ? 1.181 : 0.787), p.z);
      pot.rotation.set(0, p.yaw, 0);
    },
    grip(owner: Object3D) {
      pot.position.copy(centre);
      pot.position.y -= 0.13;
      owner.localToWorld(pot.position);
      owner.getWorldQuaternion(pot.quaternion);
      pot.visible = true;
    },
    palm(sign: number, point: Vector3) {
      return point.copy(centre).setX(centre.x + sign * handle);
    },
    dispose() {
      pot.removeFromParent();
      base.geometry.dispose();
      lid.geometry.dispose();
      surface.dispose();
    },
  };
}
export type MusselPot = ReturnType<typeof musselPot>;
