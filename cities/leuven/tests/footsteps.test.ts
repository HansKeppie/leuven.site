import { Vector3 } from 'three';
import { expect, it } from 'vitest';
import { FootstepBank, PassingSteps } from '../../../web/src/game/footsteps.ts';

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

it('keeps individual sole sounds short, with different tails for stone, asphalt, paths and grass', () => {
  const ctx = {
    createBuffer(_channels: number, count: number, rate: number) {
      const samples = new Float32Array(count);
      return { duration: count / rate, getChannelData: () => samples };
    },
  } as unknown as AudioContext;
  const bank = new FootstepBank();
  for (const [material, min, max] of [
    ['square', 0.119, 0.135],
    ['street', 0.144, 0.162],
    ['path', 0.167, 0.186],
    ['grass', 0.202, 0.224],
  ] as const) {
    const variants = new Set<AudioBuffer>();
    for (const foot of ['left', 'right'] as const) {
      const sound = bank.contact(ctx, 'walker', material, foot);
      variants.add(sound);
      expect(sound.duration).toBeGreaterThan(min);
      expect(sound.duration).toBeLessThan(max);
      const samples = sound.getChannelData(0);
      const rms = (row: Float32Array) => Math.sqrt(row.reduce((total, x) => total + x * x, 0) / row.length);
      expect(rms(samples)).toBeGreaterThan(0.005);
      expect(rms(samples)).toBeLessThan(0.05);
      if (material !== 'grass') expect(rms(samples.slice(2400))).toBeLessThan(0.017);
      expect(Math.max(...samples.map(Math.abs))).toBeLessThan(0.6);
    }
    for (let i = 0; i < 20; i++) variants.add(bank.contact(ctx, 'walker', material, i % 2 ? 'left' : 'right'));
    expect(variants.size).toBeLessThanOrEqual(3);
  }
});
