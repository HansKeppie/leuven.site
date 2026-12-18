import { doorSteps } from './doorSteps.ts';
import { frontPoint } from './fittedFronts.ts';
import type { RoamDrop } from './game.ts';
import { publicRoom } from './publicRoom.ts';
import plan from './taste.json' with { type: 'json' };

export const taste = { file: 'Taste', x: -17.59, z: 445.11, yaw: 1.4559 };
export const tastePlan = plan;
export const tasteDoor = { ...frontPoint(taste, plan.door, 0), yaw: taste.yaw };
// The front salon extends over a wider bay than the room behind it.
// Leave the next house intact all the way to its rear wall.
export const tasteOpenings = [
  { ...taste, width: plan.halfWidth, depth: plan.frontDepth },
  {
    ...frontPoint(taste, (plan.rearLeft + plan.rearRight) / 2, -plan.frontDepth),
    width: (plan.rearRight - plan.rearLeft) / 2,
    depth: plan.depth - plan.frontDepth,
  },
];
const frame = publicRoom(tasteDoor, { ...plan, centre: -plan.door }, (u, d) => {
  const x = u + plan.door;
  if (d < plan.service + 0.443) return true;
  if (d > -3.147) return x < 0.411 || x > 1.824;
  if (d > -3.661) return x < -2.029 || x > 1.824;
  if (d > -4.114) return x < -2.029 || x > 0.167;
  if (d > -6.822) return x < -2.029 || x > -0.878;
  return x < -1.983 || x > -0.932;
});
export const salon = {
  ...frame,
  at: (u: number, d: number, turn = 0) => frame.point(u - plan.door, d, turn),
  visit(p: Parameters<typeof frame.visit>[0]) {
    const pos = frame.visit(p);
    if (pos && pos.d < -plan.frontDepth && (pos.u + plan.door < plan.rearLeft || pos.u + plan.door > plan.rearRight))
      return;
    return pos;
  },
};
export const tasteSteps = doorSteps(salon, taste.yaw, 0.335, 0.329, 0.158, 2);
export function tasteArrival(drop: RoamDrop) {
  const p = salon.visit(drop);
  if (p?.inside && p.d < -0.46 && frame.access(p.u, p.d)) return drop;
}
