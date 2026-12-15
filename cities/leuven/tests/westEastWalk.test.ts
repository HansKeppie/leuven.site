import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { clearPath, moveRunner, type Point } from '../../../shared/game.ts';
import { BusTrip, streetRoute } from '../../../web/src/game/busTrip.ts';
import { landmarks } from '../../../web/src/game/guide.ts';
import { Path, type BusRoute } from '../../../web/src/game/routes.ts';
import { shopWalk } from '../../../web/src/game/venues.ts';
import { westEastWalk } from '../bake/westEastWalk.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();
const street = { move: (p: Point, dx: number, dz: number) => shopWalk(nav, p, dx, dz) };
const services: BusRoute[] = JSON.parse(readFileSync('cities/leuven/static/game/buses.json', 'utf8'));
// Check every platform as if a bus were waiting there for the whole walk.
const stopped = services.map(streetRoute).flatMap((route) => {
  const path = new Path(route.points);
  return route.stops.map((_, i) => {
    const bus = new BusTrip(route, path, 0);
    bus.arrive(i);
    return bus;
  });
});

it('reaches all five Explore markers from the street in order', () => {
  const stops = [westEastWalk[0].start, ...westEastWalk.map(({ end }) => end)];
  expect(stops.map(({ name }) => name)).toEqual([
    'Kruidtuin', 'Brusselsestraat', 'Grote Markt', 'Bondgenotenlaan', 'Station Leuven',
  ]);
  for (const stop of stops) {
    const [, x, z] = landmarks.find(([name]) => name === stop.name)!;
    expect(nav.positionOpen(stop), stop.name).toBe(true);
    expect(Math.hypot(x - stop.x, z - stop.z), stop.name).toBeLessThan(15);
    expect(clearPath(nav, stop, { x, z }), stop.name).toBe(true);
  }
});

// Run each leg independently so a closure on the first one cannot hide a later problem.
it.each(westEastWalk)('walks $start.name → $end.name at normal speed', ({ start, end, path }) => {
  const player = { x: start.x, z: start.z, riding: false, velocity: 0, yaw: 0, pitch: 0 };
  let metres = 0;
  for (let i = 1; i < path.length; i++) {
    const { x, z } = path[i - 1];
    const dx = path[i].x - x, dz = path[i].z - z;
    const length = Math.hypot(dx, dz);
    const input = { forward: 1, strafe: 0, sprint: false, pitch: 0, yaw: Math.atan2(-dx, -dz) };
    // Finish exactly on the bend with walking steps no longer than 4 cm.
    const steps = Math.ceil(length / 0.04);
    for (let step = 1; step <= steps; step++) {
      const t = step / steps;
      const p = { x: x + t * dx, z: z + t * dz };
      moveRunner(street, player, input, length / (2.45 * steps));
      const bus = stopped.find((trip) => trip.covers(p));
      if (bus || !nav.positionOpen(p) || Math.hypot(player.x - p.x, player.z - p.z) > 0.001) {
        const distance = (metres + length * t).toFixed(2);
        const reason = bus ? ` · bus ${bus.route.line} at ${bus.here}` : '';
        throw Error(`First obstruction ${distance} m from ${start.name} at (${p.x.toFixed(2)}, ${p.z.toFixed(2)})${reason}`);
      }
    }
    metres += length;
  }
  expect(player.x).toBeCloseTo(end.x, 3);
  expect(player.z).toBeCloseTo(end.z, 3);
});
