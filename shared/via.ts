import { doorSteps } from './doorSteps.ts';
import { frontPoint } from './fittedFronts.ts';
import type { RoamDrop } from './game.ts';
import { publicRoom } from './publicRoom.ts';
import plan from './via.json' with { type: 'json' };

// Naamsesteenweg 227 and 229 share the wooden lintel but retain
// three piers along the former party wall.
export const via = { file: 'ViaVia', x: -314.235, z: 1994.505, yaw: -Math.PI / 2 - Math.atan2(0.23, 11.61) };
export const viaPlan = plan;
export const viaDoor = { ...frontPoint(via, plan.door, 0), yaw: via.yaw };
const frame = publicRoom(viaDoor, { ...plan, centre: -plan.door }, (u, d) => {
  const x = u + plan.door;
  if (Math.abs(x - plan.centre) < 0.554 && plan.posts.some((z) => Math.abs(d - z) < 0.582)) return true;
  if (x < -0.011) {
    if (d < plan.bar + 0.669) return true;
    if (plan.stools.some((a) => Math.hypot(x - a, d - plan.bar - 0.554) < 0.514)) return true;
    if (x < -3.209 && d > plan.greenTables[3] - 0.82) return true;
    if (d > -1.736 && x < -1.746) return true;
  } else {
    if (d < -10.16) return true;
    if (d > -2.981 && x > 0.685) return true;
    if (d < -7.14 && x > 4.026) return true;
    if (d < -4.019 && d > -6.39 && x > 1.504) return true;
  }
  return false;
});
export const travelCafe = { ...frame, at: (x: number, d: number, turn = 0) => frame.point(x - plan.door, d, turn) };
export const viaSteps = doorSteps(frame, via.yaw, 0.283, 0.349, plan.floor, 1);
export function viaArrival(drop: RoamDrop) {
  const p = frame.visit(drop);
  if (p?.inside && p.d < -0.46 && frame.access(p.u, p.d)) return drop;
}
