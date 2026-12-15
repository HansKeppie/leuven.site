import { accessTrees } from '../../../shared/vengerhofCourt.ts';
import { loopTrees } from '../../../shared/rondelaanLoop.ts';
import rosePlots from '../../../shared/rozenCourt.json' with { type: 'json' };
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { clearPath } from '../../../shared/game.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import yards from '../../../shared/korbeekYards.json' with { type: 'json' };
import gardens from '../../../shared/oudebaan.json' with { type: 'json' };
import { oudebaanSurface, gardenTrees } from '../../../shared/oudebaan.ts';
import { gardenGround, gardenModels } from '../../../web/src/engine/oudebaan.ts';
import type { StreetRoute } from '../../../web/src/game/routes.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();
it('keeps the roads around the gardens open and the fence, hedges and outbuildings solid', () => {
  const streets: StreetRoute[] = JSON.parse(
    gunzipSync(readFileSync('cities/leuven/static/game/streets.json.gz')).toString(),
  );
  let length = 0;
  for (const [, , name, points] of streets) {
    if (!['Oudebaan', 'Bierbeekstraat', 'Vengerstraat'].includes(name)) continue;
    for (let j = 1; j < points.length; j++) {
      const [x, z] = points[j - 1],
        [a, b] = points[j];
      if (Math.max(x, a) < 3895 || Math.min(x, a) > 4382 || Math.min(z, b) < 2004 || Math.max(z, b) > 2185) continue;
      expect(clearPath(nav, { x, z }, { x: a, z: b }), name + ' at ' + x).toBe(true);
      length += Math.hypot(a - x, b - z);
    }
  }
  expect(length).toBeGreaterThan(1100);
  for (const [, x, z, a, b] of [...gardens.edges, ...yards.edges]) {
    expect(nav.positionOpen({ x: (x + a) / 2, z: (z + b) / 2 })).toBe(false);
  }
  for (const [x, z] of gardens.sheds) expect(nav.positionOpen({ x, z })).toBe(false);
  expect(clearPath(nav, { x: 4256, z: 2017 }, { x: 4256, z: 2080 })).toBe(true);
  expect(oudebaanSurface(4256, 2040)).toBe('grass');
  expect(oudebaanSurface(4057, 2060)).toBe('path');
  expect(oudebaanSurface(4103, 2130)).toBe('path');
  expect(oudebaanSurface(4256, 2017)).toBe('street');
});

it('roots each crown once on a planted plot with a matching trunk obstacle', () => {
  const sites = new Set<string>();
  for (const cz of [1500, 2500])
    for (const cx of [3500, 4500]) {
      const t = gardenTrees(new Int16Array(0), cx, cz, () => 48);
      for (let i = 0; i < t.length; i += 4) {
        const x = cx + t[i] / 16,
          z = cz + t[i + 2] / 16;
        expect(oudebaanSurface(x, z)).toBe('grass');
        expect(nav.positionOpen({ x, z })).toBe(false);
        expect(t[i + 1]).toBe(48 * 16);
        expect(sites.has(x + ',' + z)).toBe(false);
        sites.add(x + ',' + z);
      }
    }
  expect(sites.size).toBe(522 + yards.trees.length + rosePlots.trees.length + loopTrees.length + accessTrees.length);
});
const dir = tilesDir();
it.runIf(tilesCity() === 'leuven' && existsSync(join(dir, 'g', '4_-3.bin.gz')))(
  'meets both sides of the tile seam on the actual terrain with upward facing ground',
  () => {
    const floor = readStreetGround(dir);
    for (const tx of [3, 4]) {
      const file = gunzipSync(readFileSync(join(dir, 'g', tx + '_-3.bin.gz')));
      const { s } = decodeTile(Uint8Array.from(file).buffer);
      const cx = tx * 1000 + 500;
      const { qp: p, qi: i } = gardenGround(s, cx, 2500)!;
      const k = 32767 / 16;
      let area = 0,
        edge = 0;
      for (let j = 0; j < i.length; j += 3) {
        const a = i[j] * 4,
          b = i[j + 1] * 4,
          c = i[j + 2] * 4;
        const normal = (p[b + 2] - p[a + 2]) * (p[c] - p[a]) - (p[b] - p[a]) * (p[c + 2] - p[a + 2]);
        area += (normal * k * k) / 2;
        expect(normal).toBeGreaterThanOrEqual(-1e-10);
      }
      for (let j = 0; j < p.length; j += 4) {
        const x = cx + p[j] * k,
          z = 2500 + p[j + 2] * k;
        if (Math.abs(x - 4000) < 0.002) {
          edge++;
          expect(Math.abs(p[j + 1] * k - floor(x, z))).toBeLessThan(0.003);
        }
      }
      expect(edge).toBeGreaterThan(10);
      expect(area).toBeGreaterThan(tx === 3 ? 4500 : 55000);
      const models = gardenModels(cx, 2500, floor);
      expect(models.i.every((j) => j < models.p.length / 4)).toBe(true);
      expect(models.blocks?.length).toBeGreaterThan(0);
    }
  },
);
