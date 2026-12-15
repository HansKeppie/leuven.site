import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesDir, tilesCity } from '../../../server/src/core/load.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';
import { lightPosts, squarePlantings } from '../../../shared/beckerRemy.ts';
import { footprints } from '../../../shared/livingCity.ts';
import { cityGrid, WalkGrid } from '../../../shared/game.ts';
import { Path, type BusRoute } from '../../../web/src/game/routes.ts';
import { BusTrip, streetRoute } from '../../../web/src/game/busTrip.ts';
import { walkFromStop } from '../../../web/src/game/busPlanner.ts';

const base = 'cities/leuven/static';
const sources: BusRoute[] = JSON.parse(readFileSync(base + '/game/buses.json', 'utf8'));
const routes = sources.map(streetRoute);

it('removes short platform spurs while retaining calls and arc lengths on the through street', () => {
  const shape: BusRoute = {
    line: 'X',
    destination: 'Test',
    points: [
      [0, 0],
      [20, 0],
      [20, 8],
      [20, 0],
      [31, 0],
      [31, -4],
      [31, 0],
      [60, 0],
    ],
    stops: [
      [0, 'A'],
      [28, 'B'],
      [51, 'C'],
      [84, 'D'],
    ],
  };
  const fixed = streetRoute(shape);
  expect(fixed.points).toEqual([
    [0, 0],
    [20, 0],
    [31, 0],
    [60, 0],
  ]);
  expect(fixed.stops).toEqual([
    [0, 'A'],
    [20, 'B'],
    [31, 'C'],
    [60, 'D'],
  ]);
  expect(shape.stops[2][0]).toBe(51);
  expect(routes).toHaveLength(9);
  let pruned = 0;
  for (const [i, r] of routes.entries()) {
    pruned += (sources[i].points.length - r.points.length) / 2;
    expect(r.stops.map((s) => s[1])).toEqual(sources[i].stops.map((s) => s[1]));
  }
  expect(pruned).toBe(17);
});

it('offers a clear landing to the right of the bus at every stop in both directions', () => {
  const { grid, bits } = cityGrid(Uint8Array.from(gunzipSync(readFileSync(base + '/game/leuven.bin.gz'))).buffer);
  const walls = join(tilesDir(), 'walk-clearance.bin.gz');
  const live = tilesCity() === 'leuven' && existsSync(walls);
  const nav = new WalkGrid(
    grid,
    bits,
    [...lightPosts, ...squarePlantings.flatMap(footprints), ...readStreetFixtures(base)],
    live ? gunzipSync(readFileSync(walls)) : undefined,
    live ? JSON.parse(readFileSync(join(tilesDir(), 'game-nav.json'), 'utf8')) : grid,
  );
  let count = 0;
  const markers = new Set<string>();
  for (const route of routes) {
    const path = new Path(route.points);
    const trip = new BusTrip(route, path, 0);
    for (const [i, [, name]] of route.stops.entries()) {
      trip.arrive(i);
      expect(trip.here).toBe(name);
      expect(trip.next).toBe(route.stops[i + 1]?.[1]);
      if (trip.next) expect(trip.remaining).toBeGreaterThan(0);
      const { x, z, heading } = trip.position;
      const out = trip.exit((q) => nav.positionOpen(q));
      expect(nav.positionOpen(trip.position), name).toBe(true);
      expect(nav.positionOpen(out), name).toBe(true);
      expect(-(out.x - x) * Math.cos(heading) + (out.z - z) * Math.sin(heading)).toBeGreaterThan(1.9);
      const target = walkFromStop(name);
      if (target) {
        markers.add(target[0]);
        expect(Math.hypot(target[1] - out.x, target[2] - out.z)).toBeLessThan(380);
      }
      count++;
    }
  }
  expect(count).toBe(224);
  expect(markers.has('De Bruul')).toBe(true);
  expect(markers.size).toBe(10);
});

it('departs, calls, dwells and holds at the terminus while the passenger stays aboard', () => {
  for (const route of routes) {
    const trip = new BusTrip(route, new Path(route.points), 0);
    trip.arrive(0);
    for (let i = 1; i < route.stops.length; i++) {
      const s = trip.s;
      for (let j = 0; j < 68; j++) trip.step(0.1, true);
      expect(trip.s).toBe(s);
      let arrived = false;
      for (let j = 0; j < 2200 && !arrived; j++) arrived = trip.step(0.1, true);
      expect(arrived).toBe(true);
      expect(trip.here).toBe(route.stops[i][1]);
      expect(trip.speed).toBe(0);
    }
    const last = trip.s;
    for (let i = 0; i < 200; i++) trip.step(0.1, true);
    expect(trip.s).toBe(last);
    expect(trip.next).toBeUndefined();
    for (let i = 0; i < 2400 && trip.s >= last; i++) trip.step(0.1, false);
    expect(trip.s).toBeLessThan(last);
  }
});

it('keeps walkers outside the cabin and yields before crossing a moving bus', () => {
  const route: BusRoute = {
    line: 'X',
    destination: 'Test',
    points: [
      [0, -50],
      [0, 50],
    ],
    stops: [
      [0, 'A'],
      [100, 'B'],
    ],
  };
  const trip = new BusTrip(route, new Path(route.points), 50);
  const { x, z } = trip.position;
  expect(trip.covers({ x, z: z + 5.9 })).toBe(true);
  expect(trip.covers({ x: x - 2, z: z + 4 })).toBe(false);
  expect(trip.makeRoom({ x: x - 2.6, z: z + 7 }, Math.PI / 2, 1.3)).toBe(0);
  expect(trip.makeRoom({ x: x - 2.6, z: z + 7 }, -Math.PI / 2, 1.3)).toBeUndefined();
  expect(trip.makeRoom({ x: x - 1, z: z + 12 }, 0, 1.3)).toBeGreaterThan(0);
  expect(trip.makeRoom({ x: x - 1, z: z + 12 }, Math.PI, 4)).toBeLessThan(0);
  expect(trip.makeRoom({ x, z: z - 9 }, 0, 1.3)).toBeUndefined();
});

it('keeps the tail of line 2 clear of the eastbound cycle lane through the turn at Martelarenplein', () => {
  const route = routes.find((r) => r.line === '2' && r.destination === 'Leuven Engels Plein')!;
  const path = new Path(route.points);
  const approach = new BusTrip(route, path, path.nearest({ x: 979.3, z: -146.23 }).at);
  approach.speed = 9.4;
  for (let i = 0; i < 180; i++) {
    approach.step(1 / 60, false);
    for (let x = 988; x <= 997; x += 0.2) {
      const tyre = { x, z: -145.22 - (x - 988) * 0.2545 };
      expect(approach.covers(tyre, 0.45)).toBe(false);
    }
  }
  expect(approach.position.z).toBeLessThan(-160);
});
