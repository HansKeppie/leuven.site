import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { rectorSigns, rectorZebra, zebraLocal, zebraPoint } from '../../../shared/rector.ts';
import { BusTrip, streetRoute } from '../../../web/src/game/busTrip.ts';
import { Path, type BusRoute } from '../../../web/src/game/routes.ts';
import { crossingSpawn, RectorCrossing, rectorWalk } from '../../../web/src/game/rectorCrossing.ts';
import { playableGrid } from './playableGrid.ts';

function point(along: number, across: number) {
  const [x, z] = zebraPoint(along, across);
  return { x, z };
}
const north = rectorZebra.yaw, south = north + Math.PI;
const routes: BusRoute[] = JSON.parse(readFileSync('cities/leuven/static/game/buses.json', 'utf8'));
const lines = routes.map(streetRoute).map((route) => {
  const path = new Path(route.points);
  return { route, path, ...path.nearest(rectorZebra) };
}).filter((trip) => trip.distance < 5);

it('follows the marked crossing through the glass railing, clear of the two signposts', () => {
  const details = JSON.parse(readFileSync('cities/leuven/static/game/dressing.json', 'utf8'));
  expect(details).toContainEqual(['crossing', rectorZebra.x, rectorZebra.z, rectorZebra.yaw, 13717]);
  const nav = playableGrid();
  for (const [x, z, yaw] of rectorSigns) {
    expect(nav.positionOpen({ x, z })).toBe(false);
    const { along } = zebraLocal({ x, z });
    expect(-Math.sign(along) * Math.sin(yaw - north)).toBeCloseTo(1);
  }
  for (const side of [-0.55, -0.39, 0, 0.39, 0.55]) {
    for (let d = 0; d < rectorWalk.length; d += 0.05) {
      const p = rectorWalk.at(d, side);
      if (!nav.positionOpen(p)) throw Error('Obstructed at ' + JSON.stringify(p));
    }
  }
});

it('lets committed vehicles leave before the next walker sets off', () => {
  const zebra = new RectorCrossing();
  for (const kind of ['bus', 'driving', 'cycling'] as const) {
    zebra.reset();
    const p = point(0, -1.6);
    expect(crossingSpawn(p, kind)).toBe(true);
    zebra.vehicle(p, kind, north + Math.PI / 2);
    zebra.walker(point(0, -7.15), south);
    expect(zebra.waitAtKerb(point(0, -7.15), south)).toBe(true);
    expect(zebra.waitAtKerb(point(0, -7.15), north)).toBe(false);
    expect(zebra.room(p, north + Math.PI / 2, kind)).toBe(Infinity);
    expect(zebra.room(point(18, -1.8), north + Math.PI / 2, kind)).toBeLessThan(18);
    expect(zebra.room(point(-12, 1.8), south + Math.PI / 2, kind)).toBeLessThan(18);
    zebra.reset();
    expect(zebra.waitAtKerb(point(0, -7.15), south)).toBe(false);
    expect(zebra.room(point(18, -1.8), north + Math.PI / 2, kind)).toBe(Infinity);
  }
});

it('holds the north cycle link for a pedestrian leaving the crossing', () => {
  const zebra = new RectorCrossing();
  zebra.walker(point(0.45, -3.72), north);
  expect(zebra.room(point(-6, -6.4), south + Math.PI / 2, 'cycling')).toBeCloseTo(2.5);
});

it('stops twenty buses behind the paint for two walkers and resumes after the last one leaves', () => {
  expect(lines.length).toBeGreaterThanOrEqual(8);
  const zebra = new RectorCrossing();
  for (let i = 0; i < 20; i++) {
    const { route, path, at } = lines[i % lines.length];
    const bus = new BusTrip(route, path, at - 22 - i % 3);
    const dt = [1 / 60, 1 / 30, 0.1][i % 3];
    let held = 0, min = Infinity, firstLeft = false;
    for (let t = 0; t < 22; t += dt) {
      const a = -4.9 + 1.37 * t, b = 4.9 - 1.24 * (t - 2.8);
      zebra.reset();
      zebra.walker(point(-0.39, a), south);
      zebra.walker(point(0.39, b), north);
      const room = zebra.room(bus.position, bus.position.heading, 'bus');
      bus.step(dt, false, false, room);
      if (b < -4.15) continue;
      const front = Math.abs(zebraLocal(bus.position).along) - 6.15;
      min = Math.min(min, front);
      if (bus.speed < 0.01) held += dt;
      if (a > 5.3) {
        firstLeft = true;
        if (bus.speed > 0.01) throw Error(route.destination + ' moved before the second walker cleared');
      }
    }
    expect(firstLeft).toBe(true);
    expect(held).toBeGreaterThan(4);
    expect(min).toBeGreaterThan(2.35);
    expect(bus.s).toBeGreaterThan(at + 9);
  }
});

it('separates the two merging bikes and both buses in a queue on the approach', () => {
  const zebra = new RectorCrossing();
  const west = north + Math.PI / 2;
  for (const [kind, gap] of [['cycling', 2.75], ['bus', 12.95]] as const) {
    zebra.reset();
    const a = point(16, -1.5), b = point(16 + gap + 1, -2.35);
    zebra.vehicle(a, kind, west);
    zebra.vehicle(b, kind, west);
    expect(zebra.room(a, west, kind)).toBe(Infinity);
    expect(zebra.room(b, west, kind)).toBeCloseTo(1);
    zebra.walker(point(0, -7.1), south);
    expect(zebra.room(a, west, kind)).toBeLessThan(16);
    expect(zebra.room(b, west, kind)).toBeCloseTo(1);
  }
});
