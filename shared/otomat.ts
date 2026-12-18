import { doorSteps } from './doorSteps.ts';
import { frontPoint } from './fittedFronts.ts';
import type { Point, RoamDrop } from './game.ts';
import { publicRoom } from './publicRoom.ts';
import plan from './otomat.json' with { type: 'json' };

// The two long party walls run obliquely to Tiensestraat. Keep the
// entrance square to the pavement and turn the cut along those walls.
export const otomat = { file: 'Otomat', x: 227.61, z: 203.75, yaw: -1.2725 };
export const otomatPlan = plan;
const length = Math.hypot(1, plan.skew);
const yaw = otomat.yaw - Math.atan(plan.skew);
const shift = (plan.halfWidth * Math.abs(plan.skew)) / length;
const start = shift - 0.2;
export const otomatOpening = {
  ...frontPoint({ ...otomat, yaw }, 0, start),
  yaw,
  width: plan.halfWidth / length,
  depth: plan.depth * length + shift + start,
};
export const otomatDoor = { ...frontPoint(otomat, plan.door, 0), yaw: otomat.yaw };
const frame = publicRoom(otomatDoor, { ...plan, centre: -plan.door }, (u, d) => {
  const x = u + plan.door + plan.skew * d;
  if (d < plan.counter + 0.4) return true;
  if (d > -1.53) return x < 1.55 || x > 3.42;
  if (d > -2.21) return Math.abs(x) > 3.4;
  if (d > -8.98) {
    if (Math.abs(d - plan.table) < 2.91 && Math.abs(x) < 1.627) return true;
    return x < -2.908 || x > 2.875;
  }
  return x < -1.658 || x > 1.658;
});
export const pizzaHall = {
  ...frame,
  at: (x: number, d: number, turn = 0) => frame.point(x - plan.door - plan.skew * Math.min(0, d), d, turn),
  // Madmum and Baracca sit across the street within the same loading radius.
  handles(p: Point) {
    return frame.nearby(p) && !!frame.visit(p);
  },
};
export const otomatSteps = doorSteps(pizzaHall, otomat.yaw, 0.36, 0.321, 0.145, 3);
export function otomatArrival(drop: RoamDrop) {
  const pos = frame.visit(drop);
  if (pos?.inside && pos.d < -0.46 && frame.access(pos.u, pos.d)) return drop;
}
