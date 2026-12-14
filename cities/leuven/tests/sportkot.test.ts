import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesDir, tilesCity } from '../../../server/src/core/load.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';
import { cityGrid, WalkGrid, clearPath } from '../../../shared/game.ts';
import {
  oval,
  field,
  goalPoint,
  sportkotGoals,
  sportkotFixtures,
  onSportkotTrack,
  sportkotPoint,
  sportkotTrees,
} from '../../../shared/sportkot.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { sportkotLap } from './sportkotLap.ts';

const dir = 'cities/leuven/static';
const walls = join(tilesDir(), 'walk-clearance.bin.gz');
const live = tilesCity() === 'leuven' && existsSync(walls);

const { grid, bits } = cityGrid(Uint8Array.from(gunzipSync(readFileSync(dir + '/game/leuven.bin.gz'))).buffer);
const nav = new WalkGrid(
  grid,
  bits,
  readStreetFixtures(dir),
  live ? gunzipSync(readFileSync(walls)) : undefined,
  live ? JSON.parse(readFileSync(join(tilesDir(), 'game-nav.json'), 'utf8')) : grid,
);

it('keeps the football pitch and end zones clear of lane one, with open goal mouths', () => {
  expect(sportkotGoals.filter((g) => g.name === 'Voetbaldoel')).toHaveLength(2);
  expect(sportkotGoals.filter((g) => g.name === 'Hockeydoel')).toHaveLength(4);
  for (const g of sportkotGoals) {
    expect(clearPath(nav, goalPoint(g, -6, 0), goalPoint(g, 0.4, 0))).toBe(true);
    expect(clearPath(nav, goalPoint(g, -2, 0), goalPoint(g, g.depth + 1, 0))).toBe(false);
    for (const side of [-1, 1]) {
      expect(nav.positionOpen(goalPoint(g, 0, (side * g.width) / 2))).toBe(false);
      expect(nav.positionOpen(goalPoint(g, 0.58, (side * g.width) / 2))).toBe(false);
    }
  }
  for (const goal of sportkotFixtures()) expect(onSportkotTrack(goal.x, goal.z)).toBe(false);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const corner = sportkotPoint(field.u + (x * field.length) / 2, field.v + (z * field.width) / 2);
      expect(onSportkotTrack(corner.x, corner.z)).toBe(false);
    }
});

it('keeps six continuous running lanes and the sprint extension clear at Sportkot', () => {
  expect(sportkotLap(0.3).length).toBeCloseTo(400, 2);
  expect(onSportkotTrack(oval.x, oval.z)).toBe(false);
  for (let i = 0; i < 6; i++) {
    const d = (i + 0.5) * oval.lane;
    const lap = sportkotLap(d);
    let last = lap.at(0);
    for (let s = 0; s < lap.length; s += 0.5) {
      const p = lap.at(s);
      if (!onSportkotTrack(p.x, p.z) || !clearPath(nav, last, p)) throw new Error('Blocked at ' + JSON.stringify(p));
      last = p;
    }
    const v = oval.halfWidth + d;
    expect(clearPath(nav, sportkotPoint(-63, v), sportkotPoint(63, v))).toBe(true);
    const start = sportkotPoint(-59, v);
    expect(onSportkotTrack(start.x, start.z)).toBe(true);
  }
});
it.runIf(live)('removes scattered trees from the lanes and field while retaining the path canopy', () => {
  const trees = gunzipSync(readFileSync(join(tilesDir(), 't/-1_-2.bin.gz')));
  const source = decodeTile(Uint8Array.from(trees).buffer).s.t as Int16Array;
  const kept = sportkotTrees(source.slice(), -500, 1500);
  expect(kept.length).toBeGreaterThan(source.length * 0.95);
  const points = (a: Int16Array) =>
    Array.from({ length: a.length / 4 }, (_, i) => ({ x: -500 + a[i * 4] / 16, z: 1500 + a[i * 4 + 2] / 16 }));
  expect(points(kept).some((p) => onSportkotTrack(p.x, p.z, true))).toBe(false);
  expect(points(kept).filter((p) => Math.hypot(p.x - oval.x, p.z - oval.z) < 98).length).toBeGreaterThan(5);
  expect(sportkotTrees(source, 500, 500)).toBe(source);
});
