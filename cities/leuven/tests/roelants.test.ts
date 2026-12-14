import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';
import { cityGrid, WalkGrid, clearPath } from '../../../shared/game.ts';
import { arena, arenaFrame, arenaPoint, arenaStarts, onArenaTrack } from '../../../shared/roelants.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { arenaLap } from './sportkotLap.ts';

const dir = 'cities/leuven/static';
const tiles = tilesDir();
const walls = join(tiles, 'walk-clearance.bin.gz');
const live = tilesCity() === 'leuven' && existsSync(walls);
const { grid, bits } = cityGrid(Uint8Array.from(gunzipSync(readFileSync(dir + '/game/leuven.bin.gz'))).buffer);
const nav = new WalkGrid(
  grid,
  bits,
  readStreetFixtures(dir),
  live ? gunzipSync(readFileSync(walls)) : undefined,
  live ? JSON.parse(readFileSync(join(tiles, 'game-nav.json'), 'utf8')) : grid,
);
const { radius, lane, strip } = arena;

it('stages eight 400 m starts inside the first bend at Gaston Roelants', () => {
  expect(arenaStarts).toHaveLength(8);
  expect(arenaStarts[0].angle).toBe(0);
  for (const [i, { offset, angle }] of arenaStarts.entries()) {
    if (i > 0) expect(angle).toBeGreaterThan(arenaStarts[i - 1].angle);
    expect(angle).toBeLessThan(Math.PI / 2);
    expect(arenaLap(offset).length - angle * (radius + offset)).toBeCloseTo(400, 2);
  }
  expect(arenaLap(7.5 * lane).length).toBeCloseTo(455.6, 1);
});

it('keeps eight oval lanes, the ten-lane home straight and the east strip open', () => {
  for (let i = 0; i < 8; i++) {
    const lap = arenaLap((i + 0.5) * lane);
    let last = lap.at(0);
    for (let d = 0.25; d <= lap.length; d += 0.25) {
      const p = lap.at(d);
      if (!onArenaTrack(p.x, p.z) || !clearPath(nav, last, p)) throw Error('Blocked at ' + JSON.stringify(p));
      last = p;
    }
  }
  expect(arena.homeLanes).toBe(10);
  expect(arenaFrame.straight - arena.homeStart).toBeGreaterThan(110);
  for (const [left, right, base, count] of [
    [arena.homeStart, arena.homeEnd, radius, 10],
    [strip.start, strip.end, strip.base, 8],
  ]) {
    for (let i = 0; i < count; i++) {
      const v = base + lane * (i + 0.5);
      expect(clearPath(nav, arenaPoint(left, v), arenaPoint(right, v))).toBe(true);
      for (const u of [left + 0.1, 0, right - 0.1]) {
        const p = arenaPoint(u, v);
        expect(onArenaTrack(p.x, p.z)).toBe(true);
      }
    }
  }
  for (const v of [0, -53, 56]) {
    const p = arenaPoint(0, v);
    expect(onArenaTrack(p.x, p.z)).toBe(false);
  }
});

it.runIf(live)('leaves the track clear of trees beside Sportpleinpad', () => {
  const data = gunzipSync(readFileSync(join(tiles, 't/2_0.bin.gz')));
  const t = decodeTile(Uint8Array.from(data).buffer).s.t;
  let trees = 0;
  for (let i = 0; i < t.length; i += 4) {
    const x = 2500 + t[i] / 16,
      z = -500 + t[i + 2] / 16;
    if (Math.hypot(x - arena.x, z - arena.z) > 100) continue;
    expect(onArenaTrack(x, z)).toBe(false);
    trees++;
  }
  expect(trees).toBeGreaterThan(5);
});
