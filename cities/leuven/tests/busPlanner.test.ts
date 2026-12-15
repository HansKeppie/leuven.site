import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { arrivingBuses, boardingIndex, clippedEnd } from '../../../web/src/game/busPlanner.ts';
import { playableGrid } from './playableGrid.ts';
import { Path } from '../../../web/src/game/routes.ts';
import { BusTrip, boardingPoint, streetRoute } from '../../../web/src/game/busTrip.ts';
import type { BusRoute } from '../../../web/src/game/routes.ts';

const source: BusRoute[] = JSON.parse(readFileSync('cities/leuven/static/game/buses.json', 'utf8'));
const routes = source.map(streetRoute);

it('finds both directions of line 2 and never suggests boarding after the church', () => {
  for (const query of ['Sint-Michielskerk', 'Sint Michiel', 'míchiël sint', 'sintmichielskerk']) {
    const matches = arrivingBuses(routes, query);
    expect(
      matches.map(({ route, name, arrival }) => [
        route.line,
        route.destination,
        name,
        route.stops[boardingIndex(route, arrival)][1],
      ]),
    ).toEqual([
      ['2', 'Heverlee Campus Arenberg III', 'Sint-Michielskerk', 'Station perron 6'],
      ['2', 'Leuven Engels Plein', 'Sint-Michielskerk', 'H.Hartkliniek'],
    ]);
  }
});
it('finds every reachable call on all nine routes, including the final platform on the ring bus', () => {
  expect(routes).toHaveLength(9);
  for (const route of routes) {
    for (const [index, [, name]] of route.stops.entries()) {
      const found = arrivingBuses(routes, name).find((r) => r.route === route && r.arrival === index);
      if (!index) {
        expect(found).toBeUndefined();
        continue;
      }
      expect(found?.name).toBe(name);
      const start = boardingIndex(route, index);
      expect(start).toBeGreaterThanOrEqual(0);
      expect(start).toBeLessThan(index);
    }
  }
  expect(arrivingBuses(routes, 'station perron 15').map(({ route }) => route.line)).toEqual(['10']);
  expect(arrivingBuses(routes, 'station perron 12')).toEqual([]);
  expect(arrivingBuses(routes, 'Pellenberg Kliniek')).toEqual([]);
  expect(arrivingBuses(routes, '---')).toEqual([]);
});

it('marks a clear spot at the right doors of station platforms 4 and 9 without moving the bus', () => {
  const grid = playableGrid();
  for (const name of ['Station perron 4', 'Station perron 9']) {
    const route = routes.find((r) => r.stops.some(([, n]) => n === name))!;
    const index = route.stops.findIndex(([, n]) => n === name);
    const trip = new BusTrip(route, new Path(route.points), 0);
    trip.arrive(index);
    const { x, z, heading } = trip.position;
    const at = boardingPoint({ route, index }, (p) => grid.positionOpen(p))!;
    expect(at.name).toBe(name);
    expect(grid.positionOpen(at)).toBe(true);
    const side = -(at.x - x) * Math.cos(heading) + (at.z - z) * Math.sin(heading);
    expect(side).toBeGreaterThan(1.9);
    expect(side).toBeLessThan(3.9);
    expect(Math.hypot(at.x - x, at.z - z)).toBeLessThan(8);
    expect(boardingPoint({ route, index }, () => false)).toBeUndefined();
  }
});

it('identifies only the outbound end of clipped shapes and preserves each bus sign', () => {
  expect(routes.filter((r) => clippedEnd(r)).map((r) => [r.line, r.destination, clippedEnd(r)])).toEqual([
    ['3', 'Pellenberg Kliniek', 'Pellenberg Lange Lostraat'],
    ['4a', 'Bierbeek De Borre', 'Haasrode De Wip'],
    ['4a', 'Wijgmaal Wijveld', 'Wilsele L.Woutersstraat'],
  ]);
});
