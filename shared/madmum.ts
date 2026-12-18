import { frontPoint } from './fittedFronts.ts';
import { publicRoom } from './publicRoom.ts';
import type { Point, RoamDrop } from './game.ts';
import plan from './madmum.json' with { type: 'json' };

// Centre of the chamfer between Muntstraat and Tiensestraat. The door
// is in the right arch. Only the wall along Tiensestraat fans out.
export const madmum = { file: 'Madmum', x: 213.10476, z: 207.49572, yaw: 0.70016 };
export const coffeePlan = plan;
export const coffeeDoor = { ...frontPoint(madmum, plan.door, 0), yaw: madmum.yaw };
const yaw = madmum.yaw + Math.atan(1 / plan.splay);
export const coffeeWindows = { ...frontPoint(madmum, plan.halfWidth, 0), yaw };
const room = publicRoom(
  coffeeDoor,
  { ...plan, centre: -plan.door, skew: plan.splay / 2, flare: plan.splay / 2 },
  (u, d) => {
    const x = u + plan.door;
    if (d < plan.counter + 0.42) return true;
    if (Math.hypot(x - plan.roaster[0], d - plan.roaster[1]) < 1.37) return true;
    if (x < -1.62 && d < -2.35) return true;
    // Leave a clear path between the bench and the counter, past the display.
    return x > 1.53 - d * plan.splay && d > -4.34;
  },
);
export const coffeeHouse = {
  ...room,
  at: (x: number, d: number, turn = 0) => room.point(x - plan.door, d, turn),
  // The bounding squares of this corner and Baracca overlap. Give
  // Baracca its own collision rules right up to the party wall.
  handles(p: Point) {
    return room.nearby(p) && !!room.visit(p);
  },
};
export function coffeeArrival(drop: RoamDrop) {
  const p = room.visit(drop);
  if (p?.inside && p.d < -0.46 && room.access(p.u, p.d)) return drop;
}
