import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { decodeHeight, decodeTile } from '../../../web/src/engine/codec.ts';
import { STREET_EYE_HEIGHT, WalkGrid } from '../../../shared/game.ts';
import { readWalkGrid } from '../../../server/src/game/walkGrid.ts';
import { drapeOverlay } from '../../../web/src/engine/drapeOverlay.ts';

const dir = tilesDir();
describe.skipIf(!existsSync(join(dir, 'meta.json')) || tilesCity() !== 'leuven')('Leuven geometry', () => {
  it('keeps runners on the street side of facades inside coarse walk cells', () => {
    const path = join(dir, 'game-nav.json');
    const withClearance = readWalkGrid(path);
    const data = JSON.parse(readFileSync(path, 'utf8'));
    const coarse = new WalkGrid(data, Buffer.from(data.bits, 'base64'));
    for (const [x, z, dx, dz, wall, axis] of [
      [-78.56263, 156.73001, 0, 4, 158.61177, 'z'],
      [276.93737, -11.26999, 4, 0, 278.8675, 'x'],
      [-192.56263, 432.73001, 4, 0, -190.6425, 'x'],
    ] as const) {
      const old = { x, z }, current = { x, z };
      coarse.move(old, dx, dz);
      withClearance.move(current, dx, dz);
      expect(old[axis]).toBeGreaterThan(wall);
      expect(wall - current[axis]).toBeGreaterThan(STREET_EYE_HEIGHT * .15);
    }
  });
  it('aligns the road and pavement with the underlying terrain triangles', () => {
    // Include the two central tiles that
    // previously drew overlays up to 20 cm above or 11 cm below the surface.
    const height = (
      coords: ArrayLike<number>, indices: ArrayLike<number>, x: number, z: number,
      scale: number, filter: (v: number) => boolean,
    ) => {
      for (let i = 0; i < indices.length; i += 3) {
        const a = indices[i] * 4, b = indices[i + 1] * 4, c = indices[i + 2] * 4;
        if (!filter(a)) continue;
        const ax = coords[a] * scale, az = coords[a + 2] * scale;
        const bx = coords[b] * scale - ax, bz = coords[b + 2] * scale - az;
        const cx = coords[c] * scale - ax, cz = coords[c + 2] * scale - az;
        const det = bx * cz - bz * cx;
        if (Math.abs(det) < .001) continue;
        const u = ((x - ax) * cz - (z - az) * cx) / det;
        const v = (bx * (z - az) - bz * (x - ax)) / det;
        if (u >= 0 && v >= 0 && u + v <= 1)
          return scale * (coords[a + 1] * (1 - u - v) + coords[b + 1] * u + coords[c + 1] * v) / 16;
      }
      return NaN;
    };
    // The street slopes west of no. 25. A separately interpolated road
    // fell below the paving here and north of the bend at Vengerstraat.
    for (const [tx, ty, worldX, worldZ] of [
      [-1, -1, -71.75, 180.75], [0, -1, 262, 33.75],
      [4, -3, 4200.1, 2019.38], [4, -3, 4176, 2021.04], [4, -3, 4131.6, 2024.07],
      [4, -3, 4000.1, 2044.47], [3, -3, 3999.9, 2044.55], [3, -3, 3946, 2073.8],
    ]) {
      const archive = gunzipSync(readFileSync(join(dir, `g/${tx}_${ty}.bin.gz`)));
      const { s } = decodeTile(Uint8Array.from(archive).buffer);
      const overlay = drapeOverlay(s)!;
      const x = 16 * (worldX - (tx * 1000 + 500)), z = 16 * (worldZ + ty * 1000 + 500);
      const ground = height(s.bp, s.bi, x, z, 1, (a) => s.ba[a] === 0);
      const pavement = (material: number) => ty === -3 ? material === 30 : material === 17 || (material >= 27 && material <= 32);
      const matched = height(overlay.qp, overlay.qi, x, z, 32767, (a) => pavement(overlay.qa[a]));
      expect(matched).toBeCloseTo(ground, 4);
    }
  });
  it('uses the surveyed street elevations across the three erroneous terrain overview patches', () => {
    const meta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8'));
    const bytes = gunzipSync(readFileSync(join(dir, 'height.bin.gz')));
    const heights = decodeHeight(Uint8Array.from(bytes).buffer, meta.gw, meta.gh);
    // Each probe is a grid vertex. Heights are metres above the Flemish datum.
    for (const [x, z, surveyed] of [
      [875, 156.25, 35], [625, 968.75, 41], [31.25, 718.75, 39],
      [4812.5, 1000, 104], // Genuine high ground east of the centre.
    ]) {
      const col = (x - meta.gx0) / meta.cell;
      const row = (-z - meta.gn0) / meta.cell;
      expect(Math.abs(heights[row * meta.gw + col] / 16 - surveyed)).toBeLessThan(2);
    }
  });
  it('keeps both civic landmarks selectable on opposite sides of the Grote Markt', () => {
    const bytes = gunzipSync(readFileSync(join(dir, 'b/0_-1.bin.gz')));
    const {head, s} = decodeTile(Uint8Array.from(bytes).buffer);
    const buildings = new Map<string, {z: number, height: number}>();
    for (let k = 0; k < s.info.length; k += 7) {
      buildings.set(head.names[s.info[k+6]], {
        z: 500 - (s.info[k+1] + s.info[k+3]) / 8,
        height: (s.info[k+5] - s.info[k+4]) / 4,
      });
    }
    const church = buildings.get('Sint-Pieterskerk')!;
    const hall = buildings.get('Stadhuis van Leuven')!;
    expect(church.z).toBeLessThan(74);
    expect(hall.z).toBeGreaterThan(74);
    // The survey resolves the church spire and Town Hall pinnacles.
    // The worldwide-only fallback uses reported massing instead.
    if (existsSync(join(dir, 'sources.json'))) {
      const survey = JSON.parse(readFileSync(join(dir, 'sources.json'), 'utf8'))
        .some((r: {file?: string}) => r.file === 'centre-dsm.tif');
      if (survey) {
        expect(church.height).toBeGreaterThan(50);
        expect(hall.height).toBeGreaterThan(35);
      }
    }
  });
  it('includes both market squares in place search', () => {
    const places = JSON.parse(readFileSync(join(dir, 'places.json'), 'utf8')).places;
    expect(places.map((p: {n:string}) => p.n)).toEqual(expect.arrayContaining(['Grote Markt', 'Oude Markt']));
  });
});
