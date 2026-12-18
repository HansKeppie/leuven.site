import { frontPoint } from './fittedFronts.ts';
import { publicRoom } from './publicRoom.ts';
import type { RoamDrop } from './game.ts';
import plan from './staal.json' with { type: 'json' };

// The Dirk Boutslaan window spans the facade. The entrance is the last
// bay, to the right of the projecting cafe sign.
export const staal = { file: 'Staal', x: -56.21, z: -53.52, yaw: -0.6041 };
export const steelPlan = plan;
export const steelDoor = { ...frontPoint(staal, plan.door, 0), yaw: staal.yaw };
const frame = publicRoom(steelDoor, { ...plan, centre: -plan.door }, (u, d) => {
  const x = u + plan.door;
  if (d < plan.counter + 0.38) return true;
  if (Math.hypot(x + 2.991, d + 10.868) < 0.7) return true;
  if (x < -2.72 && d > -10.5) return true;
  if (x > 2.764 && Math.abs(d - plan.shelf) < 2.206) return true;
  if (x > 2.42 && d > -6.48) return true;
  if (plan.windowSeats.some((a) => Math.hypot(x - a, d + 1.064) < 0.6)) return true;
  if (plan.bench.some((z) => Math.abs(d - z) < 0.81 && x < -1.237)) return true;
  if (plan.rounds.some((z) => Math.abs(d - z) < 1.17 && Math.abs(x - 1.446) < 0.876)) return true;
  return [-1.34, -0.42].some((a) => Math.hypot(x - a, d - plan.counter - 0.46) < 0.585);
});
export const steelCafe = {
  ...frame,
  at: (x: number, d: number, turn = 0) => frame.point(x - plan.door, d, turn),
};
export function steelArrival(drop: RoamDrop) {
  const pos = frame.visit(drop);
  if (pos?.inside && pos.d < -0.46 && frame.access(pos.u, pos.d)) return drop;
}
