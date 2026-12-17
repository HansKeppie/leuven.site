import { expect, it } from 'vitest';
import { tableRound, diningSpot } from '../../../web/src/game/tableMemory.ts';
import { tableStudy } from '../../../web/src/game/restaurantWindow.ts';
import { playableGrid } from './playableGrid.ts';

it('plays each missing object once and holds the last result until the player leaves', () => {
  const sequences = new Set<string>();
  for (const first of [.1, .4, .9]) for (const second of [.1, .8]) {
    const values = [first, second];
    const game = tableRound(() => values.shift()!);
    const order = [];
    for (let i = 0; i < 3; i++) {
      expect(game.index).toBe(i);
      expect(game.last).toBe(i === 2);
      expect(game.solved).toBe(false);
      order.push(game.missing);
      game.guess(game.missing);
      expect(game.solved).toBe(true);
      game.advance();
    }
    expect(new Set(order)).toEqual(new Set([0,1,2]));
    sequences.add(order.join());
    expect(game.index).toBe(2);
    expect(game.solved).toBe(true);
  }
  expect(sequences.size).toBe(6);
});

it('allows a retry at the same table and clears misses between tables', () => {
  const game = tableRound(() => .99);
  game.guess(2);
  game.guess(-1);
  game.advance();
  expect(game.index).toBe(0);
  expect(game.missed(2)).toBe(true);
  game.guess(0);
  game.advance();
  expect(game.index).toBe(1);
  expect(game.missed(2)).toBe(false);
  expect(tableStudy.value).toBe(0);
  expect(playableGrid().positionOpen(diningSpot)).toBe(true);
});
