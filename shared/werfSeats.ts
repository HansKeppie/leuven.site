import { werf } from './fittedFronts.ts';
import type { Point, RoamDrop } from './game.ts';
import type { Roster } from './presence.ts';
import { cafePlan, deWerf } from './werf.ts';

// The rear pair at each window table in hogeschool_fronts.py. Keep the
// body facing the table and let the visitor look towards the square.
export const windowSeats = cafePlan.tables.flatMap(([u, d], i) =>
  d < -2
    ? []
    : [-1, 1].map((side) => ({
        ...deWerf.point(u + side * 0.611, d - 0.314, (side * Math.PI) / 2 + 0.116 * Math.sin(i * 7 - 1)),
        look: werf.yaw + Math.PI - side * 0.46,
        side,
      })),
);
export type WindowChair = (typeof windowSeats)[number];

// A shared link can start in a clear aisle or exactly on a seated
// visitor. Leave the chair free and face it from the nearest aisle.
export function cafeArrival(drop: RoamDrop) {
  const local = deWerf.visit(drop);
  if (!local?.inside || local.d > -1.32) return;
  if (deWerf.access(local.u, local.d)) return drop;
  const seat = windowSeats.find((chair) => Math.hypot(chair.x - drop.x, chair.z - drop.z) < 0.05);
  if (!seat) return;
  const { u, d } = deWerf.local(seat);
  const aisle = u > 0 ? deWerf.point(u + seat.side * 0.74, d) : deWerf.point(u, d - 0.94);
  const spot = deWerf.local(aisle);
  if (!deWerf.access(spot.u, spot.d)) return;
  aisle.yaw = Math.atan2(aisle.x - seat.x, aisle.z - seat.z);
  return aisle;
}

export function windowSeat(visitor: RoamDrop) {
  let nearest: WindowChair | undefined;
  let gap = 1.16;
  for (const seat of windowSeats) {
    const dx = visitor.x - seat.x,
      dz = visitor.z - seat.z;
    const distance = Math.hypot(dx, dz);
    if (distance >= gap || dx * Math.sin(visitor.yaw) + dz * Math.cos(visitor.yaw) < 0.78 * distance) continue;
    // Approach from behind the backrest or the aisle, never across the table.
    if ((dx * Math.cos(werf.yaw) - dz * Math.sin(werf.yaw)) * seat.side < -0.22) continue;
    nearest = seat;
    gap = distance;
  }
  return nearest;
}

// Only offer unoccupied chairs to new visitors. If two clients
// sit during the same network interval, the lower player number stays.
export function seatTaken(chair: WindowChair, players: Roster, before = Infinity) {
  for (const [id, p] of players)
    if (id < before && p.mode === 'seated' && Math.hypot(p.x - chair.x, p.z - chair.z) < 0.25) return true;
  return false;
}

export function aislePoint(start: RoamDrop, players: Roster) {
  const { u, d } = deWerf.local(start);
  const clear = (q: Point) => {
    for (const p of players.values()) if (Math.hypot(q.x - p.x, q.z - p.z) < 0.54) return false;
    return true;
  };
  if (clear(start)) return start;
  // Stay on the same side of all chair backs, even when the original
  // standing point has been taken by someone walking past.
  for (const distance of [0.64, 1.18]) {
    for (let i = 0; i < 8; i++) {
      const dx = distance * Math.sin((i * Math.PI) / 4),
        dz = -distance * Math.cos((i * Math.PI) / 4);
      const target = deWerf.point(u + dx, d + dz);
      if (!clear(target)) continue;
      let open = true;
      for (let j = 1; j <= 16; j++)
        if (!deWerf.access(u + (dx * j) / 16, d + (dz * j) / 16)) {
          open = false;
          break;
        }
      if (open) return { x: target.x, z: target.z, yaw: start.yaw };
    }
  }
}
