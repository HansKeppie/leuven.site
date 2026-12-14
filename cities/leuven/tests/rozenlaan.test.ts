import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { it, expect } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { rx, rz, rozenPole, cornerHouses } from '../../../shared/rozenlaan.ts';
import { cornerFront } from '../../../web/src/game/rozenlaan.ts';
import { playableGrid } from './playableGrid.ts';

const ways = [
  ['path', -22, -0.62, -15, -1.37, -7.37, -1.81, -5.27, -2.36, -3.93, -3.55, -3.13, -4.96, -2.92, -6.76, -4.03, -23],
  ['path', 11.32, -3, 8.48, -3.18, 7.37, -3.66, 6.04, -4.73, 5.51, -5.91, 5.08, -8.86, 4.04, -23],
  ['path', -22, 7.58, -12, 6.6, -5.28, 6.03, -4.87, 5.96, -2.48, 5.81, 11, 5.2],
  ['street', -22, 3.54, -8, 2.52, -2, 2.28, 0.97, 1.92, 0.17, -11, -0.04, -21],
  ['street', 11, 1.22, 5, 1.69, 2.17, 0.82, 1, -1.34, 0.4, -15.58, -0.08, -23],
] as const;
it('follows both Rozenlaan kerbs past the hedges, with a continuous road profile from each approach', () => {
  const nav = playableGrid();
  const dir = tilesDir();
  const h = tilesCity() === 'leuven' && existsSync(join(dir, 'height.bin.gz')) ? readStreetGround(dir) : undefined;
  let rise = 0;
  for (const [kind, ...p] of ways) {
    for (let j = 2; j < p.length; j += 2) {
      const u = p[j - 2],
        v = p[j - 1],
        du = p[j] - u,
        dv = p[j + 1] - v,
        n = Math.ceil(Math.hypot(du, dv) * 10);
      for (let i = 0; i <= n; i++) {
        const x = rx + u + (i * du) / n,
          z = rz + v + (i * dv) / n;
        expect(nav.positionOpen({ x, z })).toBe(true);
        expect(oudebaanSurface(x, z)).toBe(kind);
        if (h && i < n) rise = Math.max(rise, Math.abs(h(x, z) - h(x + du / n, z + dv / n)));
      }
    }
  }
  expect(rise).toBeLessThan(0.002);
  expect(nav.positionOpen(rozenPole)).toBe(false);
});
it('keeps the window panes clear of the masonry at both returns', () => {
  for (const house of cornerHouses) {
    const { body, glass } = cornerFront(house);
    body.computeBoundingBox();
    glass.computeBoundingBox();
    expect(glass.boundingBox!.max.z).toBeGreaterThan(0.3);
    expect(glass.boundingBox!.min.z).toBeLessThan(-5);
    expect(body.boundingBox!.max.y - house.eaves - house.rise).toBeCloseTo(0.78, 1);
    expect(body.attributes.position.array.every(Number.isFinite)).toBe(true);
    glass.dispose();
    body.dispose();
  }
});
