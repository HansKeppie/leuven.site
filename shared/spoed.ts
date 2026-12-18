import type { RoamDrop } from './game.ts';
import { publicRoom } from './publicRoom.ts';
import plan from './spoed.json' with { type: 'json' };

// The centre of the paired portals is OSM 3408509870. The walking
// approach faces the right-hand opening, along the baked south wall.
export const spoed = { file: 'Spoed', x: -2045.449, z: 374.593, yaw: 0.45595 };
export const spoedPlan = plan;
const frame = publicRoom(spoed, plan, (x, z) => {
  if (x < plan.divider && z > -3.37) return true;
  if (z > -2.12 && (x < -1.53 || x > 1.53)) return true;
  if (Math.abs(x - plan.divider) < 0.72 && (z > -3.1 || Math.abs(z + 7.45) < 0.74)) return true;
  if (z > -11.93) {
    // The mirrors leave too little room to pass between the two vans.
    if (x < plan.ambulances[1] + 1.59 && Math.abs(z - plan.vehicleDepth) < 3.58) return true;
    return Math.abs(x - plan.trolley[0]) < 0.72 && Math.abs(z - plan.trolley[1]) < 1.39;
  }
  if (z > -13.43) return Math.abs(x) > 1.13;
  // Open turning circle in front of the desk. Keep the queue, side
  // seats and play area separate, with an aisle between each row.
  if (z < -18.47 && x > -2.54 && x < 3.01) return true;
  if (x > 3.65 && z > -19.15 && z < -13.52) return true;
  if (x < -6.63 && z > -16.84) return true;
  return x > -6.3 && x < -2.76 && plan.rows.some((d) => Math.abs(z - d) < 0.79);
});
export const emergencyRoom = { ...frame, entry: frame.point(0, -14.79), at: frame.point };

export function spoedArrival(drop: RoamDrop) {
  const p = frame.visit(drop);
  if (p?.inside && p.d < -0.46 && frame.access(p.u, p.d)) return drop;
}
