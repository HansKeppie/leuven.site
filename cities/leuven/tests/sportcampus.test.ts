import { athleticsGrid } from '../../../shared/athleticsGrid.ts';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { Ray, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readWalkGrid } from '../../../server/src/game/walkGrid.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';
import { cityGrid, WalkGrid, clearPath, WALK_CLEARANCE_SUBDIVISIONS } from '../../../shared/game.ts';
import { campusBridgeTile, campusShell, campusPoint, campusLocal, passage } from '../../../shared/sportcampus.ts';
import { cycleBridgeDecks } from '../../../shared/railBridges.ts';
import { SurfaceTriangles } from '../../../shared/streetGround.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';

const dir = 'cities/leuven/static';
const tiles = tilesDir();
const navFile = join(tiles, 'game-nav.json');
const live = tilesCity() === 'leuven' && existsSync(navFile) && existsSync(join(tiles, 'walk-clearance.bin.gz'));
const read = (file: string) => Uint8Array.from(gunzipSync(readFileSync(file))).buffer;
const tile = (kind: string, correct = false) =>
  decodeTile(read(join(tiles, kind, kind === 'l' ? '-1_-1.bin.gz' : '-1_-2.bin.gz')), correct).s;
const bridge = (v: number) => campusPoint(-0.06 - (v + 7.25) * 0.164, v);

it('connects Tervuursevest to the first bend through the passage on foot and by bike', () => {
  const { grid, bits } = cityGrid(read(dir + '/game/leuven.bin.gz'));
  const fixtures = readStreetFixtures(dir);
  const centre = live ? JSON.parse(readFileSync(navFile, 'utf8')) : grid;
  const walls = live ? new Uint8Array(read(join(tiles, 'walk-clearance.bin.gz'))) : undefined;
  athleticsGrid(grid, bits);
  if (walls) athleticsGrid(centre, walls, WALK_CLEARANCE_SUBDIVISIONS);
  const navs = [new WalkGrid(grid, bits, fixtures, walls, centre)];
  if (live) navs.push(readWalkGrid(navFile, fixtures));
  for (const nav of navs) {
    expect(clearPath(nav, bridge(-32), bridge(-1.5))).toBe(true);
    expect(clearPath(nav, campusPoint(-1, -1.5), campusPoint(-1, 168))).toBe(true);
    for (const [u, v] of [
      [-11, 74],
      [-6.6, 74.2],
      [2.52, 67],
      [-11.8, 47],
      [-8, 95.62],
      [3.3, 54],
      [-2, -19],
      [6, -19],
    ]) {
      expect(nav.positionOpen(campusPoint(u, v)), u + ',' + v).toBe(false);
    }
  }
});

it.runIf(live)('joins both banks with the same deck under the tyres as in the ground tile', () => {
  const s = tile('g');
  campusBridgeTile(s);
  const surface: number[] = [];
  for (const id of s.si)
    if (s.sa[id * 4] === 28)
      surface.push(-500 + s.sp[id * 4] / 16, 1500 + s.sp[id * 4 + 2] / 16, s.sp[id * 4 + 1] / 16);
  const visible = new SurfaceTriangles(Float32Array.from(surface));
  const ride = new SurfaceTriangles(cycleBridgeDecks(new Float32Array(read(join(tiles, 'bridge-decks.bin.gz')))));
  let y = 24.64;
  for (let v = -27.4; v <= -7.5; v += 0.1) {
    const { x, z } = bridge(v);
    const next = ride.elevation(x, z)!;
    expect(visible.elevation(x, z)).toBe(next);
    expect(Math.abs(next - y)).toBeLessThan(0.04);
    y = next;
  }
  expect(y).toBeCloseTo(24, 1);
});

it.runIf(live)('clears only the ground floor of the Gymnasium link and keeps a solid ceiling', () => {
  const point = (u: number, v: number, y = 25) => {
    const p = campusPoint(u, v);
    return new Vector3(p.x, y, p.z);
  };
  function distance(origin: Vector3, target: Vector3, correct = true) {
    const { p, i } = tile('b', correct);
    const ray = new Ray(origin, target.sub(origin).normalize());
    const hit = new Vector3();
    const vertex = (k: number) => new Vector3(-500 + p[k * 4] / 16, p[k * 4 + 1] / 16, 1500 + p[k * 4 + 2] / 16);
    let distance = Infinity;
    for (let k = 0; k < i.length; k += 3) {
      if (ray.intersectTriangle(vertex(i[k]), vertex(i[k + 1]), vertex(i[k + 2]), false, hit))
        distance = Math.min(distance, origin.distanceTo(hit));
    }
    return distance;
  }
  expect(distance(point(-1, 60), point(-1, 90), false)).toBeLessThan(7);
  expect(distance(point(-1, 60), point(-1, 90))).toBeGreaterThan(30);
  expect(distance(point(-1, 74), point(-1, 74, 35))).toBeCloseTo(passage.ceiling - 25, 2);
  expect(distance(point(-1, 74), point(-16, 74))).toBeCloseTo(-1 - passage.left, 1);
});
it.runIf(live)('keeps the Topsporthal roof at the same height from the track and from the air', () => {
  for (const kind of ['b', 'm', 'l']) {
    const s = tile(kind, kind === 'b');
    const cx = kind === 'l' ? -2000 : -500,
      cz = kind === 'l' ? 2000 : 1500;
    if (kind !== 'b') campusShell(s, cx, cz);
    let roof = -Infinity;
    for (let i = 0; i < s.p.length; i += 4) {
      const { u, v } = campusLocal(cx + s.p[i] / 16, cz + s.p[i + 2] / 16);
      if (Math.hypot(u + 3.16, v - 95.6) < 0.2) roof = Math.max(roof, s.p[i + 1] / 16);
    }
    expect(roof, kind).toBe(34.6875);
  }
});
