import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { clearPath } from '../../../shared/game.ts';
import { BusTrip, streetRoute } from '../../../web/src/game/busTrip.ts';
import { Path, type BusRoute } from '../../../web/src/game/routes.ts';
import { crossingAtHall, platformWait, returnToSquare, stationPassengers as path } from '../../../web/src/game/stationPassengers.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();
const routes: BusRoute[] = JSON.parse(readFileSync('cities/leuven/static/game/buses.json', 'utf8'));
const service = routes.map(streetRoute);
const end = path.at(path.length);
const wait = path.at(platformWait);

it('walks out of the hall, around the canopy and back onto the ordinary plaza route', () => {
  const door = path.at(0), exit = returnToSquare.at(returnToSquare.length, 0.39, -1);
  expect(Math.hypot(door.x - 1064.16, door.z + 171.23)).toBeLessThan(0.01);
  expect(Math.hypot(exit.x - end.x, exit.z - end.z)).toBeLessThan(0.001);
  for (let s = 0; s < path.length; s += 0.025) {
    if (!nav.positionOpen(path.at(s))) throw new Error('Station route obstructed at ' + s);
  }
  const route = service.find((r) => r.line === '11')!;
  const bus = new BusTrip(route, new Path(route.points), 0);
  bus.arrive(route.stops.length - 1);
  expect(bus.here).toBe('Station perron 1');
  const landing = bus.exit((p) => nav.positionOpen(p))!;
  expect(Math.hypot(landing.x - wait.x, landing.z - wait.z)).toBeLessThan(3.2);
  expect(clearPath(nav, wait, landing, 0.02)).toBe(true);
  for (let s = platformWait - 5; s <= platformWait + 5; s += 0.05)
    expect(bus.covers(path.at(s), 0.6)).toBe(false);
});

it('can clear the hall crossing between the two southbound scheduled services', () => {
  const crossing = path.at(16);
  const lines = service.map((route) => {
    const road = new Path(route.points);
    return { route, road, ...road.nearest(crossing) };
  }).filter((r) => r.distance < 5);
  expect(lines.map((r) => r.route.line).sort()).toEqual(['11', '4a']);
  for (const { route, road, at } of lines) {
    for (let offset = -80; offset < 20; offset += 2) {
      const bus = new BusTrip(route, road, at + offset);
      let walked = 13.5;
      for (let frame = 0; frame < 150 && walked < 20; frame++) {
        bus.step(0.1, false);
        if (walked > 13.5 || !crossingAtHall([bus])) walked += 0.138;
        if (bus.covers(path.at(walked), 0.45)) throw new Error(route.line + ' at offset ' + offset);
      }
      expect(walked).toBeGreaterThanOrEqual(20);
    }
  }
});
