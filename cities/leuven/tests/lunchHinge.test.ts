import { expect, it } from 'vitest';
import { lunchHinge, lunchSwing } from '../../../web/src/game/lunchRoom.ts';
import { lunchRoom } from '../../../shared/lukemieke.ts';
import type { Pose, Roster } from '../../../shared/presence.ts';

const point = lunchRoom.point;
const open = -Math.PI / 2;
const rates = [30, 60, 120];
const speeds = [2.45, 6.8];

it.each(rates)('keeps the handle clear on both shoulders even after a stalled frame at %i fps', (fps) => {
  for (const pace of speeds)
    for (const side of [-1, 1])
      for (const u of [-0.27, 0.27]) {
        const advance = lunchHinge();
        let hitch = false;
        for (let d = 4.2; d > -4.2; ) {
          const dt: number = d < 2.1 && !hitch ? 0.1 : 1 / fps;
          hitch ||= dt === 0.1;
          d -= pace * dt;
          const a = advance(point(u, d * side), dt);
          expect(a).toBeGreaterThanOrEqual(open - 1e-8);
          expect(a).toBeLessThanOrEqual(1e-8);
          // The centre of the pull is 1.034 m from the hinge and stands
          // 94 mm proud of the glass. Include its 19 mm tube radius.
          const x = 0.597 - 1.034 * Math.cos(a) + 0.094 * Math.sin(a);
          const z = 0.15 + 1.034 * Math.sin(a) + 0.094 * Math.cos(a);
          expect(Math.hypot(u - x, d * side - z) - 0.019).toBeGreaterThan(0.21);
          if (Math.abs(d) < 1.29) expect(a).toBeCloseTo(open, 6);
        }
        expect(hitch).toBe(true);
      }
});

it.each(rates)('carries angular velocity through a reversal and damps it to rest at %i fps', (fps) => {
  const advance = lunchHinge();
  const dt = 1 / fps;
  let a = 0;
  let d = 4.2;
  for (; d >= 2.3; d -= dt * 2.45) a = advance(point(0, d), dt);
  d += dt * 2.45;
  const coast = advance(point(0, d + dt * 2.45), dt);
  expect(coast).toBeLessThan(a);
  for (let n = 2; n < fps * 1.35; n++) a = advance(point(0, d + dt * 2.45 * n), dt);
  expect(a).toBeCloseTo(0, 5);
});

it.each(rates)('holds for the second guest crossing in the opposite direction at %i fps', (fps) => {
  const advance = lunchHinge(),
    dt = 1 / fps;
  const visitors: Roster = new Map();
  const other: Pose = { ...point(-0.18, -4.2), y: 39.1, mode: 'walk', speed: 2.45, jacket: 0 };
  visitors.set(4, other);
  for (let n = 0; n < fps * 4; n++) {
    const d = 3.22 - 2.45 * n * dt;
    const second = -4.2 + 2.45 * n * dt;
    if (n % (fps / 10) === 0) Object.assign(other, point(-0.18, second));
    const a = advance(point(0.18, d), dt, visitors);
    if (Math.abs(d) < 1.15 || Math.abs(second) < 1.15) expect(a).toBeCloseTo(open, 3);
  }
  expect(advance(lunchRoom.approach, dt, visitors)).toBeCloseTo(0, 4);
  Object.assign(other, point(0, 0), { mode: 'cycle' });
  expect(advance(lunchRoom.approach, dt, visitors)).toBeCloseTo(0, 4);
  other.mode = 'walk';
  expect(advance(lunchRoom.approach, dt, visitors)).toBe(open);
});

it('matches a saved position immediately and drops residual motion when reduced motion is enabled', () => {
  const move = lunchHinge();
  expect(move(point(0, -0.8), 1 / 60)).toBe(open);
  for (const d of [1.71, 2.4, 2.66, 1.35, 3.8]) {
    const p = point(0, d);
    move(p, 1 / 60);
    expect(move(p, 0)).toBe(lunchSwing(p));
    expect(move(p, 1 / 60)).toBe(lunchSwing(p));
  }
});

it('slows near the end stops at each frame rate instead of snapping to a clearance limit', () => {
  for (const fps of rates) {
    let a = 0,
      velocity = 0,
      peak = 0;
    const advance = lunchHinge();
    for (let d = 4.2; d > -4.2; d -= 6.8 / fps) {
      const b = advance(point(0, d), 1 / fps);
      const v = (b - a) * fps;
      peak = Math.max(peak, Math.abs((v - velocity) * fps));
      velocity = v;
      a = b;
    }
    expect(peak).toBeLessThan(110);
  }
});

it.each(rates)('eases through the end of a steady walk and a 100 ms delay at %i fps', (fps) => {
  function peak(turn: boolean, delay: boolean) {
    const advance = lunchHinge();
    let angle = 0, speed = 0, elapsed = 0, last = 1 / fps, maximum = 0;
    for (let frame = 0; elapsed < (turn ? 2 : 3.45); frame++) {
      const dt = delay && frame === Math.round(0.86 * fps) ? 0.1 : 1 / fps;
      elapsed += dt;
      const d = turn ? 2.28 + Math.abs(1 - elapsed) * 2.45 : 4.2 - elapsed * 2.45;
      const next = advance(point(0, d), dt);
      const velocity = (next - angle) / dt;
      // Successive interval velocities are centred half a step either
      // side of the sample, including the two edges of the stalled frame.
      maximum = Math.max(maximum, (2 * Math.abs(velocity - speed)) / (last + dt));
      last = dt;
      angle = next;
      speed = velocity;
    }
    return maximum;
  }
  expect(peak(false, false)).toBeLessThan(27);
  expect(peak(false, true)).toBeLessThan(27);
  expect(peak(true, false)).toBeLessThan(82);
});

it('keeps the glass still when jumping to the pavement from outside the shop', () => {
  const update = lunchHinge();
  update(point(0, 26), 1 / 60);
  expect(update(lunchRoom.approach, 1 / 60)).toBeCloseTo(0, 8);
  expect(update(point(0, 4.087), 1 / 60)).toBeLessThan(0);
});
