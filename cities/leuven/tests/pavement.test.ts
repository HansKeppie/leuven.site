import { expect, it } from 'vitest';
import { WalkGrid } from '../../../shared/game.ts';
import { clearPavement, pavementTrail } from '../../../web/src/game/pavement.ts';

const grid = new WalkGrid({ x0: 0, z0: 0, step: 1, width: 20, height: 8 }, new Uint8Array(20).fill(255));
const here = (x: number) => ({ x, z: 3, yaw: -1.5 });

it('only records ground with room to step away from railings, furniture and the map edge', () => {
  const withChair = grid.withFixtures([{ ...here(8), radius: 0.398, parts: [] }]);
  expect(withChair.positionOpen(here(7))).toBe(true);
  expect(clearPavement(withChair, here(7), () => true)).toBe(false);
  expect(clearPavement(withChair, here(6), () => true)).toBe(true);
  expect(clearPavement(withChair, here(0.8), () => true)).toBe(false);
});

it('does not save a straddled or unloaded tile, but retries when the ground arrives', () => {
  let loaded = false;
  const trail = pavementTrail((p) => loaded || p.x < 10);
  for (let x = 6; x <= 14; x++) trail.record(grid, here(x), 0.2);
  expect(trail.previous(grid, here(14))).toEqual(here(9));
  loaded = true;
  trail.record(grid, here(14), 0.51);
  expect(trail.previous(grid, here(17))).toEqual(here(14));
});

it('rechecks the trail when a bus arrives, and never bounces back to a discarded point', () => {
  let bus = false;
  const trail = pavementTrail((p) => !bus || p.x < 7);
  const player = here(2);
  for (; player.x < 12; player.x++) trail.record(grid, player, 0.1);
  expect(trail.previous(grid, player)).toEqual(here(10));
  bus = true;
  const back = trail.previous(grid, player)!;
  expect(back).toEqual(here(6));
  trail.rewind(back);
  bus = false;
  expect(trail.previous(grid, back)).toEqual(here(4));
});
