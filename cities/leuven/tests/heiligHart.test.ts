import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { clearPath } from '../../../shared/game.ts';
import {
  hart,
  hartLocal,
  hartPoint,
  hartShell,
  hartSites,
  hartSurface,
  schoolCourts,
  shelter,
} from '../../../shared/heiligHart.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { playableGrid } from './playableGrid.ts';
import { hartLap } from './sportkotLap.ts';

const tiles = tilesDir();
const nav = playableGrid();

it('keeps three continuous lanes around the field and the covered court', () => {
  for (let lane = 0; lane < hart.lanes; lane++) {
    for (const line of [0.19, 0.61, 1.03]) {
      const d = lane * hart.lane + line;
      const lap = hartLap(d);
      expect(lap.length).toBeCloseTo(4 * hart.straight + 2 * Math.PI * (hart.radius + d), 2);
      for (let i = 0; i < lap.length; i += 0.29) {
        const p = lap.at(i);
        if (!nav.positionOpen(p) || hartSurface(p.x, p.z) !== 'street')
          throw Error(JSON.stringify({ d, ...hartLocal(p.x, p.z) }));
      }
    }
  }
});
it('leaves eight lanes on the south straight and natural grass to its north', () => {
  const middle = hartPoint(-28, 0);
  expect(hartSurface(middle.x, middle.z)).toBe('grass');
  for (let i = 0; i < 8; i++) {
    const v = hart.radius + (i - 4.5) * hart.lane;
    expect(clearPath(nav, hartPoint(-92, v), hartPoint(8, v))).toBe(true);
  }
});
it('opens both ends of the hall and the padel gates while retaining physical barriers', () => {
  expect(clearPath(nav, hartPoint(17, 0), hartPoint(86, 0))).toBe(true);
  const trusses = hartSites.filter((p) => p.name === 'Spant');
  expect(trusses).toHaveLength(10);
  for (const post of trusses) {
    const { u } = hartLocal(post.x, post.z);
    for (const side of [-1, 1]) expect(nav.positionOpen(hartPoint(u, shelter.v + side * 14.12))).toBe(false);
  }
  for (const { u, v } of schoolCourts) {
    expect(nav.positionOpen(hartPoint(u, v))).toBe(false);
    for (const side of [-1, 1]) {
      expect(nav.positionOpen(hartPoint(u + 10 * side, v))).toBe(false);
      expect(clearPath(nav, hartPoint(u + 0.52, v + 6 * side), hartPoint(u + 0.52, v + 4 * side))).toBe(true);
    }
  }
});
it.runIf(tilesCity() === 'leuven' && existsSync(join(tiles, 'b', '0_-3.bin.gz')))(
  'retains the canopy over an open court in all three building meshes',
  () => {
    for (const level of ['b', 'm', 'l']) {
      const far = level === 'l',
        cx = far ? 2000 : 500,
        cz = far ? 2000 : 2500;
      const buf = gunzipSync(readFileSync(join(tiles, level, far ? '0_-1.bin.gz' : '0_-3.bin.gz')));
      const { s } = decodeTile(Uint8Array.from(buf).buffer, level === 'b');
      if (level !== 'b') hartShell(s, cx, cz);
      const heights = [];
      for (let j = 0; j < s.p.length; j += 4) {
        const { u, v } = hartLocal(cx + s.p[j] / 16, cz + s.p[j + 2] / 16);
        if (Math.abs(u - shelter.u) < 27 && Math.abs(v - shelter.v) < 16) heights.push(s.p[j + 1] / 16);
      }
      expect(heights.length).toBeGreaterThanOrEqual(12);
      expect(Math.min(...heights), level).toBe(55);
      expect(Math.max(...heights), level).toBe(56.75);
    }
  },
);
