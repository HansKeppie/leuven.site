import { expect, it } from 'vitest';
import { squareStart, SquareWalk } from '../../../web/src/game/squareClues.ts';
import { walkingRoute } from '../../../web/src/game/walkingRoute.ts';
import { playableGrid } from './playableGrid.ts';

const grid = playableGrid();
it('visits the column, bus office and clock in order with a route on request only', () => {
  const walk = new SquareWalk();
  walk.start();
  let start = { x: squareStart.x, z: squareStart.z };
  expect(grid.positionOpen(start)).toBe(true);
  expect(walk.advance(grid, { x: 1055, z: -169 }, true)).toBeUndefined();
  expect(walk.index).toBe(0);
  for (let i = 0; i < 3; i++) {
    expect(walk.pin).toBeUndefined();
    const goal = walk.clue.pin;
    expect(grid.positionOpen(goal)).toBe(true);
    const route = walkingRoute(grid, start, goal);
    let next = route.next();
    while (!next.done) next = route.next();
    expect(next.value).toBeDefined();
    if (i === 1) {
      expect(walk.route()).toBe(goal);
      expect(walk.hints).toBe(1);
    }
    expect(walk.advance(grid, goal, true, walk.pin)).toBe(i < 2 ? 'found' : 'complete');
    start = goal;
  }
  expect(walk.clue).toBeUndefined();
  expect(walk.hints).toBe(1);
  walk.start();
  expect(walk.index).toBe(0);
  expect(walk.hints).toBe(0);
});

it('stops cleanly on boarding, a replacement route or a quit between clues', () => {
  const walk = new SquareWalk();
  walk.start();
  expect(walk.advance(grid, squareStart, false)).toBe('cancelled');
  walk.start();
  walk.route();
  expect(walk.advance(grid, squareStart, true, { ...squareStart, name: 'Another outing' })).toBe('cancelled');
  expect(walk.pin).toBeUndefined();
  walk.start();
  walk.advance(grid, walk.clue.pin, true);
  walk.route();
  walk.stop();
  expect(walk.pin).toBeUndefined();
  expect(walk.clue).toBeUndefined();
});
