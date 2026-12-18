import { expect, it } from 'vitest';
import { bendLeaf, strips, PageTurn } from '../../../web/src/game/pageTurn.ts';

it('binds every strip at the spine and keeps its length and height above the covers', () => {
  const x = new Float64Array(strips + 1),
    z = x.slice();
  for (let i = 0; i <= 200; i++) {
    bendLeaf(i / 200, x, z);
    expect([x[0], z[0]]).toEqual([0, 0]);
    let error = 0;
    for (let j = 1; j <= strips; j++) {
      error = Math.max(error, Math.abs(Math.hypot(x[j] - x[j - 1], z[j] - z[j - 1]) - 1 / strips));
    }
    expect(error).toBeLessThan(1e-12);
    expect(Math.min(...z)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...x.map(Math.abs))).toBeLessThanOrEqual(1.00001);
    if (i === 100) {
      expect(x[strips]).toBeCloseTo(0, 6);
      expect(z[strips]).toBeGreaterThan(0.8);
      expect(x[strips / 2]).toBeGreaterThan(0.13);
    }
    if (i === 0 || i === 200) expect(x[strips]).toBeCloseTo(i === 0 ? 1 : -1, 6);
  }
});

it.each([30, 60, 120])('settles either way at %i fps including an interrupted frame', (fps) => {
  const book = new PageTurn(2);
  function settle(goal: number) {
    for (let i = 0; i < fps; i++) {
      const before = book.position;
      book.step(i === 2 ? 0.1 : 1 / fps, false);
      expect(book.position).toBeGreaterThanOrEqual(Math.min(goal, before));
      expect(book.position).toBeLessThanOrEqual(Math.max(goal, before));
    }
    expect(book.position).toBe(goal);
    expect(book.turning).toBe(false);
  }
  expect(book.hold(0.1)).toBe(false);
  expect(book.hold(0.9)).toBe(true);
  book.drag(0.51);
  expect(book.position).toBeLessThan(0.5);
  book.release(false, false);
  settle(0);
  book.hold(0.9);
  book.drag(0.49);
  book.release(false, false);
  settle(1);
  book.hold(0.1);
  book.drag(0.98);
  book.release(true, false);
  settle(1);
  book.flip(1, false);
  book.flip(1, false);
  settle(2);
  book.flip(1, false);
  expect(book.hold(0.75)).toBe(false);
  expect(book.hold(0.1)).toBe(true);
  book.drag(0.91);
  book.release(false, false);
  settle(1);
  book.flip(-1, false);
  settle(0);
});

it('switches on release or an arrow press without animating in reduced motion', () => {
  const book = new PageTurn(2);
  book.flip(1, true);
  expect(book.position).toBe(1);
  expect(book.turning).toBe(false);
  book.hold(0.1);
  book.drag(0.8);
  book.release(false, true);
  expect(book.position).toBe(0);
  book.flip(1, false);
  book.step(0.016, true);
  expect(book.position).toBe(1);
  expect(book.turning).toBe(false);
});
