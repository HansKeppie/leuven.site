import { publicRoom } from './publicRoom.ts';
import type { RoamDrop } from './game.ts';
import plan from './raffat.json' with { type: 'json' };

// Naamsestraat 45. The two side walls run diagonally behind the shopfront.
export const raffat = { file: 'Raffat', x: 5.62, z: 334.28, yaw: -1.6543 };
export const raffatPlan = plan;
const { rail, stair, first, front, skew, step, run, gallery, treads, floor } = plan;
const stage = floor + 3 * step;
const side = (u: number, d: number) => u + Math.min(0, d) * skew;
const room = publicRoom(raffat, plan, (u, d) => {
  const x = side(u, d);
  // From the dining aisle, go around the foot of the stairs. The
  // balustrade divides the two levels along their full shared length.
  if (d < stair - 0.4) return d < -13.1;
  if (x < rail - 0.34 && d < front - 0.39) return false;
  return x < rail + 0.34 || x > (d < -3.36 ? 0.66 : 0.88);
});
export const peacockRoom = {
  ...room,
  at: (x: number, d: number, turn = 0) => room.point(x - Math.min(0, d) * skew, d, turn),
};
export function raffatArrival(drop: RoamDrop) {
  const p = room.visit(drop);
  if (p?.inside && p.d < -0.46 && room.access(p.u, p.d)) return drop;
}
export function raffatLevel({ u, d }: { u: number; d: number }) {
  if (side(u, d) < rail && d < front) {
    return stage + (gallery - stage) * Math.min(1, Math.max(0, (d - stair + run * 0.5) / (run * treads)));
  }
  return floor + step * Math.min(3, Math.max(0, (first - d) / 0.32 + 0.5));
}

export function raffatPace({ u, d }: { u: number; d: number }, sprint: boolean) {
  if (!room.access(u, d)) return 1;
  if (
    (side(u, d) < rail && d < stair + run * treads + 0.4 && d > stair - 0.4) ||
    (d < first + 0.36 && d > first - 1.08)
  )
    return sprint ? 0.27 : 0.45;
  return 1;
}
