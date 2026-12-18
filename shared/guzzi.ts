import { frontPoint, guzzi } from './fittedFronts.ts';
import { publicRoom } from './publicRoom.ts';
import type { RoamDrop } from './game.ts';
import plan from './guzzi.json' with { type: 'json' };

export const trattoriaPlan = plan;
export const guzziDoor = { ...frontPoint(guzzi, guzzi.door, 0), yaw: guzzi.yaw };
const frame = publicRoom(guzziDoor, { ...plan, centre: plan.centre - guzzi.door }, (u, d) => {
  const x = u + guzzi.door;
  // The door opens against the end of the left wall of the porch.
  if (d > -3.64 && x > 0.09 && Math.abs(u) > 0.283) return true;
  if (d > -4.5 && x > 0.09 && x < 1.14) return true;
  if (Math.abs(d - plan.arch) < 0.47 && Math.abs(x - plan.axis) > 0.86) return true;
  return plan.tables.some(([a, b]) => Math.abs(x - a) < 0.8 && Math.abs(d - b) < 1.224);
});
export const trattoria = {
  ...frame,
  at: (x: number, d: number, turn = 0) => frame.point(x - guzzi.door, d, turn),
};
export function guzziArrival(drop: RoamDrop) {
  const p = frame.visit(drop);
  if (p?.inside && p.d < -0.46 && frame.access(p.u, p.d)) return drop;
}
