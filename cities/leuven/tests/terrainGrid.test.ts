import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { Ray, Vector3 } from 'three';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { decodeTile, decodeHeight } from '../../../shared/tileCodec.ts';
import { Path, type BusRoute } from '../../../web/src/game/routes.ts';
import { streetRoute } from '../../../web/src/game/busTrip.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { sampleStreetTerrain } from '../../../shared/streetGround.ts';
import grid from '../../../shared/leuvenTerrain.json' with { type: 'json' };

it.runIf(tilesCity() === 'leuven')(
  'matches every surveyed land triangle along the bus routes, streets and river banks',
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
    const banks: number[][] = [];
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
        if (cells.get(k) === 3) {
          const face: number[] = [];
          for (const q of [u, v, w])
            face.push((tx + 0.5) * meta.tile + p[q] / 16, p[q + 1] / 16, -(ty + 0.5) * meta.tile + p[q + 2] / 16);
          banks.push(face);
        } else worst = Math.max(worst, Math.abs(sampleStreetTerrain(meta, data, x, -n) - h));
        previous = Math.max(previous, Math.abs(sampleStreetTerrain(original, data, x, -n) - h));
      }
    }
    // Packing the river edge in sixteenths folds a few long triangles
    // over a neighbour. The visible land is the first face hit from above.
    // Cast against the actual tile, independently of the baked lookup.
    const ray = new Ray(new Vector3(), new Vector3(0, -1, 0));
    const triangles = banks.map((face) => [0, 3, 6].map((i) => new Vector3().fromArray(face, i)));
    let coveredAtSluis = 0;
    for (const [a, b, c] of triangles) {
      const x = (a.x + b.x + c.x) / 3,
        z = (a.z + b.z + c.z) / 3;
      ray.origin.set(x, 500, z);
      let surface = -Infinity;
      for (const [s, t, u] of triangles) {
        const point = ray.intersectTriangle(s, t, u, false, new Vector3());
        if (point) surface = Math.max(surface, point.y);
      }
      // Keep the original Sluispark check when adding other folded banks.
      if (surface > (a.y + b.y + c.y) / 3 + 0.0001 && x > -115 && x < -80 && z > -770 && z < -710)
        coveredAtSluis++;
      worst = Math.max(worst, Math.abs(sampleStreetTerrain(meta, data, x, z) - surface));
    }
    expect(coveredAtSluis).toBe(2);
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

it.runIf(tilesCity() === 'leuven')('matches the drawn land at one metre intervals along every bus lane', () => {
  const dir = tilesDir();
  const meta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8'));
  const bytes = Uint8Array.from(gunzipSync(readFileSync(join(dir, 'height.bin.gz')))).buffer;
  const data = Float32Array.from(decodeHeight(bytes, meta.gw, meta.gh), (h) => h / 16);
  const routes: BusRoute[] = JSON.parse(readFileSync('cities/leuven/static/game/buses.json', 'utf8'));
  const ground = terrainMesh();
  for (const route of routes.map(streetRoute)) {
    const path = new Path(route.points);
    let land = 0, worst = 0;
    for (let d = 0; d <= path.length; d++) {
      const { x, z } = path.at(d, 1.42);
      const y = ground(x, z);
      // The deck, not the terrain grid, spans the river.
      if (y === undefined) continue;
      land++;
      worst = Math.max(worst, Math.abs(sampleStreetTerrain(meta, data, x, z) - y));
    }
    expect(land, route.destination).toBeGreaterThan(0.98 * path.length);
    expect(worst, route.destination).toBeLessThan(0.0001);
  }
});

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
