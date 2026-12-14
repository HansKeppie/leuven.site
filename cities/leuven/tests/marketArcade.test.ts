import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { clearPath } from '../../../shared/game.ts';
import {
  brusselsestraat as gallery,
  storefrontPoint as point,
  type StreetDetails,
} from '../../../shared/streetDetails.ts';
import { arcadeLevels as levels } from '../../../web/src/game/marketArcade.ts';
import { playableGrid } from './playableGrid.ts';

const fixtures: StreetDetails = JSON.parse(readFileSync('cities/leuven/static/game/street-details.json', 'utf8'));
const front = fixtures.centralStorefronts!.find((s) => s.id === 'lottery-shop')!,
  side = front.corner!;
const nav = playableGrid();
it('aligns the bevel between the market window and the arcade on Brusselsestraat', () => {
  for (const [a, b] of [
    [front, side],
    [side, gallery],
  ]) {
    const l = point(a, a.width / 2, 0),
      r = point(b, -b.width / 2, 0);
    expect(Math.hypot(l.x - r.x, l.z - r.z)).toBeLessThan(0.1);
  }
  expect(levels.windows[0][0]).toBeGreaterThan(levels.head);
  expect(levels.windows[1][0]).toBeGreaterThan(levels.windows[0][0] + levels.windows[0][1] + 0.9);
  expect(levels.windows[1][0] + levels.windows[1][1]).toBeLessThan(levels.top);
});
it('keeps the covered footway and all three exits clear between solid piers', () => {
  const path = [
    point(front, -1.7, 1.56),
    point(front, 1.9, 1.56),
    point(side, -1.37, 1.68),
    point(side, 1.33, 1.68),
    point(gallery, -4.88, 1.62),
    point(gallery, 4.92, 1.62),
  ];
  for (let i = 1; i < path.length; i++) expect(clearPath(nav, path[i - 1], path[i])).toBe(true);
  for (const x of gallery.piers) expect(nav.positionOpen(point(gallery, x, gallery.depth))).toBe(false);
  for (const x of [-3.04, 0, 3.04]) expect(clearPath(nav, point(gallery, x, 1.62), point(gallery, x, 4.7))).toBe(true);
  for (const wall of [side, front]) expect(nav.positionOpen(point(wall, 0, 0.52))).toBe(false);
});
it.runIf(tilesCity() === 'leuven')('fits the roof at 44.75 metres and plants every stone base in the paving', () => {
  const height = readStreetGround(tilesDir());
  const base = point(front, 0, 0.5),
    y = height(base.x, base.z);
  expect(y + levels.top).toBeCloseTo(44.75, 2);
  for (const x of gallery.piers) {
    const p = point(gallery, x, gallery.depth);
    expect(y - 0.62).toBeLessThan(height(p.x, p.z));
    expect(y + 0.72).toBeGreaterThan(height(p.x, p.z));
  }
});
