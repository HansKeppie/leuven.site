import { coffeeDisplays } from './diestWest.ts';
import { frontPoint } from './fittedFronts.ts';
import { publicRoom } from './publicRoom.ts';
import type { RoamDrop } from './game.ts';
import plan from './mok.json' with { type: 'json' };

// The existing DiestCoffee row supplies the stone piers and the display window.
export const mok = { ...coffeeDisplays[5], file: 'Mok' };
export const mokPlan = plan;
export const mokDoor = { ...frontPoint(mok, plan.door, 0), yaw: mok.yaw };
const frame = publicRoom(mokDoor, { ...plan, centre: -plan.door }, (u, d) => {
  const x = u + plan.door;
  // Staff side of the U, from the register round to the pickup counter.
  if (d > plan.rear - 0.34 && d < plan.front + 0.34 && x > plan.edge - 0.34) return true;
  if (x > -0.43 && Math.abs(d - plan.arch) < 0.43) return true;
  if (x > -0.32 && d < plan.arch) return true;
  return plan.stools.some((seat) => Math.hypot(x - seat, d - plan.rear + 0.37) < 0.59);
});
export const mokBar = {
  ...frame,
  at: (x: number, d: number, turn = 0) => frame.point(x - plan.door, d, turn),
};
export function mokArrival(drop: RoamDrop) {
  const p = frame.visit(drop);
  if (p?.inside && p.d < -0.46 && frame.access(p.u, p.d)) return drop;
}
