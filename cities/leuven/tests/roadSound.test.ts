import { it, expect } from 'vitest';
import { roadTone } from '../../../web/src/game/roadSound.ts';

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
