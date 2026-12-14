import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { clearPath } from '../../../shared/game.ts';
import { storefrontPoint as point, type StreetDetails } from '../../../shared/streetDetails.ts';
import { rubens, rubensBays } from '../../../web/src/game/rubens.ts';
import { playableGrid } from './playableGrid.ts';

const fixtures: StreetDetails = JSON.parse(readFileSync('cities/leuven/static/game/street-details.json', 'utf8'));
const front = fixtures.centralStorefronts!.find((s) => s.id === 'rubens')!,
  side = front.corner!;

it('places both door canopies towards the corner, with three recessed windows on each side', () => {
  const ends = [point(front, -front.width / 2, 0), point(side, side.width / 2, 0)];
  expect(Math.hypot(ends[1].x - ends[0].x, ends[1].z - ends[0].z)).toBeLessThan(0.08);
  for (const wall of [side, front]) {
    const bays = rubensBays(wall.width - 0.05, wall === side);
    expect(bays.filter((b) => !b.door)).toHaveLength(3);
    expect(bays.findIndex((b) => b.door)).toBe(wall === side ? 3 : 0);
    for (const bay of bays) expect(Math.abs(bay.x) + bay.span / 2).toBeLessThan(wall.width / 2);
  }
  expect(rubens.stone - rubens.glass).toBeGreaterThan(0.15);
  expect(rubens.upper[1].height / rubens.upper[0].height).toBeLessThan(0.6);
});

it('keeps walkers out of the reveals and leaves room around both doors behind the terrace', () => {
  const nav = playableGrid();
  for (const wall of [front, side]) {
    for (const b of rubensBays(wall.width - 0.05, wall === side))
      expect(nav.positionOpen(point(wall, b.x, 0.58))).toBe(false);
  }
  const route = [
    { x: -5.1, z: 37.5 },
    point(side, -4, 1.48),
    point(side, 3.8, 1.48),
    { x: 2.73, z: 53.4 },
    point(front, -4, 1.35),
    point(front, 4.7, 1.35),
  ];
  for (let i = 1; i < route.length; i++) expect(clearPath(nav, route[i - 1], route[i])).toBe(true);
});

it.runIf(tilesCity() === 'leuven')('holds the thresholds above the sloping pavement on a common fascia datum', () => {
  const height = readStreetGround(tilesDir());
  const base = point(front, 0, 0.5),
    y = height(base.x, base.z);
  expect(y + rubens.eave).toBeCloseTo(37.56, 1);
  for (const wall of [front, side]) {
    const door = rubensBays(wall.width - 0.05, wall === side).find((b) => b.door)!;
    const p = point(wall, door.x, 0.63);
    const step = y + door.ground + 0.075 - height(p.x, p.z);
    expect(step).toBeGreaterThan(0.055);
    expect(step).toBeLessThan(0.1);
  }
});
