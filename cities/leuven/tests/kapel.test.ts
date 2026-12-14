import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import {
  chapelShell,
  kapelLocal,
  kapelPoint,
  middlePoint,
  riverCourts,
  riverWalk,
  riversidePadel,
  riversideSurface,
  chapelHeight,
} from '../../../shared/kapel.ts';
import { clearPath } from '../../../shared/game.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();
it('keeps a path in both directions along the river and up to the chapel doors', () => {
  for (const offset of [-0.65, 0, 0.65]) {
    for (const [i, [u, v]] of riverWalk.slice(1).entries()) {
      const [a, b] = riverWalk[i];
      const start = kapelPoint(a + offset, b),
        end = kapelPoint(u + offset, v);
      expect(clearPath(nav, start, end) && clearPath(nav, end, start), String(i)).toBe(true);
    }
    expect(clearPath(nav, kapelPoint(-12 + offset, -5), kapelPoint(-12 + offset, 56))).toBe(true);
    expect(clearPath(nav, kapelPoint(-4, 68.24 + offset), kapelPoint(7.7, 68.24 + offset))).toBe(true);
  }
  for (const [u, level] of [
    [7.15, 22.92],
    [7.62, 23.025],
    [8, 23.13],
  ]) {
    const { x, z } = kapelPoint(u, 68.24);
    expect(chapelHeight(x, z)).toBeCloseTo(level);
  }
  expect(nav.positionOpen(kapelPoint(8, 71))).toBe(false);
});
it('opens both gates of each of the five courts but keeps the mesh, glass and net solid', () => {
  const points = [...riverCourts.map((court) => (u: number, v: number) => kapelPoint(u, v + court.v)), middlePoint];
  expect(riversidePadel.filter((g) => g.name === 'Padelnet')).toHaveLength(5);
  expect(riversidePadel.filter((g) => g.name === 'Glas')).toHaveLength(90);
  for (const [i, point] of points.entries()) {
    const p = point(4, 1);
    expect(riversideSurface(p.x, p.z)).toBe('street');
    expect(nav.positionOpen(point(0, 0))).toBe(false);
    for (const side of [-1, 1]) {
      expect(nav.positionOpen(point(10 * side, 0))).toBe(false);
      expect(nav.positionOpen(point(4, 5 * side))).toBe(false);
      expect(clearPath(nav, point(0.52, side * 5.4), point(0.52, side * 4)), String(i)).toBe(true);
      expect(clearPath(nav, point(-0.52, side * 5.4), point(-0.52, side * 4)), String(i)).toBe(true);
    }
  }
});
const tiles = tilesDir();
it.runIf(tilesCity() === 'leuven' && existsSync(join(tiles, 'b', '-1_-2.bin.gz')))(
  'lowers the chapel and clears the old shed in both building layers that contain them',
  () => {
    for (const layer of ['b', 'm']) {
      const buf = gunzipSync(readFileSync(join(tiles, layer, '-1_-2.bin.gz')));
      const { s } = decodeTile(Uint8Array.from(buf).buffer, layer === 'b');
      if (layer === 'm') chapelShell(s, -500, 1500);
      const chapel = [],
        shed = [];
      for (let i = 0; i < s.p.length; i += 4) {
        const { u, v } = kapelLocal(-500 + s.p[i] / 16, 1500 + s.p[i + 2] / 16);
        if (u < -12 || u > 21 || v < -7 || v > 75) continue;
        if (s.a[i + 1] === 253) chapel.push(s.p[i + 1] / 16);
        if (s.a[i + 1] === 35) shed.push(s.p[i + 1] / 16);
      }
      expect(Math.max(...chapel)).toBe(26.125);
      expect(Math.max(...shed)).toBe(21.75);
    }
  },
);
