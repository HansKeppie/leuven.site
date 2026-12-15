import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { districts, terrainSurvey } from '../bake/terrainSurvey.ts';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { decodeHeight } from '../../../shared/tileCodec.ts';
import { Path, type BusRoute } from '../../../web/src/game/routes.ts';
import { streetRoute } from '../../../web/src/game/busTrip.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { sampleStreetTerrain, terrainCell } from '../../../shared/streetGround.ts';
import grid from '../../../shared/leuvenTerrain.json' with { type: 'json' };

const check = tilesCity() === 'leuven' ? terrainSurvey() : undefined;
it.runIf(check !== undefined).each(districts)('matches the land, shores and tile edges in the %s district', (district) => {
  const tiles = check!(district);
  expect(tiles.length).toBe(district === 'north' || district === 'south' ? 48 : 16);
  let largestOriginal = 0, cut = 0, shore = 0, water = 0, border = 0;
  for (const tile of tiles) {
    const id = tile.tx + '_' + tile.ty;
    for (const field of ['land', 'irregular', 'shoreError', 'waterError', 'borderError', 'seamError'] as const)
      expect(tile[field], id + ' ' + field).toBeLessThan(0.0001);
    expect(tile.seams + tile.border, id).toBe(128);
    largestOriginal = Math.max(largestOriginal, tile.original);
    cut += tile.cut;
    shore += tile.shore;
    water += tile.water;
    border += tile.border;
  }
  expect(largestOriginal).toBeGreaterThan(0.1);
  expect(cut).toBeGreaterThan(0);
  expect(shore).toBeGreaterThan(0);
  expect(water).toBeGreaterThan(0);
  expect(border).toBe(district === 'centre' ? 0 : district === 'north' || district === 'south' ? 640 : 128);
  if (district === 'centre') expect(tiles.reduce((sum, tile) => sum + tile.sluis, 0)).toBe(2);
});

it('packs each cut cell once and leaves the cells without land unassigned', () => {
  const totals = [0, 0, 0, 0];
  for (let k = 0; k < (grid.gw - 1) * (grid.gh - 1); k++) totals[terrainCell(k)]++;
  expect(totals).toEqual([608, 130900, 8421, 7527]);
  expect(totals[3]).toBe(Object.keys(grid.banks).length);
});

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
      // Inspect gaps over water separately in terrain-survey.mjs.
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
