import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';
import { athleticsGrid } from '../../../shared/athleticsGrid.ts';
import {
  cages,
  fieldFixtures,
  fieldPoint,
  fieldSurface,
  jump,
  lowerMatShell,
  mats,
  shotRings,
} from '../../../shared/arenaField.ts';
import { cityGrid, WALK_CLEARANCE_SUBDIVISIONS, WalkGrid, clearPath } from '../../../shared/game.ts';
import { arenaSeats, standShell } from '../../../shared/arenaStand.ts';
import { arena, arenaLocal, arenaFrame, arenaPoint, arenaStarts, onArenaTrack } from '../../../shared/roelants.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { arenaLap } from './sportkotLap.ts';

const dir = 'cities/leuven/static';
const tiles = tilesDir();
const walls = join(tiles, 'walk-clearance.bin.gz');
const live = tilesCity() === 'leuven' && existsSync(walls);
const { grid, bits } = cityGrid(Uint8Array.from(gunzipSync(readFileSync(dir + '/game/leuven.bin.gz'))).buffer);
const mask = live ? gunzipSync(readFileSync(walls)) : undefined;
const centre = live ? JSON.parse(readFileSync(join(tiles, 'game-nav.json'), 'utf8')) : grid;
athleticsGrid(grid, bits);
if (mask) athleticsGrid(centre, mask, WALK_CLEARANCE_SUBDIVISIONS);
const nav = new WalkGrid(grid, bits, readStreetFixtures(dir), mask, centre);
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

it('separates the runways, pits and sector fans from the inner lane', () => {
  const surface = (u: number, v: number) => {
    const p = arenaPoint(u, v);
    return fieldSurface(p.x, p.z);
  };
  expect(surface(0, 0)).toBe('grass');
  expect(surface(jump.start, jump.v)).toBe('sand');
  expect(surface(0, jump.v)).toBe('street');
  expect(surface(jump.end, jump.v)).toBe('sand');
  expect(clearPath(nav, arenaPoint(jump.start - 3, jump.v), arenaPoint(jump.end + 3, jump.v))).toBe(true);
  for (const { u, v, dir } of shotRings) {
    expect(surface(u, v)).toBe('street');
    expect(surface(u + 13 * Math.cos(dir), v + 13 * Math.sin(dir))).toBe('sand');
  }
  for (const f of fieldFixtures()) expect(onArenaTrack(f.x, f.z)).toBe(false);
  const kerb = arenaLap(0.3);
  for (let i = 0; i < kerb.length; i += 0.5) {
    const p = kerb.at(i);
    if (!nav.positionOpen(p) || fieldSurface(p.x, p.z)) throw Error('Overlap at ' + i + ' m');
  }
});

it('limits collisions to the landing pads and netting with open cage mouths', () => {
  for (const c of cages) {
    expect(clearPath(nav, fieldPoint(c, 0, 13), fieldPoint(c, 0, -2.8))).toBe(true);
    expect(clearPath(nav, fieldPoint(c, 0, 6), fieldPoint(c, 0, -4))).toBe(false);
    for (const side of [-1, 1]) expect(nav.positionOpen(fieldPoint(c, 3.54 * side, 2.31))).toBe(false);
  }
  for (const m of mats) {
    const z = m.name === 'Polsstok' ? 5.38 : 3.21;
    expect(clearPath(nav, fieldPoint(m, -4.6, z), fieldPoint(m, 4.6, z))).toBe(true);
    expect(nav.positionOpen(m)).toBe(false);
    expect(clearPath(nav, fieldPoint(m, 0, z), fieldPoint(m, 0, 0))).toBe(false);
  }
});

it.runIf(live)('removes only the misclassified roof over the high-jump landing', () => {
  for (const kind of ['b', 'm']) {
    const bytes = gunzipSync(readFileSync(join(tiles, kind, '2_0.bin.gz')));
    const { s } = decodeTile(Uint8Array.from(bytes).buffer);
    const original = s.p.slice();
    lowerMatShell(s);
    const changed = [];
    for (let i = 0; i < s.p.length; i++) if (s.p[i] !== original[i]) changed.push(i);
    expect(changed.length).toBe(8);
    for (const i of changed) {
      expect(i % 4).toBe(1);
      expect(s.p[i] / 16).toBeLessThan(33);
    }
  }
});
