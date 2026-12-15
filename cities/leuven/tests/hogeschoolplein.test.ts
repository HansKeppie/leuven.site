import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { clearPath } from '../../../shared/game.ts';
import {
  clearKiosk,
  kioskLocal,
  collegePoint,
  collegeRows,
  schoolSeats,
  schoolSites,
  schoolTrees,
} from '../../../shared/hogeschoolplein.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { SurfaceTriangles } from '../../../shared/streetGround.ts';
import { schoolGround } from '../../../web/src/engine/hogeschoolplein.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

it('allows a continuous crossing from Naamsestraat through the former kiosk and room to stand at each bench', () => {
  const nav = playableGrid();
  let prev = { x: 8, z: 252.29 };
  for (const [x, z] of [
    [14.4, 253.68],
    [33.5, 256.94],
    [59, 263.5],
    [65, 265.5],
    [71.46, 268.23],
    [74.78, 268.36],
    [80.6, 268.27],
    [88.4, 261.08],
    [97.46, 249.58],
    [107, 234],
  ]) {
    expect(clearPath(nav, prev, { x, z })).toBe(true);
    prev = { x, z };
  }
  expect(schoolSeats().filter((s) => s.reserved)).toHaveLength(8);
  for (const row of collegeRows) {
    for (const u of [2.25, row.length - 1.42]) {
      expect(nav.positionOpen(collegePoint(row, u))).toBe(false);
      expect(nav.positionOpen(collegePoint(row, u, 1.56))).toBe(true);
    }
  }
});

const tile = (kind: string) => {
  const bytes = gunzipSync(readFileSync(join(tilesDir(), kind, '0_-1.bin.gz')));
  return decodeTile(Uint8Array.from(bytes).buffer, kind === 'b').s;
};
const detailed = tilesCity() === 'leuven' && existsSync(join(tilesDir(), 'g', '0_-1.bin.gz'));
it.runIf(detailed)('removes the summer kiosk walls and roof at both distances', () => {
  for (const kind of ['b', 'm']) {
    const s = tile(kind);
    if (kind === 'm') clearKiosk(s);
    let nearby = 0;
    for (const i of new Set<number>(s.i)) {
      const { u, v } = kioskLocal(500 + s.p[i * 4] / 16, 500 + s.p[i * 4 + 2] / 16);
      if (Math.hypot(u, v) > 30) continue;
      nearby++;
      expect(Math.abs(u) > 5.5 || Math.abs(v) > 5.5).toBe(true);
    }
    expect(nearby).toBeGreaterThan(15);
  }
});
it.runIf(detailed)('keeps the timber bases on the rendered grass and clear of trees', () => {
  const { qp, qi, qa } = schoolGround(tile('g'), 500, 500)!;
  const triangles: number[] = [];
  const finishes = new Set<number>();
  for (const i of qi) {
    const k = i * 4;
    triangles.push(500 + (qp[k] * 32767) / 16, 500 + (qp[k + 2] * 32767) / 16, (qp[k + 1] * 32767) / 16);
    finishes.add(qa[k + 3]);
  }
  expect(finishes).toEqual(new Set([155, 240]));
  const mesh = new SurfaceTriangles(Float32Array.from(triangles));
  const height = readStreetGround(tilesDir());
  const trees = schoolTrees(tile('t').t, height);
  let min = Infinity,
    gap = 0,
    step = 0;
  for (const row of schoolSites(height)) {
    for (let i = 0; i < row.length; i += 0.05) {
      const p = collegePoint(row, i),
        y = height(p.x, p.z),
        g = mesh.elevation(p.x, p.z);
      if (g === undefined) throw Error('Missing ground below ' + row.name);
      gap = Math.max(gap, Math.abs(g - (height(row.x, row.z) + (i * row.rise) / 2)));
      step = Math.max(step, Math.abs(y - g));
      for (let j = 0; j < trees.length; j += 4) {
        const x = 500 + trees[j] / 16,
          z = 500 + trees[j + 2] / 16;
        min = Math.min(min, Math.hypot(p.x - x, p.z - z));
      }
    }
  }
  expect(min).toBeGreaterThan(1.3);
  expect(step).toBeLessThan(0.0001);
  expect(gap).toBeLessThan(0.01);
});

it('loads the four painted timber benches at street scale', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Hogeschoolplein.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [7.566, 2.222, 0.679],
    tolerance: 0.002,
    parts: Object.fromEntries(collegeRows.map((row) => [row.name, 1])),
  });
});
