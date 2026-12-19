import { expect, it } from 'vitest';
import { chalkPoint, type Direction } from '../../../web/src/game/chalkRun.ts';
import { crossingLook, crossingStep, followingSpeed } from '../../../web/src/game/chalkCrossing.ts';

function across(dir: Direction, side: number, along = 0) {
  const end = chalkPoint(7 + along, 0, dir);
  const from = chalkPoint(7, side, dir);
  return Math.atan2(end.x - from.x, end.z - from.z);
}

it.each([15, 30, 60, 120])(
  'eases two opposite strides to a stop and releases both after the rear wheel at %i Hz',
  (hz) => {
    const dt = 1 / hz;
    for (const dir of [-1, 1] as const) {
      for (const sign of [-1, 1]) {
        const ride = { dir, speed: 3.5, along: 0 };
        const heading = across(dir, sign);
        let side = 3.12,
          speed = 1.38,
          glance = 0,
          stopped = 0;
        for (let n = 0; n < 6 * hz; n++) {
          const lead = ride.along;
          const p = chalkPoint(7, side * sign, dir);
          const limit = crossingStep(ride, p, heading, 1.38) ?? 1.38;
          const previous = speed;
          speed = Math.min(limit, 1.38 + (speed - 1.38) * Math.exp(-dt * 7));
          side -= speed * dt;
          glance = crossingLook(glance, limit < 1.38, sign * 1.14, dt);
          if (lead <= 8) expect(side).toBeGreaterThan(1.6);
          if (lead > 5 && lead < 7) {
            expect(glance * sign).toBeGreaterThan(0.67);
            if (speed === 0) stopped++;
          }
          if (previous > speed) expect(previous - speed).toBeLessThan(3.4 * dt + 0.001);
          ride.along += dt * ride.speed;
        }
        expect(stopped).toBeGreaterThan(0.3 * hz);
        expect(side).toBeLessThan(-2.5);
        expect(Math.abs(glance)).toBeLessThan(0.001);
      }
    }
  },
);

it('keeps walkers in the lane moving and releases someone waiting if a rider stops', () => {
  const moving = { dir: 1 as const, speed: 3.4, along: 4 };
  for (const side of [0.44, 1.47, -1.47, -0.44]) {
    expect(crossingStep(moving, chalkPoint(7, side, 1), across(1, side), 1.25)).toBe(1.25);
  }
  const p = chalkPoint(7, -1.69, 1);
  expect(crossingStep(moving, p, across(1, -1), 1.25)).toBe(0);
  expect(crossingStep({ ...moving, speed: 0 }, p, across(1, -1), 1.25)).toBe(1.25);
  expect(crossingStep(moving, p, across(1, 1), 1.25)).toBe(1.25);
});

it('recognises the diagonal by the town hall and leaves parallel routes and the far side of the square alone', () => {
  const ride = { dir: 1 as const, speed: 3.5, along: 4 };
  expect(crossingStep(ride, chalkPoint(8, -1.78, 1), 1.86, 1.14)).toBeLessThan(0.75);
  expect(crossingStep(ride, chalkPoint(8, -1.78, 1), 1.396 + Math.PI, 1.14)).toBeUndefined();
  expect(crossingStep(ride, chalkPoint(8, -6.1, 1), 1.86, 1.14)).toBeUndefined();
  expect(crossingStep(ride, chalkPoint(24, -1.78, 1), 1.86, 1.14)).toBeUndefined();
  expect(crossingStep(ride, chalkPoint(8, -1.78, 1), 1.86 + Math.PI, 1.14)).toBe(1.14);
});

it('settles a cyclist behind the queue and releases the bike once both walkers are clear', () => {
  for (const hz of [15, 30, 60, 120]) {
    const heading = across(1, 1);
    const first = chalkPoint(7, 1.72, 1);
    const next = chalkPoint(7, 2.4, 1);
    let at = 8.84;
    for (let i = 0; i < 3 * hz; i++) {
      const bike = chalkPoint(7, at, 1);
      const speed = Math.min(4.5, followingSpeed(bike, heading, first), followingSpeed(bike, heading, next));
      at -= speed / hz;
    }
    expect(at - 2.4).toBeCloseTo(1.62, 2);
    const bike = chalkPoint(7, at, 1);
    expect(followingSpeed(bike, heading, chalkPoint(8, 1.7, 1))).toBe(Infinity);
    expect(followingSpeed(bike, heading, chalkPoint(7, at + 0.9, 1))).toBe(Infinity);
    expect(followingSpeed(bike, heading, chalkPoint(7, -3.3, 1))).toBe(Infinity);
  }
});
