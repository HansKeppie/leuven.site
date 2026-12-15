import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { clearPath } from '../../../shared/game.ts';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import {
  philipsX,
  philipsZ,
  philipsKerbs,
  philipsYields,
  philipsTeeth,
  philipsStreetTrees,
  philipsGardenTrees,
  philipsPole,
  philipsPlanting,
} from '../../../shared/philipslaan.ts';
import { gardenGround, gardenModels } from '../../../web/src/engine/oudebaan.ts';
import { playableGrid } from './playableGrid.ts';

const p = ([x, z]: number[]) => ({ x: philipsX + x, z: philipsZ + z });
const nav = playableGrid();
it('keeps the curves and walking returns open around both ends of Philipslaan', () => {
  for (const route of [
    [
      [0.58, 10.06],
      [2.65, 7.71],
      [5.16, 6.61],
      [7.08, 5.61],
      [11.52, 7.65],
    ],
    [
      [4.57, -15.27],
      [1.09, -10.04],
      [-0.82, -8.84],
      [-4.82, -9.6],
      [-11.17, -12.58],
    ],
    [
      [-10.86, 19.82],
      [-5, 12.12],
      [1.27, 2.38],
      [4.63, -4.57],
      [10.61, -16.37],
    ],
    [
      [-34, -17.37],
      [1.8, -0.81],
      [30, 10.3],
    ],
  ]) {
    for (let i = 1; i < route.length; i++) expect(clearPath(nav, p(route[i - 1]), p(route[i]))).toBe(true);
  }
  for (const point of [
    ...philipsYields.map(p),
    ...philipsStreetTrees.map(p),
    ...philipsGardenTrees.map(p),
    philipsPole,
    ...philipsPlanting,
  ]) {
    expect(nav.positionOpen(point)).toBe(false);
    expect(oudebaanSurface(point.x, point.z)).not.toBe('street');
  }
  expect(oudebaanSurface(philipsX - 9.75, philipsZ + 1.6)).toBe('grass');
  expect(oudebaanSurface(philipsX + 5.25, philipsZ + 6.48)).toBe('path');
  for (const [x, z, u, v] of philipsTeeth)
    for (let k = 0; k < 7; k++) {
      const t = (k + 0.5) / 7;
      expect(oudebaanSurface(philipsX + x + (u - x) * t, philipsZ + z + (v - z) * t)).toBe('street');
    }
});

const dir = tilesDir(),
  file = join(dir, 'g', '2_-2.bin.gz');
it.runIf(tilesCity() === 'leuven' && existsSync(file))(
  'joins every original asphalt edge and keeps paint and stone flush with the ground',
  () => {
    const { s } = decodeTile(Uint8Array.from(gunzipSync(readFileSync(file))).buffer);
    const floor = readStreetGround(dir);
    for (const edge of philipsKerbs)
      for (const [u, v] of [edge.slice(0, 2), edge.slice(-2)]) {
        const at = p([u, v]);
        let found = false;
        for (let i = 0; i < s.op.length; i += 4)
          if (s.oa[i] === 30 && 2500 + s.op[i] / 16 === at.x && 1500 + s.op[i + 2] / 16 === at.z) found = true;
        expect(found).toBe(true);
      }
    const { qp, qa, qi } = gardenGround(s, 2500, 1500)!;
    const k = 32767 / 16;
    const paints = new Set();
    let largest = 0;
    for (let j = 0; j < qp.length; j += 4) {
      const x = 2500 + qp[j] * k,
        z = 1500 + qp[j + 2] * k;
      largest = Math.max(largest, Math.abs(qp[j + 1] * k - floor(x, z)));
      paints.add(qa[j + 3]);
    }
    expect(largest).toBeLessThan(0.003);
    for (const id of [240, 242, 243, 245, 246]) expect(paints.has(id)).toBe(true);
    expect(qi.every((i: number) => i < qp.length / 4)).toBe(true);
    const models = gardenModels(2500, 1500, floor);
    expect(models.i.length).toBeGreaterThan(300);
    expect(models.i.every((i) => i < models.p.length / 4)).toBe(true);
  },
);
