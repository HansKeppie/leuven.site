import { expect, it, vi } from 'vitest';
import { embers, hearthMix, peelBuffer } from '../../../web/src/game/hearthSound.ts';
import { pizzeria } from '../../../shared/baracca.ts';

it('muffles the logs through the ribs and the doorway without a jump at the first booth', () => {
  const mix = (x: number, d: number) => hearthMix({ ...pizzeria.local(pizzeria.at(x, d)), height: 34 });
  expect(hearthMix()).toBe(0);
  expect(mix(-4.3, 2)).toBe(0);
  expect(mix(-4.3, 0)).toBeCloseTo(0.5);
  expect(mix(-4.3, -2.94)).toBe(1);
  expect(mix(0.5, -8)).toBe(1);
  expect(mix(2.64, -2.1)).toBe(1);
  expect(mix(2.64, -8)).toBeCloseTo(0.46);
  let previous = 1;
  for (let i = 200; i < 900; i++) {
    const current = mix(2.64, -i / 100);
    expect(current).toBeLessThanOrEqual(previous);
    expect(previous - current).toBeLessThan(0.02);
    previous = current;
  }
});

it('has a quiet loop seam, irregular pops, and a single short movement of the peel', () => {
  const ctx = {
    createBuffer: (channels: number, length: number, sampleRate: number) => {
      expect(channels).toBe(1);
      const data = new Float32Array(length);
      return { duration: length / sampleRate, getChannelData: () => data };
    },
  } as unknown as BaseAudioContext;
  let seed = 84;
  const rand = vi
    .spyOn(Math, 'random')
    .mockImplementation(() => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
  try {
    const fire = embers(ctx),
      peel = peelBuffer(ctx);
    expect(fire.duration).toBe(8);
    expect(peel.duration).toBeCloseTo(0.47, 3);
    for (const source of [fire, peel]) {
      const data = source.getChannelData(0);
      const power = data.reduce((sum, v) => sum + v * v, 0) / data.length;
      const peak = data.reduce((best, v) => Math.max(best, Math.abs(v)), 0);
      expect(Math.abs(data[0] - data[data.length - 1])).toBeLessThan(0.025);
      expect(Math.sqrt(power)).toBeGreaterThan(0.023);
      expect(Math.sqrt(power)).toBeLessThan(0.085);
      expect(peak).toBeGreaterThan(0.17);
      expect(peak).toBeLessThan(1);
    }
  } finally {
    rand.mockRestore();
  }
});
