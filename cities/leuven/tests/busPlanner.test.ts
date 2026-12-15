import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { arrivingBuses, boardingIndex } from '../../../web/src/game/busPlanner.ts';
import { streetRoute } from '../../../web/src/game/busTrip.ts';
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
