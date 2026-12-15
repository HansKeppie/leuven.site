import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { railPoint, platformWalk } from '../../../shared/spoorlijn.ts';
import { boardingPoint, streetRoute } from '../../../web/src/game/busTrip.ts';
import { fromPlatform, heverleeTransfer, rampJoin } from '../../../web/src/game/heverleeTransfer.ts';
import type { BusRoute } from '../../../web/src/game/routes.ts';
import { walkingDirections } from '../../../web/src/game/walkingRoute.ts';
import { playableGrid } from './playableGrid.ts';

const source: BusRoute[] = JSON.parse(readFileSync('cities/leuven/static/game/buses.json', 'utf8'));
const routes = source.map(streetRoute);
const connection = heverleeTransfer(routes)!;

it('offers the campus-bound service only when line 2 continues beyond Heverlee Station', () => {
  const { route, index } = connection;
  expect(route.line).toBe('2');
  expect(route.stops[index][1]).toBe('Heverlee Station');
  expect(route.stops[index + 1][1]).toBe('Heverlee H.Hartinstituut');
  expect(heverleeTransfer([])).toBeUndefined();
  expect(heverleeTransfer(routes.filter((r) => r !== route))).toBeUndefined();
  expect(heverleeTransfer([{ ...route, stops: route.stops.slice(0, index + 1) }])).toBeUndefined();
});

it('links the platform, ramp and pavement to the actual bus door without a gap', () => {
  const grid = playableGrid();
  const marker = boardingPoint(connection, (p) => grid.positionOpen(p))!;
  const directions = walkingDirections();
  let street;
  for (let i = 0; i < 100 && !street; i++) street = directions(grid, rampJoin, marker);
  expect(street).toBeDefined();
  // Check a train arrival, the far side of the shelter, and the platform edge.
  for (const p of [railPoint(1, -7.318, -4.212), railPoint(1, 14, -5.8), railPoint(1, -37, -2.4)]) {
    const route = fromPlatform(p, street)!;
    let distance = 0;
    let platform = true;
    for (const to of route.path.slice(route.next)) {
      const dx = to.x - p.x, dz = to.z - p.z;
      distance += Math.hypot(dx, dz);
      if (platform) platformWalk(1, p, dx, dz, true);
      else grid.move(p, dx, dz);
      expect(p.x).toBeCloseTo(to.x, 3);
      expect(p.z).toBeCloseTo(to.z, 3);
      if (to === rampJoin) platform = false;
    }
    expect(p).toMatchObject({ x: expect.closeTo(marker.x, 3), z: expect.closeTo(marker.z, 3) });
    expect(distance).toBeCloseTo(route.metres, 3);
  }
  expect(fromPlatform(rampJoin, undefined)).toBeUndefined();
});
