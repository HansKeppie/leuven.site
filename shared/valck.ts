import { doorSteps } from './doorSteps.ts';
import { frontPoint } from './fittedFronts.ts';
import type { Point, RoamDrop } from './game.ts';
import { publicRoom } from './publicRoom.ts';
import plan from './valck.json' with { type: 'json' };

// The pale entrance faces Tiensestraat. The brick wall and the bench
// follow the party walls, towards the rear of the adjoining Domus.
export const valck = { file: 'Valck', x: 186.02, z: 132.3, yaw: ((180 - 56.53) * Math.PI) / 180 };
export const valckPlan = plan;
const length = Math.hypot(1, plan.skew);
const yaw = valck.yaw - Math.atan(plan.skew);
const shift = (plan.halfWidth * Math.abs(plan.skew)) / length;
const start = shift - 0.2;
export const valckOpening = {
  ...frontPoint({ ...valck, yaw }, 0, start),
  yaw,
  width: plan.halfWidth / length,
  depth: plan.depth * length + shift + start,
};
export const valckDoor = { ...frontPoint(valck, plan.door, 0), yaw: valck.yaw };
const frame = publicRoom(valckDoor, { ...plan, centre: -plan.door }, (u, d) => {
  const x = u + plan.door + plan.skew * d;
  if (d < plan.counter + 0.46) return true;
  if (d > -2.396) return x < -1.54;
  if (d < plan.arch + 0.185) return Math.abs(x) > 1.09;
  if (x < -1.21) return true;
  for (let i = 0; i < plan.tables.length; i++) {
    if (Math.abs(d - plan.tables[i]) < 0.736 && x > plan.chairs[i] - 0.599) return true;
  }
  return x > 1.16;
});
export const musselRoom = {
  ...frame,
  at: (x: number, d: number, turn = 0) => frame.point(x - plan.door - plan.skew * Math.min(0, d), d, turn),
  // Leave the doorway next door under the control of the Domus taproom.
  handles(p: Point) {
    return frame.nearby(p) && !!frame.visit(p);
  },
};
export const valckSteps = doorSteps(musselRoom, valck.yaw, 0.36, 0.315, 0.14, 3);
export function valckArrival(drop: RoamDrop) {
  const pos = frame.visit(drop);
  if (pos?.inside && pos.d < -0.46 && frame.access(pos.u, pos.d)) return drop;
}
