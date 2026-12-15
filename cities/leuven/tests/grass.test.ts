import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readWalkGrid } from '../../../server/src/game/walkGrid.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { decodeFooting, footingAt } from '../../../shared/streetGround.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';

const dir = tilesDir();
describe.skipIf(!existsSync(join(dir, 'meta.json')) || tilesCity() !== 'leuven')('Rector De Somerplein walking surface', () => {
  it('allows players to cross ordinary turf but blocks the raised planting beds', () => {
    const nav = readWalkGrid(join(dir, 'game-nav.json'));
    const footing = decodeFooting(Uint8Array.from(gunzipSync(readFileSync(join(dir, 'footing.bin.gz')))).buffer);
    expect(footingAt(footing, 163, 53)).toBe('grass');
    expect(nav.positionOpen({ x: 163, z: 53 })).toBe(false);
    const runner = { x: -169, z: 475 };
    for (const x of [-169, -166, -163]) {
      expect(footingAt(footing, x, runner.z)).toBe('grass');
      nav.move(runner, x - runner.x, 0);
      expect(runner.x).toBeCloseTo(x, 5);
    }
  });

  it('follows the stair flight and ramp to the street around the end of the parapet', () => {
    const nav = readWalkGrid(join(dir, 'game-nav.json'));
    const ground = readStreetGround(dir);
    const route = [[157.93, 49.4], [157.67, 60.18], [157.73, 62.08], [168.42, 59.27], [192.68, 52.91],
      [202.8, 51.4], [203.2, 54.1], [201.5, 55.8], [171.5, 63.4], [163, 67]];
    const runner = { x: route[0][0], z: route[0][1] };
    for (const [x, z] of [...route, ...route.slice(0, -1).reverse()]) {
      nav.move(runner, x - runner.x, z - runner.z);
      expect(runner.x).toBeCloseTo(x, 5);
      expect(runner.z).toBeCloseTo(z, 5);
    }
    expect(nav.positionOpen({ x: 193.091, z: 54.855 })).toBe(false);
    // The local floor follows the very same quantized treads and ramp as the model.
    expect(ground(158.44, 52)).toBe(28.1875);
    expect(ground(158.44, 61.25)).toBeCloseTo(25.717, 3);
    expect(ground(149.44, 63.73)).toBeCloseTo(25.17, 3);
    expect(ground(192.68, 52.91)).toBeCloseTo(28.256, 1);
  });

  it('joins the south-side pavement to the street by the bicycle', () => {
    const nav = readWalkGrid(join(dir, 'game-nav.json'));
    for (const x of [161.44, 162.94, 164.44]) {
      const runner = { x, z: 66.73 };
      nav.move(runner, 0, 13);
      expect(runner.z).toBeCloseTo(79.73, 5);
      nav.move(runner, 0, -13);
      expect(runner.z).toBeCloseTo(66.73, 5);
    }
  });

  it('keeps the fountain, walls and river solid while preserving the bridge crossing', () => {
    const nav = readWalkGrid(join(dir, 'game-nav.json'));
    expect(nav.positionOpen({ x: 126.7, z: 55.55 })).toBe(false); // Fountain west of the grass.
    expect(nav.positionOpen({ x: 126.94, z: 57.27 })).toBe(false); // Outer rim, beyond the water.
    expect(nav.positionOpen({ x: 126.94, z: 58 })).toBe(true);
    expect(nav.positionOpen({ x: 157, z: 36 })).toBe(false); // Facade north of the square.
    expect(nav.positionOpen({ x: -148, z: -8 })).toBe(true); // Paved area over the Dijle at Lei.
    expect(nav.positionOpen({ x: -138, z: -28 })).toBe(false); // Open water north of Lei.
    expect(nav.positionOpen({ x: -152, z: 8 })).toBe(false); // Channel between the buildings.
    const runner = { x: -153, z: .28 };
    nav.move(runner, 9, 0);
    expect(runner.x).toBeCloseTo(-144, 5);
  });

  it('draws a rim and water over the blocked fountain footprint', () => {
    const tile = gunzipSync(readFileSync(join(dir, 'g/0_-1.bin.gz')));
    const { s } = decodeTile(Uint8Array.from(tile).buffer);
    const heights = (vertices: Int16Array) => {
      const levels: number[] = [];
      for (let i = 0; i < vertices.length; i += 4) {
        const x = 500 + vertices[i] / 16;
        const z = 500 + vertices[i + 2] / 16;
        if (Math.hypot(x - 126.78, z - 55.59) <= 1.8) levels.push(vertices[i + 1] / 16);
      }
      return levels;
    };
    const rim = heights(s.sp), water = heights(s.wp);
    expect(rim.length).toBeGreaterThan(18);
    expect(water.length).toBeGreaterThan(12);
    expect(Math.max(...rim) - Math.max(...water)).toBeCloseTo(.0625, 3);
  });

  it('keeps the underground bicycle park marker out of the street fixtures', () => {
    const fixtures = JSON.parse(readFileSync(join(dir, 'street-props.json'), 'utf8')) as [string, number, number, number][];
    expect(fixtures.some(([kind]) => kind === 'bike')).toBe(true);
    expect(fixtures.some(([kind, x, z]) => kind === 'bike' && Math.hypot(x - 162.79, z - 66.9) < .1)).toBe(false);
  });
});
