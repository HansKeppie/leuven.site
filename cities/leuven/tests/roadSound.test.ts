import { it, expect } from 'vitest';
import { roadTone, cycleTone, freewheel } from '../../../web/src/game/roadSound.ts';

it.each(['car', 'van', 'bus'] as const)('follows a passing %s into a stop and back into traffic', (kind) => {
  const idle = roadTone(kind, 0, 4, false);
  const slow = roadTone(kind, 3, 4, false);
  const pass = roadTone(kind, 9, 4, false);
  expect(idle.tyre).toBe(0);
  expect(idle.motor).toBeGreaterThan(0);
  expect(idle.motor).toBeLessThan(pass.motor);
  expect(pass.motor).toBeLessThan(pass.tyre * 0.2);
  expect(slow.tyre).toBeGreaterThan(idle.tyre);
  expect(pass.tyre).toBeGreaterThan(slow.tyre);
  expect(pass.pavement).toBeGreaterThan(slow.pavement);
  expect(pass.revs).toBeGreaterThan(idle.revs);
  const far = roadTone(kind, 9, 37, false);
  expect(far.tyre).toBeLessThan(0.2 * pass.tyre);
  expect(far.cutoff).toBeLessThan(pass.cutoff);
  expect(roadTone(kind, 9, 43, false).motor).toBe(0);
  expect(roadTone(kind, 9, 43, false).tyre).toBe(0);
  const wall = roadTone(kind, 9, 4, true);
  expect(wall.motor).toBeLessThan(pass.motor * 0.3);
  expect(wall.cutoff).toBeLessThan(500);
});

it('matches freewheel rate to wheel speed and cuts the tick on pedal strokes and stops', () => {
  const moving = cycleTone(4, 3, false, true);
  expect(moving.tick).toBeGreaterThan(0);
  expect(moving.rate).toBeCloseTo(2 * cycleTone(2, 3, false, true).rate);
  expect(cycleTone(4, 3, false, false).tick).toBe(0);
  expect(cycleTone(4, 3, false, false).tyre).toBe(moving.tyre);
  expect(cycleTone(0, 3, false, true).tick + cycleTone(0, 3, false, true).tyre).toBe(0);
  expect(cycleTone(4, 18, false, true).tick + cycleTone(4, 18, false, true).tyre).toBe(0);
  expect(cycleTone(4, 3, true, true).tick).toBeLessThan(moving.tick * 0.2);
  const ctx = {
    createBuffer(_channels: number, length: number) {
      const a = new Float32Array(length);
      return { getChannelData: () => a };
    },
  } as unknown as AudioContext;
  const samples = freewheel(ctx).getChannelData(0);
  for (let i = 0; i < 18; i++) {
    const start = Math.round((samples.length * i) / 18);
    expect(Math.max(...samples.slice(start, start + 40).map(Math.abs))).toBeGreaterThan(0.035);
    expect(samples[start + 230]).toBe(0);
  }
});
