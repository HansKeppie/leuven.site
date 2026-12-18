import { frontPoint, lukemieke } from './fittedFronts.ts';
import { publicRoom } from './publicRoom.ts';
import type { RoamDrop } from './game.ts';
import plan from './lukemieke.json' with { type: 'json' };

export const lunchPlan = plan;
export const lunchDoor = { ...frontPoint(lukemieke, lukemieke.door, 0), yaw: lukemieke.yaw };
const frame = publicRoom(lunchDoor, { ...plan, centre: -lukemieke.door }, (u, d) => {
  const x = u + lukemieke.door;
  if (d < plan.arch + 0.55) return x < -0.36 || x > plan.buffet - 0.39;
  return plan.tables.some(([a, b]) => Math.abs(x - a) < 1.07 && Math.abs(d - b) < 1.11);
});
export const lunchRoom = { ...frame, at: (x: number, d: number, turn = 0) => frame.point(x - lukemieke.door, d, turn) };
export function lunchArrival(drop: RoamDrop) {
  const p = frame.visit(drop);
  if (p?.inside && p.d < -0.46 && frame.access(p.u, p.d)) return drop;
}
