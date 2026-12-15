import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { admitQueue, boardingPose } from '../../../web/src/game/busBoarding.ts';
import { BusTrip, streetRoute } from '../../../web/src/game/busTrip.ts';
import { Path, type BusRoute } from '../../../web/src/game/routes.ts';
import { playableGrid } from './playableGrid.ts';

it('keeps walkers outside until both panels clear the sill and there is enough dwell time', () => {
  expect(admitQueue(0, 7)).toBe(false);
  expect(admitQueue(0.52, 6.45)).toBe(false);
  expect(admitQueue(0.605, 2)).toBe(false);
  expect(admitQueue(0.605, 6.22)).toBe(true);
});

it('queues on open ground at platform 4 and uses the two vacant aisle seats behind the camera', () => {
  const routes: BusRoute[] = JSON.parse(readFileSync('cities/leuven/static/game/buses.json', 'utf8'));
  const route = streetRoute(routes.find((r) => r.line === '1' && r.destination === 'Heverlee Toverberg')!);
  const trip = new BusTrip(route, new Path(route.points), 0);
  trip.arrive(route.stops.findIndex(([, s]) => s === 'Station perron 4'));
  const nav = playableGrid();
  const { x, z, heading: h } = trip.position;
  const cross = [0, 0];
  let separation = Infinity,
    reader = Infinity;
  for (let tick = 0; tick <= 520; tick++) {
    const pair = [0, 1].map((i) => boardingPose(i, tick / 100));
    const [a, b] = pair;
    separation = Math.min(separation, Math.hypot(a.x - b.x, a.z - b.z));
    for (const [i, p] of pair.entries()) {
      if (p.x > 1.3)
        expect(
          nav.positionOpen({
            x: x - p.x * Math.cos(h) - p.z * Math.sin(h),
            z: z + p.x * Math.sin(h) - p.z * Math.cos(h),
          }),
        ).toBe(true);
      if (Math.abs(p.x - 1.236) < 0.26) {
        cross[i]++;
        expect(Math.abs(p.z - 0.47)).toBeLessThan(0.08);
      }
      // Validator at the rear edge of the doorway in stadsbus.py.
      reader = Math.min(reader, Math.hypot(p.x - 0.498, p.z - 1.287));
      expect(p.z).toBeGreaterThan(0);
    }
  }
  expect(separation).toBeGreaterThan(0.62);
  expect(reader).toBeGreaterThan(0.36);
  expect(cross.every((n) => n > 20)).toBe(true);
  for (const i of [0, 1]) {
    const p = boardingPose(i, 5.2);
    expect(p.sit).toBe(1);
    expect(p.x).toBeCloseTo(i ? 0.518 : -0.518);
    expect(p.z).toBeCloseTo(1.979);
    expect(Math.abs(p.yaw)).toBeCloseTo(Math.PI);
  }
});
