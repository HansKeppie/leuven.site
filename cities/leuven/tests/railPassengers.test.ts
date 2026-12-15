import { expect, it } from 'vitest';
import { platformPose } from '../../../web/src/game/railPassengers.ts';

it.each([15, 60, 120])('clears the Leuven platform edge and keeps the aisle open at %i fps', (hz) => {
  const door = -7.318;
  const pair = [0, 1];
  const waiting = [2, 3];
  const group = pair.concat(waiting);
  const passed = [false, false];
  let nearest = Infinity,
    foot = Infinity,
    clearance = Infinity,
    gap = Infinity;
  for (let frame = 0; frame <= hz * 5; frame++) {
    const t = frame / hz;
    const people = group.map((i) => platformPose(i, t));
    for (const [i, p] of people.entries()) {
      // The centre aisle camera travels along z=0. The player steps off at
      // the centreline of this door, 4.212 m across the platform.
      nearest = Math.min(nearest, p.z);
      gap = Math.min(gap, Math.hypot(p.x - door, p.z - 4.212));
      for (const q of people.slice(i + 1)) clearance = Math.min(clearance, Math.hypot(p.x - q.x, p.z - q.z));
      if (i < 2 && p.z >= 1.4 && p.z <= 1.9) {
        passed[i] = true;
        expect(Math.abs(p.x - door)).toBeLessThan(0.52);
        if (p.z > 1.63 && p.z < 1.76) expect(p.y).toBeCloseTo(0.826, 3);
      }
      if (i >= 2 || t >= 1.88) {
        foot = Math.min(foot, p.z);
        expect(p.y).toBeCloseTo(0.742);
      }
    }
  }
  expect(passed).toEqual([true, true]);
  expect(nearest).toBeGreaterThan(0.9);
  expect(foot).toBeGreaterThan(2.6);
  expect(gap).toBeGreaterThan(1.25);
  expect(clearance).toBeGreaterThan(0.65);
  for (const i of waiting) expect(platformPose(i, 1).z - platformPose(i, 0).z).toBeGreaterThan(0.6);
});
