import { expect, it } from 'vitest';
import { chooseWalker, gazeFor, raincoatFor, type Walker } from '../../../web/src/game/crowd.ts';
import { runnerWear } from '../../../web/src/game/runnerWear.ts';

it('keeps the first three neighbours distinct through a thousand busy arrivals', () => {
  let near: Walker[] = [];
  let duplicates = 0,
    closestPhase = 1;
  for (let serial = 1; serial <= 1000; serial++) {
    const next = chooseWalker(serial, near);
    const coat = (p: Walker) => runnerWear[p.seed % runnerWear.length].sleeve;
    const wet = (p: Walker) => runnerWear[raincoatFor(p.seed) ?? p.seed % runnerWear.length].sleeve;
    for (const other of near.slice(0, 3)) {
      const d = Math.abs(next.phase - other.phase);
      closestPhase = Math.min(closestPhase, d, 1 - d);
      if (
        next.seed % 4 === other.seed % 4 ||
        coat(next) === coat(other) ||
        wet(next) === wet(other) ||
        gazeFor(next.seed) === gazeFor(other.seed)
      )
        duplicates++;
    }
    // A mix of new arrivals in one frame and neighbours already walking.
    near = [next, ...near.slice(0, 5)].map((p, i) => ({ ...p, phase: (p.phase + (serial % 3 ? 0 : 0.1 * i)) % 1 }));
  }
  expect(duplicates).toBe(0);
  expect(closestPhase).toBeGreaterThanOrEqual(0.12);
});

it('accounts for steps across the loop boundary and preserves a lone arrival', () => {
  const first = chooseWalker(1, []);
  expect(first).toEqual({ seed: 1, phase: 0.217 });
  const next = chooseWalker(23, [{ seed: 1, phase: 0.02 }]);
  expect(next.phase).toBeGreaterThanOrEqual(0.14);
  expect(next.phase).toBeLessThanOrEqual(0.9);
});

it('avoids a matching face and coat on converging routes even when the previous walker was far away', () => {
  const close = [0, 5, 10].map((seed) => ({ seed, phase: seed * 0.04 }));
  const first = chooseWalker(3, close);
  const later = chooseWalker(3, [...close, first]);
  expect([later.seed % 4, later.seed % runnerWear.length]).not.toEqual([
    first.seed % 4,
    first.seed % runnerWear.length,
  ]);
});
