import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';
import { clearPath, type Point } from '../../../shared/game.ts';
import { rectorPaving, rectorSeats, windbreak } from '../../../shared/rector.ts';
import { BusTrip, streetRoute } from '../../../web/src/game/busTrip.ts';
import { Path, type BusRoute } from '../../../web/src/game/routes.ts';
import { platform, shelter, south, tafelrond, north, crossing, back, church, market } from '../bake/rectorWalks.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static',
  nav = playableGrid();
const routes: BusRoute[] = JSON.parse(readFileSync(dir + '/game/buses.json', 'utf8')).map(streetRoute);
function atStop(route: BusRoute) {
  const bus = new BusTrip(route, new Path(route.points), 0);
  bus.arrive(route.stops.findIndex(([, name]) => name.startsWith('Rector De Somerplein')));
  return bus;
}
const trips = routes.filter((r) => r.stops.some(([, n]) => n.startsWith('Rector De Somerplein'))).map(atStop);
const platformA = trips.filter((bus) => bus.here?.endsWith('perron A')),
  platformC = trips.find((bus) => bus.here?.endsWith('perron C'))!;
const open = (p: Point) => nav.positionOpen(p);

it('puts passengers on the paving beside the front door on all four outbound lines', () => {
  expect(platformA.map((t) => t.route.line).sort()).toEqual(['1', '2', '3', '4a']);
  for (const bus of platformA) {
    const { x, z, heading: h } = bus.position;
    const door = (d: number) =>
      [x + 4.49 * Math.sin(h) - d * Math.cos(h), z + 4.49 * Math.cos(h) + d * Math.sin(h)] as const;
    expect(rectorPaving(...door(1.32))).toBe('street');
    expect(rectorPaving(...door(2.16))).toBe('path');
    const p = bus.exit(open),
      [u, v] = door(2.95);
    expect(Math.hypot(u - p.x, v - p.z)).toBeLessThan(0.01);
    expect(rectorPaving(p.x, p.z)).toBe('path');
  }
});

it('keeps both walks open from the door to Grote Markt with both buses stationary', () => {
  for (const a of platformA) {
    const buses = [a, platformC];
    for (const [bus, line] of [
      [a, [...platform, ...shelter, ...south, ...tafelrond, market]],
      [a, [...platform, ...shelter, ...north, ...crossing, ...back, ...church, market]],
      [platformC, [[92.33, 68.33], ...church, market]],
    ] as const) {
      let last: Point = bus.exit(open);
      for (const [x, z] of line) {
        expect(clearPath(nav, last, { x, z })).toBe(true);
        const n = Math.ceil(Math.hypot(x - last.x, z - last.z) / 0.06);
        for (let i = 0; i <= n; i++) {
          const p = { x: last.x + ((x - last.x) * i) / n, z: last.z + ((z - last.z) * i) / n };
          if (buses.some((b) => b.covers(p, 0.35))) throw Error('Bus blocks ' + JSON.stringify(p));
        }
        last = { x, z };
      }
    }
    expect(buses.every((bus) => bus.wait > 0 && bus.speed === 0)).toBe(true);
  }
});
it('keeps both sides of the buses clear of the atrium wall, bins and tables', () => {
  const fixtures = readStreetFixtures(dir).filter((p) => p.x > 82 && p.x < 230 && p.z > 24 && p.z < 103);
  expect(trips).toHaveLength(8);
  for (const { route, path, here } of trips) {
    const junction = path.nearest({ x: 115, z: 59 }).at;
    for (let d = -35; d < 110; d += 0.25) {
      const bus = new BusTrip(route, path, junction + d * (here!.endsWith('perron A') ? 1 : -1));
      const { x, z, heading: h } = bus.position;
      if (fixtures.some((f) => bus.covers(f, f.radius + 0.04)))
        throw Error(route.destination + ' meets a fixture ' + [x, z]);
      for (const side of [-1.32, 1.32])
        for (let i = -12; i <= 12; i++) {
          const p = {
            x: x + i * 0.5 * Math.sin(h) - side * Math.cos(h),
            z: z + i * 0.5 * Math.cos(h) + side * Math.sin(h),
          };
          if (!open(p)) throw Error(route.destination + ' meets a wall ' + JSON.stringify(p));
        }
    }
  }
});
it('blocks all six benches and the glass while keeping the route beside it open', () => {
  expect(rectorSeats).toHaveLength(6);
  for (const seat of rectorSeats) expect(open(seat)).toBe(false);
  for (let i = 1; i < windbreak.length; i++) {
    const [x, z] = windbreak[i - 1],
      [u, v] = windbreak[i];
    expect(open({ x: (x + u) / 2, z: (z + v) / 2 })).toBe(false);
  }
});
