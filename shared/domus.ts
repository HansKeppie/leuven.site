import { doorSteps } from './doorSteps.ts';
import { publicRoom } from './publicRoom.ts';
import { frontPoint } from './fittedFronts.ts';
import type { RoamDrop } from './game.ts';
import plan from './domus.json' with { type: 'json' };

// The existing green shopfront is one of the central storefronts, with
// a bearing in degrees. Its model origin stays on the Tiensestraat wall.
export const domus = { file: 'Domus', x: 181.82, z: 127.18, yaw: ((180 - 44.3) * Math.PI) / 180 };
export const domusPlan = plan;
export const domusDoor = { ...frontPoint(domus, plan.door, 0), yaw: domus.yaw };
const frame = publicRoom(domusDoor, { ...plan, centre: -plan.door }, (u, d) => {
  const x = u + plan.door;
  const [sx, sz, sw, sd] = plan.stair;
  if (Math.abs(x - sx) < sw / 2 + 0.34 && Math.abs(d - sz) < sd / 2 + 0.34) return true;
  if (d < plan.bar[1] + plan.bar[3] / 2 + 0.37) return true;
  // Include the two chairs tucked against the short sides.
  return plan.tables.some(([a, b]) => Math.abs(x - a) < 0.91 && Math.abs(d - b) < 1.36);
});
export const taproom = { ...frame, at: (x: number, d: number, turn = 0) => frame.point(x - plan.door, d, turn) };
// The landing and the lower stone in domus.py.
export const tapSteps = doorSteps(taproom, domus.yaw, 0.36, 0.342, 0.149, 2);
export function domusArrival(drop: RoamDrop) {
  const p = frame.visit(drop);
  if (p?.inside && p.d < -0.46 && frame.access(p.u, p.d)) return drop;
}
