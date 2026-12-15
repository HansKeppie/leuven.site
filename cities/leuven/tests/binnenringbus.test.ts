import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { load } from '../adapters/transit/_timetableData.ts';
import { arrivingBuses, boardingIndex } from '../../../web/src/game/busPlanner.ts';
import { BusTrip, boardingPoint, streetRoute } from '../../../web/src/game/busTrip.ts';
import { Path, type BusRoute } from '../../../web/src/game/routes.ts';
import { walkingRoute } from '../../../web/src/game/walkingRoute.ts';
import { playableGrid } from './playableGrid.ts';

const source: BusRoute[] = JSON.parse(readFileSync('cities/leuven/static/game/buses.json', 'utf8'));
const route = streetRoute(source.find((r) => r.line === '11' && r.destination === 'Binnenringbus')!);

it('matches a complete line 11 departure in the local timetable, in published order', () => {
  const { stops } = JSON.parse(
    gunzipSync(readFileSync('cities/leuven/adapters/transit/stops.json.gz')).toString(),
  ).delijn;
  const calls = route.stops.map(([, name]) => name);
  const same = load('delijn').trips.some(
    ([, , , line, sign, times]) =>
      line === route.line &&
      sign === route.destination &&
      times.length === calls.length &&
      times.every(([id], i) => stops[id]?.[0].replace(/^Leuven /, '') === calls[i]),
  );
  expect(same).toBe(true);
  expect(calls).toHaveLength(13);
  expect(calls[0]).toBe('Station perron 13');
  expect(calls.at(-1)).toBe('Station perron 1');
  for (const name of ['Provinciehuis', 'Gasthuisberg Kliniek perron 1', 'Station perron 1']) {
    const option = arrivingBuses([route], name).find((o) => o.exact);
    expect(option?.arrival).toBe(calls.indexOf(name));
    expect(boardingIndex(route, option!.arrival)).toBe(0);
  }
});

it('connects each kerb on foot to the following one, including the return across the station', () => {
  const nav = playableGrid();
  const trip = new BusTrip(route, new Path(route.points), 0);
  const exits = route.stops.map(([, name], index) => {
    trip.arrive(index);
    const out = trip.exit((q) => nav.positionOpen(q));
    expect(
      boardingPoint({ route, index }, (q) => nav.positionOpen(q)),
      name,
    ).toMatchObject({ name, x: out.x, z: out.z });
    return out;
  });
  for (const [i, p] of exits.entries()) {
    const goal = exits[(i + 1) % exits.length];
    const search = walkingRoute(nav, p, goal);
    let next = search.next();
    while (!next.done) next = search.next();
    expect(next.value?.at(-1), route.stops[i][1]).toEqual(goal);
  }
}, 45000);
