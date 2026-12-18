import type { Side } from './musselOrder.ts';
import { musselSide } from './musselSide.ts';
import {
  LatheGeometry,
  Vector2,
  Group,
  type Object3D,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  TorusGeometry,
  Vector3,
} from 'three';
import { lidPose, musselLayer } from './musselLid.ts';
import { musselSteam } from './musselSteam.ts';
import { musselShells } from './musselShells.ts';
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
  // Keep the enamel wall hollow. Both lips must remain open once the
  // lid is inverted, so the broth and inner surface catch the light.
  const turn = (points: [number, number][]) =>
    new LatheGeometry(
      points.map(([r, y]) => new Vector2(r, y)),
      40,
    );
  vessel.paint(
    turn([
      [0.127, 0.029],
      [0.145, 0.147],
      [0.139, 0.147],
      [0.122, 0.029],
    ]),
    enamel,
  );
  vessel.paint(new TorusGeometry(0.145, 0.004, 7, 40).rotateX(Math.PI / 2).translate(0, 0.148, 0), rim);
  for (const s of [-1, 1]) {
    for (const z of [-0.045, 0.045]) vessel.rod([s * 0.133, 0.116, z], [s * handle, 0.13, z], 0.009, iron, 8);
    vessel.rod([s * handle, 0.13, -0.046], [s * handle, 0.13, 0.046], 0.013, iron, 10);
  }
  cover.paint(
    turn([
      [0.143, 0.004],
      [0.135, 0.038],
      [0.129, 0.052],
      [0.099, 0.06],
      [0, 0.06],
    ]),
    enamel,
  );
  cover.paint(
    turn([
      [0, 0.054],
      [0.096, 0.054],
      [0.122, 0.045],
      [0.132, 0.027],
      [0.14, 0.004],
    ]),
    '#234156',
  );
  cover.paint(new TorusGeometry(0.144, 0.004, 7, 40).rotateX(Math.PI / 2).translate(0, 0.004, 0), rim);
  cover.paint(new TorusGeometry(0.098, 0.0018, 5, 40).rotateX(Math.PI / 2).translate(0, 0.052, 0), '#527188');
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
    lid = new Mesh(cover.finish(), surface.clone());
  pot.name = 'De Valck · Mosselen';
  lid.position.y = 0.152;
  lid.name = 'De Valck · Lid';
  base.layers.enable(musselLayer);
  lid.layers.enable(musselLayer);
  pot.add(base, lid);
  let filling: ReturnType<typeof musselShells> | undefined;
  let steam: ReturnType<typeof musselSteam> | undefined;
  let side: ReturnType<typeof musselSide> | undefined;
  function clearSide() {
    if (!side) return;
    side.removeFromParent();
    side.geometry.dispose();
    side.material.dispose();
    side = undefined;
  }
  const centre = new Vector3();
  let stride = 0,
    bounce = 0;
  return {
    pot,
    lid,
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
    open(t: number) {
      if (!filling || !steam) {
        filling = musselShells();
        steam = musselSteam();
        filling.layers.enable(musselLayer);
        steam.mesh.layers.enable(musselLayer);
        pot.add(filling, steam.mesh);
      }
      const pose = lidPose(t);
      lid.position.set(pose.x, pose.y, 0);
      lid.rotation.z = pose.roll;
      lid.material.roughness = 0.34 + 0.59 * pose.fog;
      lid.material.color.setScalar(1 - 0.27 * pose.fog);
      filling.visible = t > 0.12;
      steam.update(t, pose);
    },
    serve(sideDish: Side) {
      clearSide();
      side = musselSide(sideDish);
      pot.add(side);
    },
    close() {
      clearSide();
      lid.position.set(0, 0.152, 0);
      lid.rotation.z = 0;
      lid.material.roughness = 0.34;
      lid.material.color.setScalar(1);
      if (filling) filling.visible = false;
      if (steam) steam.mesh.visible = false;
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
      clearSide();
      pot.removeFromParent();
      base.geometry.dispose();
      lid.geometry.dispose();
      surface.dispose();
      lid.material.dispose();
      filling?.geometry.dispose();
      filling?.material.dispose();
      steam?.dispose();
    },
  };
}
export type MusselPot = ReturnType<typeof musselPot>;
