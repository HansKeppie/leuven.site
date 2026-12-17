import { expect, it } from 'vitest';
import { puzzleSpot, windowClues } from '../../../web/src/game/windowPuzzle.ts';
import { dutchNavigation } from '../../../web/src/game/navigationLanguage.ts';
import { frontPoint, lukemieke } from '../../../shared/fittedFronts.ts';
import { clearPath } from '../../../shared/game.ts';
import { playableGrid } from './playableGrid.ts';

it('gives a fresh attempt at each detail without advancing on a miss', () => {
  const puzzle = windowClues();
  for (const [round, answer] of [0, 2, 1].entries()) {
    expect(puzzle.index).toBe(round);
    for (const text of puzzle.clue.slice(0, 3)) {
      expect(dutchNavigation(String(text))).not.toBe(text);
    }
    for (const choice of [0, 1, 2]) {
      expect(puzzle.missed(choice)).toBe(false);
      if (choice === answer) continue;
      puzzle.choose(choice);
      expect(puzzle.missed(choice)).toBe(true);
      puzzle.advance();
      expect(puzzle.index).toBe(round);
      expect(puzzle.solved).toBe(false);
    }
    puzzle.choose(answer);
    expect(puzzle.solved).toBe(true);
    expect(puzzle.complete).toBe(round === 2);
    puzzle.advance();
  }
  expect(puzzle.complete).toBe(true);
  expect(windowClues().index).toBe(0);
});

it('faces the three panes at Lukemieke from a clear approach to the entrance', () => {
  const door = frontPoint(lukemieke, lukemieke.door, 1.65);
  expect(clearPath(playableGrid(), puzzleSpot, door)).toBe(true);
  expect(puzzleSpot.yaw).toBe(lukemieke.yaw);
});
