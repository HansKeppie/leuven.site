import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { it, expect } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { bx, bz, crossingPhase, crossingRoom, posts } from '../../../shared/bierbeekstraat.ts';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { playableGrid } from './playableGrid.ts';

const runs = [
  // from the two Oudebaan footways
  [
    -22, 103.53, -7, 101.75, -3, 100.45, -0.58, 98.33, 1.95, 94.82, 2.7, 91.1, 3.14, 86, 3.54, 60, 4.14, 46.6, 4.23,
    38.2, 3, 33.36, 2.88, 31.25, 2.52, 30.9, 0.61, 29.47, -9, 25.9, -16.3, 23.58,
  ],
  [-21, 111.85, -6, 109.32, -3, 110, -0.2, 111.86, 1.47, 114.3, 1.88, 117.44, 1.62, 125],
  // East
  [
    9.28, 124, 10.05, 98, 10.35, 91, 11, 69, 11.63, 46.6, 11.88, 40.5, 12.36, 38.57, 14.22, 36.64, 17, 35.65, 20, 36.03,
    28, 38.99,
  ],
  // zebras
  [2.78, 90.13, 10.23, 90.43],
  [1.73, 96.8, 1, 113.78],
  [-15.55, 24, -10.65, 10.92, -7.42, 11.46, -3, 13.43, 10.84, 18.55, 27.7, 24.33, 22.53, 37.4],
  [4, 33.46, 12.73, 36.92],
  // north of N3
  [-9, 11.17, -3.87, 12.11, -1.69, 9.95, -0.25, 9.28, 2.48, 5.25, 3.43, -8],
  [18.2, 21.3, 11.66, 19.48, 10.62, 15.29, 11.2, -7],
];
const nav = playableGrid();
it('lets walkers follow both returns, all four approaches and the six crossings past the poles', () => {
  const dir = tilesDir();
  const floor = tilesCity() === 'leuven' && existsSync(join(dir, 'height.bin.gz')) ? readStreetGround(dir) : undefined;
  let rise = 0;
  const closed: number[][] = [];
  for (const [j, line] of runs.entries()) {
    for (let k = 2; k < line.length; k += 2) {
      const u = line[k - 2],
        v = line[k - 1],
        du = line[k] - u,
        dv = line[k + 1] - v,
        steps = Math.ceil(Math.hypot(du, dv) * 10);
      for (let i = 0; i <= steps; i++) {
        const x = bx + u + (du * i) / steps,
          z = bz + v + (dv * i) / steps;
        if (!nav.positionOpen({ x, z }) || ((j < 3 || j >= 7) && oudebaanSurface(x, z) !== 'path'))
          closed.push([j, x, z]);
        if (floor) rise = Math.max(rise, Math.abs(floor(x, z) - floor(x + du / steps, z + dv / steps)));
      }
    }
  }
  expect(closed).toEqual([]);
  expect(rise).toBeLessThan(0.015);
  for (const [x, z] of posts) expect(nav.positionOpen({ x: bx + x, z: bz + z })).toBe(false);
  // Keep the houses solid even where a street and a wall share a grid cell.
  for (const x of [4361, 4373]) expect(nav.positionOpen({ x, z: 1965 })).toBe(false);
});
it('gives pedestrians their own phase and clears the junction before changing approaches', () => {
  for (let t = 0; t < 120; t++) {
    const lit = Object.values(crossingPhase(t)).filter((c) => c !== 'red');
    expect(lit.length).toBeLessThanOrEqual(1);
  }
  expect(crossingPhase(49)).toEqual({ walk: 'green', main: 'red', side: 'red' });
  for (const [x, z, dx, dz, green] of [
    [4340, 1915, 0.938, 0.347, 10],
    [4392, 1934, -0.938, -0.347, 10],
    [4367, 1900, 0, 1, 33],
    [4367, 1952, 0, -1, 33],
  ]) {
    expect(crossingRoom(x, z, dx, dz, 'driving', 50)).toBeLessThan(6);
    expect(crossingRoom(x, z, dx, dz, 'driving', green)).toBe(Infinity);
    expect(crossingRoom(x, z, -dx, -dz, 'driving', 50)).toBe(Infinity);
  }
  expect(crossingRoom(4367, 1937, 0, -1, 'driving', 50)).toBe(Infinity);
  expect(crossingRoom(4340, 1915, 0.938, 0.347, 'walking', 50)).toBe(Infinity);
});
