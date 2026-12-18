import { doorSteps } from './doorSteps.ts';
import type { RoamDrop } from './game.ts';
import { publicRoom } from './publicRoom.ts';
import plan from './kater.json' with { type: 'json' };

// The centre bay faces Mechelsestraat. Leave the passage to Craenendonck
// on the outside of the west wall.
export const kater = { file: 'Kater', x: -83.16, z: -192.41, yaw: (116.79 * Math.PI) / 180 };
export const katerPlan = plan;
export const katerDoor = kater;
const frame = publicRoom(kater, plan, (u, d) => {
  if (Math.abs(Math.abs(u) - plan.post) < 0.553 && plan.beams.some((z) => Math.abs(d - z) < 0.562)) return true;
  if (u < -1.013 && d > -2.937) return true;
  if (u < -1.052 && d < plan.counter + 0.619) return true;
  if (plan.stools.some((x) => Math.hypot(u - x, d - plan.counter - 0.669) < 0.534)) return true;
  if (u > 2.066 && d > -7.256) return true;
  if (d < -8.849 || (d < plan.music && u > 1.106)) return true;
  return false;
});
export const jazzRoom = { ...frame, at: frame.point };
export const katerSteps = doorSteps(frame, kater.yaw, 0.298, 0.352, plan.floor, 1);
export function katerArrival(drop: RoamDrop) {
  const p = frame.visit(drop);
  if (p?.inside && p.d < -0.46 && frame.access(p.u, p.d)) return drop;
}
