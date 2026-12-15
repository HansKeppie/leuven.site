import type { Point } from '../../../shared/game.ts';
import { rectorZebra, zebraLocal, zebraPoint } from '../../../shared/rector.ts';
import { Path } from './routes.ts';

// Join the platform pavement to the north side of Bondgenotenlaan.
export const rectorWalk = new Path([
  zebraPoint(-34, 5.8), zebraPoint(-17, 6.6), zebraPoint(-2, 6.2), zebraPoint(-0.5, 5.65),
  zebraPoint(0, 4.7), zebraPoint(0, -6.9), zebraPoint(0.5, -7.55), zebraPoint(2, -7.9),
  zebraPoint(5, -7.05), zebraPoint(10, -5.9), zebraPoint(34, -5.9),
]);

// The plaza's diagonal outline ends in the middle of the carriageway.
// Meet the platform pavement before the diagonal reaches the bus lane.
export function rectorPavement(points: [number, number][]) {
  return points.length === 2 && points[1][0] === 208.43 && points[1][1] === 54.69
    ? [points[0], zebraPoint(-8.1, 6.36)]
    : points;
}

type Traffic = 'driving' | 'cycling' | 'bus';
const halfLength = { driving: 2.55, cycling: 1.05, bus: 6.15 };
// The cycle link meets the road 4.61 m east of the zebra. Hold
// westbound motors behind that junction as well as the paint.
const line = (kind: Traffic, direction: number) => direction > 0 ? 2.45 : kind === 'cycling' ? 3.9 : 6.7;
const near = (p: Point) => Math.abs(p.x - rectorZebra.x) < 38 && Math.abs(p.z - rectorZebra.z) < 17;

export function onZebra(p: Point) {
  if (!near(p)) return false;
  const { along, across } = zebraLocal(p);
  return Math.abs(along) < 1.65 && Math.abs(across) < 4.15;
}

export function crossingSpawn(p: Point, kind: Traffic | 'walking') {
  if (!near(p)) return false;
  const { along, across } = zebraLocal(p);
  return Math.abs(across) < 5.3 && Math.abs(along) < (kind === 'walking' ? 1.65 : 9);
}

// Snapshot before moving anyone. An actor already covering the stripes
// must clear them before a waiting walker can set off. The gap between
// the two lines leaves room for crossing traffic to start from rest.
export class RectorCrossing {
  private vehicles: { p: Point; kind: Traffic; along: number; across: number; direction: number }[] = [];
  pedestrians = false;
  occupied = false;

  reset() {
    this.pedestrians = this.occupied = false;
    this.vehicles.length = 0;
  }
  walker(p: Point, heading?: number) {
    if (!near(p)) return;
    const { along, across } = zebraLocal(p);
    const crossing = heading !== undefined && Math.abs(Math.cos(heading - rectorZebra.yaw)) > 0.65;
    // On the north side the cycle link runs between the pavement
    // and the carriageway. Keep it clear until the last walker exits.
    if (Math.abs(along) < 1.68 && across > (crossing ? -7.65 : -4.15) && across < (crossing ? 5.3 : 4.15))
      this.pedestrians = true;
  }
  vehicle(p: Point, kind: Traffic, heading: number) {
    if (!near(p)) return;
    const { along, across } = zebraLocal(p);
    const direction = -Math.sign(Math.sin(heading - rectorZebra.yaw));
    this.vehicles.push({ p, kind, along, across, direction });
    const ahead = -along * direction;
    if (ahead < halfLength[kind] + line(kind, direction) - 0.5 && ahead > -halfLength[kind] - 1.95 &&
        Math.abs(across) < (kind === 'cycling' ? 6.9 : 3.95)) this.occupied = true;
  }
  room(p: Point, heading: number, kind: Traffic) {
    if (!near(p)) return Infinity;
    const { along, across } = zebraLocal(p);
    const forward = -Math.sin(heading - rectorZebra.yaw);
    if (Math.abs(across) > (kind === 'cycling' ? 7 : 4) || Math.abs(forward) < 0.2) return Infinity;
    const direction = Math.sign(forward);
    const front = -along * direction - halfLength[kind];
    const limit = line(kind, direction);
    let room = !this.pedestrians || front < limit - 0.5 ? Infinity : Math.max(0, front - limit);
    // Two bike lanes merge just before the stripes. Sort by progress
    // towards the crossing, keeping insertion order for exact ties.
    // Successive buses also need separate spaces at the stop line.
    let before = true;
    if (front > 0) for (const other of this.vehicles) {
      if (other.p === p) { before = false; continue; }
      if (other.kind !== kind || other.direction !== direction || Math.abs(other.across - across) > 2.2) continue;
      const gap = (other.along - along) * direction;
      if (gap > 0 || (gap === 0 && before)) room = Math.min(room, Math.max(0, gap - 2 * halfLength[kind] - 0.65));
    }
    return room;
  }
  waitAtKerb(p: Point, heading: number) {
    if (!this.occupied || !near(p)) return false;
    const { along, across } = zebraLocal(p);
    return Math.abs(along) < 1.68 && ((across > 3.95 && across < 4.85) || (across < -6.65 && across > -7.4)) &&
      Math.cos(heading - rectorZebra.yaw) * across > 0;
  }
}
