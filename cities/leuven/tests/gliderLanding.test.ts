import { expect, it } from 'vitest';
import { eastPoint } from '../../../shared/ladeuzeRoof.ts';
import { type Point, clearPath, WalkGrid } from '../../../shared/game.ts';
import { touchdown } from '../../../web/src/game/gliderLanding.ts';
import { playableGrid } from './playableGrid.ts';

const floor = () => 30;
const empty = () => -Infinity;
const square = { x: 396, z: 148 };
const nav = playableGrid();
const preview = (p: Point, height = 10, rate = -10) => touchdown(nav, p, 1, 0, height, 10, rate, floor, empty);

it('only marks an open approach with a route off the landing point', () => {
  const end = preview(square)!;
  expect(end).toEqual({ x: square.x + 11, z: square.z });
  expect(clearPath(nav, square, end)).toBe(true);
  expect(preview(square, 18)).toBeUndefined();
  expect(preview(square, 6, 2)).toBeUndefined();
  expect(preview({ x: -158, z: 12 })).toBeUndefined();
  expect(preview(eastPoint(24, 24))).toBeUndefined();
  expect(touchdown(nav, square, 1, 0, 3, 10, -10, floor, () => 42)).toBeUndefined();
});

it('stops short of a thin obstacle during the flare and rejects a disconnected prediction', () => {
  const start = { x: 0, z: 0 };
  const cells = new WalkGrid({ x0: -8, z0: -8, width: 16, height: 16, step: 1 }, new Uint8Array(32).fill(255), [
    { x: 2.5, z: 0, radius: 0.06, parts: [{ radius: 0.06, bottom: 0, top: 2 }] },
  ]);
  expect(touchdown(cells, start, 1, 0, 3.8, 11, -9, floor, empty)?.x).toBeLessThan(2.5);
  expect(touchdown(cells, start, 1, 0, 8, 11, -9, floor, empty)).toBeUndefined();
});
