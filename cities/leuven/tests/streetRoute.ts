import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { expect } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { playableGrid } from './playableGrid.ts';

export const nav = playableGrid();
const dir = tilesDir();
const floor = tilesCity() === 'leuven' && existsSync(join(dir, 'height.bin.gz')) ? readStreetGround(dir) : undefined;
export function route(points: number[][], expected: 'path' | 'street', maxSlope: number) {
  let length = 0;
  for (let j = 1; j < points.length; j++) {
    const [a, b] = points[j - 1],
      [x, z] = points[j],
      d = Math.hypot(x - a, z - b),
      n = Math.ceil(d / 0.2);
    let y = floor?.(a, b);
    for (let k = 0; k <= n; k++) {
      const u = a + ((x - a) * k) / n,
        v = b + ((z - b) * k) / n;
      expect(nav.positionOpen({ x: u, z: v }), u + ',' + v).toBe(true);
      expect(oudebaanSurface(u, v), u + ',' + v).toBe(expected);
      if (floor && y !== undefined) {
        const next = floor(u, v);
        expect(Math.abs(next - y)).toBeLessThan((maxSlope * d) / n);
        y = next;
      }
    }
    length += d;
  }
  return length;
}
