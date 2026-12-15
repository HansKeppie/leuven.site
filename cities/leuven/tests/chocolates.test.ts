import { expect, it } from 'vitest';
import { chocolateBox } from '../../../web/src/game/chocolates.ts';

it('allows repeats, swaps any piece, and only packs three', () => {
  const box = chocolateBox();
  box.pick(2);
  box.pick(3);
  box.pack();
  expect(box.packed).toBe(false);
  box.pick(2);
  box.pick(1);
  expect(box.pieces).toEqual([2, 3, 2]);
  box.remove(1);
  expect(box.full).toBe(false);
  box.pick(0);
  box.pack();
  expect(box.packed).toBe(true);
  box.remove(0);
  box.pick(1);
  expect(box.pieces).toEqual([2, 2, 0]);
  box.clear();
  expect(box.pieces).toEqual([]);
  expect(box.packed).toBe(false);
});

it('ignores invalid choices without changing a different selection', () => {
  const first = chocolateBox(), second = chocolateBox();
  first.pick(1);
  first.pick(4);
  first.pick(-1);
  first.remove(-1);
  first.remove(4);
  expect(first.pieces).toEqual([1]);
  expect(second.pieces).toEqual([]);
});
