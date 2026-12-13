import { Path } from './routes.ts';
import type { Point } from '../../../shared/game.ts';
import { lane, courses, outside, tastingRoute, type Course, type DiningTable } from '../../../shared/muntstraat.ts';

// Face along the lane instead of aiming through the buildings on the bend.
const street = new Path(lane);
export function towardNextTable(from: Point, to: Point) {
  const start = street.nearest(from).at;
  const ahead = street.nearest(to).at - start;
  const target = street.at(start + Math.max(-10, Math.min(10, ahead)));
  return Math.atan2(from.x - target.x, from.z - target.z);
}

// Both ends of the table face the same model origin. This also fixes the
// return point after a jump from Explore, where no approach path exists.
export const chairs = (table: DiningTable) =>
  ([-1, 1] as const).map((side) => ({
    ...outside(table, 0.66 * side, 0),
    yaw: table.yaw - (side * Math.PI) / 2,
    table,
    side,
    reserved: table.reserved,
    occupied: false,
  }));

export type DiningSeat = ReturnType<typeof chairs>[number];
export function dinnerTrail(seats: DiningSeat[]) {
  const route = tastingRoute.map((name) => seats.find((s) => s.table.room.name === name && s.reserved)!);
  const served = new Set<Course>();
  try {
    const saved = JSON.parse(localStorage.getItem('leuven.dinner') || '[]');
    if (Array.isArray(saved))
      for (const item of Object.keys(courses) as Course[]) if (saved.includes(item)) served.add(item);
  } catch {
    /* Keep the tasting route playable in private browsing. */
  }
  // A replay starts at the first table without erasing a finished collection.
  let replay: Set<Course> | undefined;
  function next() {
    return route.find((s) => !(replay ?? served).has(s.table.room.course));
  }
  function progress() {
    return (replay ?? served).size + ' / ' + route.length;
  }
  function taste(course: Course) {
    replay?.add(course);
    served.add(course);
    try {
      localStorage.setItem('leuven.dinner', JSON.stringify([...served]));
    } catch {
      /* session only */
    }
  }
  function start() {
    if (!next()) replay = new Set();
    return next()!;
  }
  return { next, progress, taste, start };
}
