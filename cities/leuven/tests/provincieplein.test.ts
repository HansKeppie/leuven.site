import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import {
  provincePoint as at,
  provinceLocal,
  provinceRoof,
  provinceTerrace,
  provinceRails,
  plazaMasts,
  approachCentre,
} from '../../../shared/provincieplein.ts';
import { sampleStreetTerrain } from '../../../shared/streetGround.ts';
import { decodeHeight } from '../../../shared/tileCodec.ts';
import { provincePaving } from '../../../web/src/game/provincieplein.ts';
import { provinceWalks } from '../../../web/src/game/squareWalks.ts';
import { playableGrid } from './playableGrid.ts';

it('keeps walkers on both sides of the three station walks outside the entrance, railings and flag beds', () => {
  const nav = playableGrid();
  for (const p of plazaMasts) expect(nav.positionOpen(p)).toBe(false);
  for (const p of [at(19.2, 6.6), at(29, 2.4), at(0.12, 26)]) expect(nav.positionOpen(p)).toBe(false);
  for (const p of [at(6, 2.48), at(19.8, 8.35), at(3, 5)]) expect(nav.positionOpen(p)).toBe(true);
  for (const [i, path] of provinceWalks.entries()) {
    for (const direction of [-1, 1]) {
      for (let d = 0; d < path.length; d += 0.05) {
        const p = path.at(d, 0.39, direction);
        const { u, v } = provinceLocal(p.x, p.z);
        if (!nav.positionOpen(p)) throw Error('Blocked at ' + [u, v]);
        if (
          (Math.abs(u - 33) < 0.82 && Math.abs(v - 23.6) < 7.1) ||
          (Math.abs(u - 14.75) < 4.6 && Math.abs(v - 31) < 0.83)
        )
          throw Error('Crossing a planting bed');
        if (i === 0 && v < 42 && Math.abs(u - approachCentre(v)) > 1.14) throw Error('Missed the brick path');
      }
    }
  }
});

it('keeps flight clear of the mechanical floor, parapet, projecting window and vestibule', () => {
  const top = (u: number, v: number) => {
    const p = at(u, v);
    return provinceRoof(p.x, p.z);
  };
  expect(top(20, -8)).toBeCloseTo(86.065);
  expect(top(12, 2)).toBeCloseTo(82.01);
  expect(top(40.91, -10)).toBeCloseTo(72.59);
  expect(top(20, 6)).toBeCloseTo(41.58);
  expect(top(20, 9)).toBe(-Infinity);
});

it.runIf(tilesCity() === 'leuven' && existsSync(join(tilesDir(), 'height.bin.gz')))(
  'matches the server height to every triangle of the raised forecourt and joins each parapet span',
  () => {
    const root = tilesDir();
    const meta = JSON.parse(readFileSync(join(root, 'meta.json'), 'utf8'));
    const packed = Uint8Array.from(gunzipSync(readFileSync(join(root, 'height.bin.gz')))).buffer;
    const terrain = Float32Array.from(decodeHeight(packed, meta.gw, meta.gh), (q) => q / 16);
    const floor = readStreetGround(root);
    const g = provincePaving(provinceTerrace((x, z) => sampleStreetTerrain(meta, terrain, x, z)));
    const indices = g.index!.array,
      pos = g.attributes.position;
    let max = 0;
    for (let k = 0; k < indices.length; k += 3) {
      const [a, b, c] = indices.subarray(k, k + 3);
      const p = at((pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3, (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3);
      const h = (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3;
      max = Math.max(max, Math.abs(h - floor(p.x, p.z)));
    }
    g.dispose();
    expect(max).toBeLessThan(0.0001);
    const rails = provinceRails(floor);
    expect(rails).toHaveLength(20);
    for (let i = 1; i < rails.length; i++) {
      const a = rails[i - 1],
        b = rails[i];
      expect(a.y + a.rise / 2).toBeCloseTo(b.y - b.rise / 2, 5);
    }
  },
);
