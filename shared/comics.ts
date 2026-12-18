import { frontPoint } from './fittedFronts.ts';
import { publicRoom } from './publicRoom.ts';
import type { RoamDrop } from './game.ts';
import plan from './comics.json' with { type: 'json' };

// Stay under the existing strip of upper windows on the city tile.
export const besloten = { file: 'Besloten', x: -79.07, z: 102.04, yaw: ((180 - 122.19) * Math.PI) / 180 };
export const comicPlan = plan;
export const comicDoor = { ...frontPoint(besloten, plan.door, 0), yaw: besloten.yaw };
const frame = publicRoom(comicDoor, { ...plan, centre: -plan.door }, (u, d) => {
  const x = u + plan.door;
  if (Math.abs(x) > 1.943 || (x < 0.62 && d < plan.checkout + 0.81)) return true;
  if (Math.hypot(x - plan.stool[0], d - plan.stool[1]) < 0.541) return true;
  return Math.abs(x) < plan.width / 2 + 0.34 && plan.islands.some((z) => Math.abs(z - d) < plan.length / 2 + 0.34);
});
export const comicShop = {
  ...frame,
  at: (x: number, d: number, turn = 0) => frame.point(x - plan.door, d, turn),
};
export function comicArrival(drop: RoamDrop) {
  const p = frame.visit(drop);
  if (p?.inside && p.d < -0.46 && frame.access(p.u, p.d)) return drop;
}
