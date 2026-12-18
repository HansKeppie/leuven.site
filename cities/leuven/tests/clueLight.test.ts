import { expect, it } from 'vitest';
import { clueLight } from '../../../web/src/game/clueLight.ts';

it('reuses unchanged pictures at a minute boundary but responds to the sun and lamps', () => {
  const change = clueLight();
  expect(change('day', 0, 0, 0.12, 0, 0.8)).toBe(true);
  for (let i = 0; i < 5; i++) expect(change('day', 0, 0, 0.12, 0, 0.8)).toBe(false);
  expect(change('live', 0, 0, 0.12, 0, 0.1)).toBe(true);
  expect(change('live', 0, 0, 0.12, 0, 0.096)).toBe(false);
  expect(change('live', 0, 0, 0.12, 0, 0.092)).toBe(false);
  expect(change('live', 0, 0, 0.12, 0, 0.088)).toBe(true);
  expect(change('live', 0, 0, 0.12, 0.02, 0.088)).toBe(false);
  expect(change('live', 0, 0, 0.12, 0.04, 0.088)).toBe(true);
});

it.each([30, 60, 120])('refreshes just once per downpour or clearing at %i fps', (fps) => {
  const change = clueLight();
  let actual = 0;
  change('day', 0, 0, 0.12, 0, 0.8);
  for (const target of [1, 0, 1, 0]) {
    const copies = [];
    for (let i = 0; i < fps * 3; i++) {
      actual += (target - actual) * (1 - Math.exp(-2.4 / fps));
      if (change('day', actual, target, target ? 0.86 : 0.12, 0, 0.8)) copies.push(actual);
    }
    expect(copies).toHaveLength(1);
    expect(Math.abs(copies[0] - target)).toBeLessThan(0.08);
  }
});
it('does not delay a switch to night or chase small fluctuations in showers', () => {
  const change = clueLight();
  change('day', 0, 0, 0.12, 0, 0.8);
  expect(change('day', 0.2, 1, 0.86, 0, 0.8)).toBe(false);
  expect(change('night', 0.23, 1, 0.86, 1, -0.5)).toBe(true);
  expect(change('night', 0.94, 1, 0.86, 1, -0.5)).toBe(true);
  expect(change('night', 1, 1, 0.86, 1, -0.5)).toBe(false);
  expect(change('night', 0.81, 0.8, 0.86, 1, -0.5)).toBe(false);
});
