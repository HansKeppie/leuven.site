import type { Point } from '../../../shared/game.ts';
import type { BusTrip } from './busTrip.ts';
import type { Path } from './routes.ts';

// Rebuild a believable approach when a view first opens at J.Stasstraat.
// Use the two existing road slots behind the bus. Their ordinary traffic
// IDs, drivers and destinations survive the stop and any later takeover.
export function busApproach(path: Path, bus: BusTrip) {
  const { at } = path.nearest(bus.position);
  const direction = Math.cos(path.at(at).heading - bus.position.heading) > 0 ? 1 : -1;
  function place(slot: number, spacing: number) {
    const index = (Math.round(at / spacing) - slot) * direction;
    if (index !== 0 && index !== 1) return;
    return { at: at - direction * (20 + 17 * index), direction };
  }
  // Another slot can be close to the stop late in its spawn cycle.
  // Reserve the first 48 m for the two approaches and the rear bumper.
  function reserved(s: number, dir: number) {
    return dir === direction && (at - s) * direction >= 0 && (at - s) * direction < 48;
  }
  return { place, reserved };
}

export function alongAvenue(p: Point, heading: number) {
  return Math.abs(p.x - 540) < 150 && Math.abs(p.z + 32 + 0.265 * (p.x - 540)) < 4 &&
    Math.abs(Math.cos(heading - 1.83)) > 0.98;
}

// Project the leading vehicle's rear corners onto the follower's lane.
// Leave room for the longest van and a 1.5 m gap, even if a bus pulls
// over towards the pavement. Ignore opposite and crossing traffic.
export function queueRoom(p: Point, heading: number, q: Point, facing: number, bus: boolean) {
  const x = q.x - p.x, z = q.z - p.z;
  if (Math.abs(x) > 35 || Math.abs(z) > 16) return Infinity;
  const c = Math.cos(heading - facing);
  if (c < 0.94) return Infinity;
  const dx = Math.sin(heading), dz = Math.cos(heading);
  const ahead = x * dx + z * dz;
  if (ahead <= 0 || Math.abs(x * dz - z * dx) > (bus ? 2.45 : 2.12)) return Infinity;
  const depth = c * (bus ? 6.15 : 2.5) + Math.abs(Math.sin(heading - facing)) * (bus ? 1.32 : 1.06);
  return Math.max(0, ahead - depth - 2.5 - 1.5);
}
