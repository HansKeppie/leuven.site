import { frontPoint } from './fittedFronts.ts';
import { publicRoom } from './publicRoom.ts';
import type { RoamDrop } from './game.ts';
import plan from './nosh.json' with { type: 'json' };

// Naamsestraat 14. The back of the building shifts towards Muntstraat.
// Shift the two long benches, but keep the door parallel to the street.
export const nosh = { file: 'Nosh', x: 15.29, z: 145.9, yaw: 1.4981 };
export const noshPlan = plan;
// A single cut parallel to the party walls. Its shallow end extends to
// the far corner of the sill and its deep end includes both oven corners.
const length = Math.hypot(1, plan.skew);
const yaw = nosh.yaw - Math.atan(plan.skew);
const shift = (plan.halfWidth * plan.skew) / length;
const start = shift - 0.23;
export const noshOpening = {
  ...frontPoint({ ...nosh, yaw }, 0, start),
  yaw,
  width: plan.halfWidth / length,
  depth: plan.depth * length + shift + start,
};
export const noshDoor = { ...frontPoint(nosh, plan.door, 0), yaw: nosh.yaw };
const frame = publicRoom(noshDoor, { ...plan, centre: -plan.door }, (u, d) => {
  const x = u + plan.door + plan.skew * d;
  if (d < plan.counter + 0.39) return true;
  if (Math.abs(x) > 4.08) return true;
  if (Math.abs(x) > 2.49 && plan.tables.some((z) => Math.abs(d - z) < 0.741)) return true;
  if (Math.abs(x - 0.036) < 1.504 && d < plan.pay + 0.83 && d > plan.pay - 3.63) return true;
  if (Math.abs(x - 0.68) < 1.197 && d < -1.32 && d > -4.43) return true;
  return false;
});
export const bagelBar = {
  ...frame,
  at: (x: number, d: number, turn = 0) => frame.point(x - plan.door - plan.skew * Math.min(0, d), d, turn),
};
export function noshArrival(drop: RoamDrop) {
  const pos = frame.visit(drop);
  if (pos?.inside && pos.d < -0.46 && frame.access(pos.u, pos.d)) return drop;
}
