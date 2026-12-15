import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { decodeTile, decodeHeight } from '../../../shared/tileCodec.ts';
import { sampleStreetTerrain } from '../../../shared/streetGround.ts';
import grid from '../../../shared/leuvenTerrain.json' with { type: 'json' };

it.runIf(tilesCity() === 'leuven')(
  'matches every surveyed land triangle on Philipslaan, Oudebaan, Vengerstraat, De Bruul and the Loosbeek banks',
  () => {
    const dir = tilesDir();
    const meta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8'));
    const read = (name: string) => Uint8Array.from(gunzipSync(readFileSync(join(dir, name + '.bin.gz')))).buffer;
    const data = Float32Array.from(decodeHeight(read('height'), meta.gw, meta.gh), (h) => h / 16);
    const cells = new Map<number, number>(),
      tiles = new Set<string>();
    for (const [start, end, code] of grid.codes)
      for (let k = start; k <= end; k++) {
        const x = grid.gx0 + ((k % (grid.gw - 1)) + 0.5) * grid.cell;
        const n = grid.gn0 + (Math.floor(k / (grid.gw - 1)) + 0.5) * grid.cell;
        tiles.add(Math.floor(x / meta.tile) + '_' + Math.floor(n / meta.tile));
        cells.set(k, code);
      }
    const samples = new Map<number, number>();
    const original = { ...meta, city: undefined };
    let worst = 0,
      previous = 0;
    for (const tile of tiles) {
      const [tx, ty] = tile.split('_').map(Number);
      const {
        s: { bp: p, bi: i, ba: a },
      } = decodeTile(read('g/' + tile));
      for (let j = 0; j < i.length; j += 3) {
        const u = i[j] * 4,
          v = i[j + 1] * 4,
          w = i[j + 2] * 4;
        if (a[u] !== 0) continue;
        if ((p[v] - p[u]) * (p[w + 2] - p[u + 2]) === (p[w] - p[u]) * (p[v + 2] - p[u + 2])) continue;
        const x = (tx + 0.5) * meta.tile + (p[u] + p[v] + p[w]) / 48;
        const n = (ty + 0.5) * meta.tile - (p[u + 2] + p[v + 2] + p[w + 2]) / 48;
        const k = Math.floor((n - meta.gn0) / meta.cell) * (meta.gw - 1) + Math.floor((x - meta.gx0) / meta.cell);
        if (!cells.has(k)) continue;
        const h = (p[u + 1] + p[v + 1] + p[w + 1]) / 48;
        samples.set(k, (samples.get(k) ?? 0) + 1);
        worst = Math.max(worst, Math.abs(sampleStreetTerrain(meta, data, x, -n) - h));
        previous = Math.max(previous, Math.abs(sampleStreetTerrain(original, data, x, -n) - h));
      }
    }
    expect(samples.size).toEqual(cells.size);
    let bankFaces = 0;
    for (const [k, n] of samples) {
      if (cells.get(k) === 3) bankFaces += n;
      else expect(n).toBe(2);
    }
    expect(bankFaces).toBe(grid.banks.length);
    expect(bankFaces).toBeGreaterThan(0);
    expect(previous).toBeGreaterThan(0.1);
    expect(worst).toBeLessThan(0.0001);
  },
);

it('does not extend the land over open water on either side of the Loosbeek culvert', () => {
  const values = new Float32Array(grid.gw * grid.gh).fill(-1);
  const height = (x: number, z: number, city = 'leuven') => sampleStreetTerrain({ ...grid, city }, values, x, z);
  for (const [x, z] of [
    [4310, 2352],
    [4316, 2350.4],
    [4336, 2348],
  ])
    expect(height(x, z)).toBeCloseTo(-1, 6);
  for (const [x, z] of [
    [4316, 2346],
    [4322.94, 2351],
    [4336, 2354],
  ]) {
    expect(height(x, z)).toBeGreaterThan(37);
    expect(height(x, z, 'other')).toBeCloseTo(-1, 6);
  }
});
