import { expect, it } from 'vitest';
import { bloomRange } from '../../../web/src/engine/bloom.ts';

it('introduces the next radius continuously when resolution changes', () => {
  for (let n = 1; n <= 5; n++) {
    const edge = 16 * 2 ** n;
    const before = bloomRange(2 * edge, edge, n);
    const after = bloomRange(edge + 0.001, 2 * edge, n + 1);
    expect(before.last).toBe(1);
    expect(after.last).toBeCloseTo(0, 4);
    expect(before.gain).toBeCloseTo(after.gain, 3);
    expect(before.radius).toBe(after.radius);
  }
});

it('keeps constant light at the same brightness in portrait and landscape', () => {
  for (const [size, levels] of [
    [1, 1],
    [32, 1],
    [320, 5],
    [512, 5],
    [582, 6],
    [1024, 6],
    [1536, 6],
  ]) {
    const values = bloomRange(size, size * 2, levels);
    expect(bloomRange(size * 2, size, levels)).toEqual(values);
    expect(values.gain * (levels - 1 + values.last)).toBeCloseTo(5.4);
    expect(values.radius).toBe(Math.max(1, size / 1024));
  }
});
