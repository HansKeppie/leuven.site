import type { RoamDrop } from './game.ts';
import { publicRoom } from './publicRoom.ts';
import plan from './spoed.json' with { type: 'json' };

// The centre of the paired portals is OSM 3408509870. The walking
// approach faces the right-hand opening, along the baked south wall.
export const spoed = { file: 'Spoed', x: -2045.449, z: 374.593, yaw: 0.45595 };
export const spoedPlan = plan;
const frame = publicRoom(spoed, plan, (x, z) => {
  if (x < plan.divider && z > -4.15) return true;
  if (z > -2.12 && (x < -1.53 || x > 1.53)) return true;
  if (Math.abs(x - plan.divider) < 0.72 && (z > -3.1 || Math.abs(z + 7.45) < 0.74)) return true;
  return z < -11.93;
});
export const emergencyRoom = { ...frame, at: frame.point };

export function spoedArrival(drop: RoamDrop) {
  const p = frame.visit(drop);
  if (p?.inside && p.d < -0.46 && frame.access(p.u, p.d)) return drop;
}
