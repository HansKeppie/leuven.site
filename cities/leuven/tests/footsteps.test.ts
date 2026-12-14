import { Vector3 } from 'three';
import { expect, it } from 'vitest';
import { PassingSteps } from '../../../web/src/game/footsteps.ts';

function group(n: number, stagger: boolean) {
  const steps = new PassingSteps();
  const rows = [];
  for (let i = 0; i < 600; i++) {
    for (let j = n - 1; j >= 0; j--) {
      const distance = 1.8 + j * 0.22;
      const phase = (i + (stagger ? 7 * j : 0)) % 60;
      steps.consider(new Vector3(distance), distance, 1.3, phase === 0 ? 'left' : phase === 30 ? 'right' : undefined);
    }
    const contact = steps.take(i / 60);
    if (contact) rows.push({ i, ...contact });
  }
  return rows;
}

it('keeps the closest gait when groups land on the same beat, regardless of iteration order', () => {
  const solo = group(1, false);
  expect(solo).toHaveLength(20);
  for (const n of [3, 20]) expect(group(n, false)).toEqual(solo);
  expect(group(20, true)).toEqual(group(2, true));
});
it('leaves room between strikes and ignores the more distant walkers between beats', () => {
  const s = new PassingSteps();
  const p = new Vector3();
  s.consider(p, 2, 1.3);
  s.consider(p, 2.4, 1.3);
  s.consider(p, 3, 1.3, 'left');
  expect(s.take(0)).toBeUndefined();
  s.consider(p, 2, 1.3, 'left');
  expect(s.take(0)?.foot).toBe('left');
  s.consider(p, 1, 1.3, 'right');
  expect(s.take(0.1)).toBeUndefined();
  expect(s.take(0.52)).toBeUndefined();
});
it('softens a slow step, fades smoothly to silence and ignores people at rest', () => {
  function level(d: number, speed = 1.3) {
    const steps = new PassingSteps();
    steps.consider(new Vector3(), d, speed, 'left');
    return steps.take(0)?.level ?? 0;
  }
  expect(level(0)).toBeLessThan(0.5);
  expect(level(2, 0.5)).toBeLessThan(level(2) * 0.35);
  expect(level(5)).toBeLessThan(level(2) * 0.55);
  expect(level(7.9)).toBeLessThan(0.001);
  expect(level(8)).toBe(0);
  expect(level(1, 0)).toBe(0);
});
