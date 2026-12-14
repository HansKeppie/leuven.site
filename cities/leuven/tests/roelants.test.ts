import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';
import { cityGrid, WalkGrid, clearPath } from '../../../shared/game.ts';
import { arenaSeats, standShell } from '../../../shared/arenaStand.ts';
import { arena, arenaLocal, arenaFrame, arenaPoint, arenaStarts, onArenaTrack } from '../../../shared/roelants.ts';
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

it('keeps the spectator path and the clubhouse frontage clear, with solid railings', () => {
  expect(clearPath(nav, arenaPoint(-68, 53.35), arenaPoint(46, 53.35))).toBe(true);
  expect(clearPath(nav, arenaPoint(-66, 68.6), arenaPoint(-46, 68.6))).toBe(true);
  for (const u of [-28, -14, 0, 20, 33]) {
    expect(nav.positionOpen(arenaPoint(u, 54.42))).toBe(false);
  }
  expect(nav.positionOpen(arenaPoint(-54, 56.33))).toBe(false);
  expect(nav.positionOpen(arenaPoint(-54, 67.02))).toBe(false);
  for (const u of [-7.67, 10.28]) {
    expect(nav.positionOpen(arenaPoint(u, 54.13))).toBe(true);
  }
});

it('fits the red seats on the concrete steps around the central aisle and four portals', () => {
  const seats = arenaSeats().filter((p) => p.name === 'Kuipstoel');
  const heights = new Set(seats.map((p) => p.y));
  expect(heights.size).toBe(14);
  expect(seats.length).toBeGreaterThan(1000);
  for (const seat of seats) {
    const { u, v } = arenaLocal(seat.x, seat.z);
    const x = 1.78 - u,
      row = Math.round((v - 55.77) / 0.82);
    expect(seat.y).toBeCloseTo(33.73 + 0.415 * row, 3);
    expect(Math.abs(x)).toBeGreaterThan(0.9);
    if (row < 5) expect(Math.min(Math.abs(x + 8.5), Math.abs(x - 9.45))).toBeGreaterThan(1.8);
    else if (row < 10) expect(Math.abs(Math.abs(x) - 16)).toBeGreaterThan(1.8);
  }
});

it.runIf(live)('lowers the original front wall beneath the first step at all three distances', () => {
  for (const kind of ['b', 'm', 'l']) {
    const far = kind === 'l',
      cx = far ? 2000 : 2500,
      cz = far ? -2000 : -500;
    const bytes = gunzipSync(readFileSync(join(tiles, kind, far ? '0_0.bin.gz' : '2_0.bin.gz')));
    const { s } = decodeTile(Uint8Array.from(bytes).buffer, kind === 'b');
    if (kind !== 'b') standShell(s, cx, cz);
    const front = [];
    for (let i = 0; i < s.p.length; i += 4) {
      if (s.a[i + 1] !== 231 || s.a[i + 2] !== 4) continue;
      const { u, v } = arenaLocal(cx + s.p[i] / 16, cz + s.p[i + 2] / 16);
      if (Math.abs(u) < 45 && v > 55 && v < 57) front.push(s.p[i + 1] / 16);
    }
    expect(Math.max(...front), kind).toBeCloseTo(33.125, 3);
  }
});
