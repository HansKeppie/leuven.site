import { expect, it } from 'vitest';
import { jumpFrom, landingWeight, jumpShadow } from '../web/src/game/jump.ts';

it('keeps the usual arc and lets the surface determine when the knees take the load', () => {
  const jump = jumpFrom(1000, 25);
  expect(jump.sample(1000, 25)).toEqual({ lift: 0, phase: 0 });
  expect(jump.sample(1375, 25).lift).toBeCloseTo(0.85);
  expect(jump.sample(1750, 25)).toEqual({ lift: 0, phase: 1 });
  expect(jump.airborne).toBe(false);
  expect(landingWeight(jump.sample(1850, 25).phase)).toBeGreaterThan(0.99);
  expect(jump.sample(1900, 24).lift).toBe(0);
  expect(jump.sample(2120, 25).phase).toBeUndefined();
  expect(jumpShadow(0.5)).toBeCloseTo(0.23);
  expect(jumpShadow(1)).toBe(1);
});

it.each([0.15, -0.15, 0.42, -0.42])('carries the takeoff velocity across a %s metre change in ground level', (step) => {
  const jump = jumpFrom(0, 20);
  expect(jump.sample(375, 20 + step).lift + step).toBeCloseTo(0.85);
  let impact = 0;
  for (let ms = 400; ms < 1100; ms += 5) {
    const { lift, phase } = jump.sample(ms, 20 + step);
    if (lift === 0 && !impact) impact = ms;
    if (impact) expect(lift).toBe(0);
    else expect(phase).toBeLessThan(1);
  }
  expect(impact).toBeGreaterThan(600);
  expect(impact).toBeLessThan(900);
  expect(impact < 750).toBe(step > 0);
});
