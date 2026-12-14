import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { loopHouses, neighbourhoodRoofs } from '../../../shared/neighbourhoodRoofs.ts';
import { loopX, loopZ, loopEdges, loopLamps } from '../../../shared/rondelaanLoop.ts';
import { islandHouse } from '../../../web/src/game/rondelaan.ts';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { nav, route } from './streetRoute.ts';

const world = (coords: number[][]) => coords.map(([x, z]) => [loopX + x, loopZ + z]);
it('walks an entire Rondelaan circuit across four tiles and returns to the north side', () => {
  const length = route(
    world([
      [1.03, -20.27],
      [23, -17.9],
      [27.5, -17],
      [29, -14],
      [26.8, 12.9],
      [25, 19.5],
      [21, 22.55],
      [15, 23.5],
      [-5, 25.9],
      [-10, 24.8],
      [-14.3, 21.3],
      [-16.3, 15],
      [-13.55, -11.9],
      [-11.47, -17.3],
      [-7, -20.37],
      [-2.5, -20.9],
      [1.03, -20.27],
    ]),
    'street',
    0.045,
  );
  expect(length).toBeGreaterThan(155);
  for (const [x, z] of world(loopLamps)) expect(nav.positionOpen({ x, z })).toBe(false);
});
it('keeps the island hedges solid and stops both paved approaches short of the house', () => {
  for (const [, a, b, u, v] of loopEdges) {
    const x = (a + u) / 2,
      z = (b + v) / 2;
    expect(oudebaanSurface(x, z)).toBe('grass');
    expect(nav.positionOpen({ x, z })).toBe(false);
  }
  route(
    world([
      [17.39, 4.7],
      [24.6, 5.3],
    ]),
    'path',
    0.04,
  );
  route(
    world([
      [8.9, 21.41],
      [8.35, 15.2],
      [7.68, 13.3],
      [6.36, 12.06],
    ]),
    'path',
    0.04,
  );
  for (const [x, z] of world([
    [15.7, 4.7],
    [6.36, 10.81],
    [8.85, 12.51],
  ]))
    expect(nav.positionOpen({ x, z })).toBe(false);
  const house = islandHouse();
  for (const mesh of [house.body, house.glass]) {
    mesh.computeBoundingBox();
    expect(mesh.boundingBox!.max.y).toBeLessThan(3.5);
    expect(mesh.boundingBox!.min.z).toBeLessThan(-5);
    mesh.dispose();
  }
});
const dir = tilesDir();
for (const [tx, ty, numbers] of [
  [3, -2, [1, 6, 8, 10, 12]],
  [4, -2, [2, 4]],
  [3, -3, [14, 16]],
] as const)
  for (const kind of ['b', 'm']) {
    const file = join(dir, kind, tx + '_' + ty + '.bin.gz');
    it.runIf(tilesCity() === 'leuven' && existsSync(file))(
      'fits only the surveyed Rondelaan peaks in ' + kind + '/' + tx + '_' + ty,
      () => {
        const cx = (tx + 0.5) * 1000,
          cz = -(ty + 0.5) * 1000;
        const bytes = Uint8Array.from(gunzipSync(readFileSync(file))).buffer;
        const s = decodeTile(bytes, kind === 'b').s;
        if (kind === 'm') neighbourhoodRoofs(s, cx, cz);
        const raw = decodeTile(bytes).s;
        for (const number of numbers) {
          const h = loopHouses.find((h) => h.number === number)!;
          const [u, v] = kind === 'm' && h.medium ? h.medium : [h.x, h.z];
          const start = raw.p.findIndex(
            (value: number, j: number) =>
              j % 4 === 0 &&
              value === (loopX + u - cx) * 16 &&
              raw.p[j + 2] === (loopZ + v - cz) * 16 &&
              raw.a[j + 1] === h.key,
          );
          expect(start).toBeGreaterThanOrEqual(0);
          const count = kind === 'm' ? 12 : (h.vertices ?? (number === 1 ? 18 : 10));
          let top = -Infinity;
          for (let i = 0; i < count; i++) {
            const j = start + i * 4;
            expect(s.a[j + 2]).toBe(Math.round(h.eaves));
            top = Math.max(top, s.p[j + 1] / 16);
          }
          if (kind === 'm') expect(top).toBeCloseTo(h.base + h.eaves + 0.44 * (h.peak - h.eaves), 1);
          else if (number === 1) {
            expect(top).toBe(h.base + h.eaves);
            expect(s.p.length - raw.p.length).toBe(40);
            expect(s.i.length - raw.i.length).toBe(24);
            for (let j = s.i.length - 36; j < s.i.length; j += 3) {
              const [a, b, c] = [s.i[j] * 4, s.i[j + 1] * 4, s.i[j + 2] * 4],
                p = s.p;
              const normal = (p[b + 2] - p[a + 2]) * (p[c] - p[a]) - (p[b] - p[a]) * (p[c + 2] - p[a + 2]);
              expect(normal).toBeGreaterThan(0);
              top = Math.max(top, p[a + 1] / 16, p[b + 1] / 16, p[c + 1] / 16);
            }
            expect(top).toBe(h.base + h.peak);
          } else expect(top).toBe(h.base + h.peak);
        }
      },
    );
  }
