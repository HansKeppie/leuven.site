import { expect, it } from 'vitest';
import { fruitStand, marketList } from '../../../web/src/game/marketBag.ts';
import { playableGrid } from './playableGrid.ts';

it('makes three unique requests at the shop, with a different set even after an identical shuffle', () => {
  expect(playableGrid().positionOpen(fruitStand)).toBe(true);
  for (const n of [0, 0.15, 0.37, 0.53, 0.99]) {
    const first = marketList([], () => n);
    const second = marketList(first.wanted, () => n);
    expect(new Set(first.wanted).size).toBe(3);
    expect(first.wanted.every((i) => i >= 0 && i < 6)).toBe(true);
    expect(second.wanted.some((i) => !first.wanted.includes(i))).toBe(true);
    expect(second.picked.size).toBe(0);
  }
});

it('allows extras, removal and undo in both directions, then keeps a finished bag', () => {
  const bag = marketList([], () => 0.99);
  bag.undo();
  bag.pick(-1);
  bag.pick(6);
  expect(bag.canUndo).toBe(false);
  bag.pick(5);
  expect(bag.extra).toBe(true);
  bag.pick(5);
  expect(bag.extra).toBe(false);
  bag.undo();
  expect(bag.extra).toBe(true);
  for (const i of bag.wanted) bag.pick(i);
  expect(bag.done).toBe(false);
  bag.undo();
  expect(bag.picked.size).toBe(3);
  bag.pick(5);
  bag.pick(bag.wanted[2]);
  expect(bag.done).toBe(true);
  expect(bag.canUndo).toBe(false);
  bag.undo();
  bag.pick(1);
  expect(bag.picked).toEqual(new Set(bag.wanted));
});
