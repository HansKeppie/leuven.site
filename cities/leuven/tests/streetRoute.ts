import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { expect } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { korbeekRoads } from '../bake/roadMesh.ts';
import { playableGrid } from './playableGrid.ts';

export const nav = playableGrid();
const dir = tilesDir();
const floor = tilesCity() === 'leuven' && existsSync(join(dir, 'height.bin.gz')) ? readStreetGround(dir) : undefined;
// The measured routes include short, steeper triangles at the stream.
type Profile = { rise: number; peak: number };
let surface: ReturnType<typeof korbeekRoads> | undefined;
export function route(points: number[][], expected: 'path' | 'street', grade: number | Profile) {
  let length = 0,
    peak = 0,
    rise = 0;
  const mesh = floor && typeof grade !== 'number' ? (surface ??= korbeekRoads()) : undefined;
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
        if (typeof grade === 'number') expect(Math.abs(next - y)).toBeLessThan((grade * d) / n);
        if (mesh) {
          const drawn = mesh.elevation(u, v);
          expect(drawn, u + ',' + v).toBeDefined();
          expect(Math.abs(drawn! - next)).toBeLessThan(0.0001);
          peak = Math.max(peak, (Math.abs(next - y) * n) / d);
          rise += next - y;
        }
        y = next;
      }
    }
    length += d;
  }
  if (floor && typeof grade !== 'number') {
    expect(peak).toBeCloseTo(grade.peak, 4);
    expect(rise).toBeCloseTo(grade.rise, 4);
  }
  return length;
}
