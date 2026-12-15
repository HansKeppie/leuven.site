import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { alongAvenue, busApproach, queueRoom } from '../../../web/src/game/busQueue.ts';
import { BusTrip, streetRoute } from '../../../web/src/game/busTrip.ts';
import { Path, type BusRoute, type StreetRoute } from '../../../web/src/game/routes.ts';
import { laneOffset } from '../../../web/src/game/stationTraffic.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const routes: BusRoute[] = JSON.parse(readFileSync(dir + 'buses.json', 'utf8'));
const roads: StreetRoute[] = JSON.parse(gunzipSync(readFileSync(dir + 'streets.json.gz')).toString());
const avenue = roads.filter(([mode, , name]) => mode === 'road' && name === 'Bondgenotenlaan')
  .map(([, , , points]) => new Path(points));
const line = routes.filter((r) => r.line === '1').map(streetRoute);
const grid = playableGrid();

it.each([0.1, 1 / 30])('holds and releases two cars at both J.Stasstraat platforms at dt=%f', (dt) => {
  expect(line.length).toBe(2);
  for (const route of line) {
    const bus = new BusTrip(route, new Path(route.points), 0);
    bus.arrive(route.stops.findIndex(([, name]) => name === 'J.Stasstraat'));
    const path = avenue.find((p) => p.nearest(bus.position).distance < 4)!;
    const queue = busApproach(path, bus);
    const cars = [];
    for (let i = 0; i * 67 < path.length; i++) {
      const slot = queue.place(i, 67);
      if (!slot) continue;
      expect(queue.reserved(slot.at, slot.direction)).toBe(true);
      expect(queue.reserved(slot.at, -slot.direction)).toBe(false);
      cars.push({ ...slot, speed: 7.6, initial: slot.at, hold: slot.at });
    }
    expect(cars.length).toBe(2);
    cars.sort((a, b) => (b.at - a.at) * a.direction);
    let held = 0, clearance = Infinity;
    for (let time = 0; time < 15; time += dt) {
      bus.step(dt, true);
      let q = bus.position;
      for (const car of cars) {
        const p = path.at(car.at, laneOffset, car.direction);
        expect(grid.positionOpen(p)).toBe(true);
        expect(alongAvenue(p, p.heading)).toBe(true);
        const first = car === cars[0];
        const room = queueRoom(p, p.heading, q, q.heading, first);
        car.speed = Math.min(7.6, car.speed + dt * 2.8, Math.sqrt(6 * room));
        car.at += Math.min(room, dt * car.speed) * car.direction;
        const next = path.at(car.at, laneOffset, car.direction);
        clearance = Math.min(clearance, Math.hypot(next.x - q.x, next.z - q.z) - (first ? 6.15 : 2.5) - 2.5);
        q = next;
        if (bus.here) car.hold = car.at;
      }
      if (bus.here && cars.every((car) => car.speed < 0.1)) held += dt;
    }
    expect(held).toBeGreaterThan(1);
    expect(clearance).toBeGreaterThan(1.35);
    for (const car of cars) {
      expect((car.hold - car.initial) * car.direction).toBeGreaterThan(2);
      expect((car.at - car.hold) * car.direction).toBeGreaterThan(8);
    }
  }
});

it('ignores crossing, opposing and adjacent traffic', () => {
  const p = { x: 0, z: 0 }, q = { x: 0, z: 15 };
  expect(queueRoom(p, 0, q, Math.PI / 2, true)).toBe(Infinity);
  expect(queueRoom(p, 0, q, Math.PI, false)).toBe(Infinity);
  expect(queueRoom(p, 0, { ...q, x: 2.86 }, 0, true)).toBe(Infinity);
});
