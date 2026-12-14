import { expect, it } from 'vitest';
import { route, nav } from './streetRoute.ts';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import {
  accessHomes,
  accessLamps,
  screenWalls,
  landings,
  courtX,
  courtZ,
  courtEnd,
} from '../../../shared/vengerhofCourt.ts';
import { accessFront } from '../../../web/src/game/vengerhofCourt.ts';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';

const world = (coords: number[][]) => coords.map(([x, z]) => [courtX + x, courtZ + z]);
it('walks from Oudebaan past both sides of the raised island to the end of Vengerhof', () => {
  route(
    world([
      [-3.85, 62],
      [-2.2, 45],
      [-0.83, 33],
      [1.5, 12],
      [3, -4.5],
      [0.5, -8.6],
      [-1.85, -13.6],
      [-0.74, -17.85],
      [2, -20.4],
      [5, -21.6],
      [8.65, -19.7],
      [10.23, -15.86],
      [9.46, -11.72],
      [6.36, -8.14],
      [3, -4.5],
    ]),
    'street',
    0.035,
  );
  const distance = route(world([[5, -21.6], [7.31, -48.55], courtEnd]), 'street', 0.035);
  expect(distance).toBeGreaterThan(66);
  route(
    world([
      [7.31, -48.55],
      [-23, -51.44],
    ]),
    'street',
    0.035,
  );
  expect(oudebaanSurface(courtX + 51, courtZ - 44)).toBe('path');
  expect(oudebaanSurface(courtX + 4, courtZ - 14)).toBe('grass');
  expect(nav.positionOpen({ x: courtX + 4.1, z: courtZ - 14.58 })).toBe(false);
  for (const [x, z] of world(accessLamps)) expect(nav.positionOpen({ x, z })).toBe(false);
  for (const [x, z, u, v] of screenWalls) expect(nav.positionOpen({ x: (x + u) / 2, z: (z + v) / 2 })).toBe(false);
});
it('walks paved approaches to all five houses and keeps their walls solid', () => {
  for (const r of [
    [
      [3.92, 34.21],
      [9.68, 34.83],
    ],
    [
      [-2.44, 15.77],
      [-5.28, 15.48],
    ],
    [
      [4.46, 15.59],
      [10.65, 16.21],
    ],
    [
      [10.23, -6.11],
      [12.59, -5.07],
      [17.44, -4],
    ],
    [
      [0.24, -23.46],
      [-4.27, -26.55],
      [-3.97, -28.37],
    ],
  ])
    route(world(r), 'path', 0.038);
  for (const p of landings) {
    const at = (d: number) => ({ x: p.x - p.s * d, z: p.z + p.c * d });
    expect(nav.positionOpen(at(-0.3))).toBe(false);
    expect(nav.positionOpen(at(1.05))).toBe(true);
    const { x, z } = at(1.05);
    expect(oudebaanSurface(x, z)).toBe('path');
  }
  for (const h of accessHomes) {
    const f = accessFront(h);
    for (const g of [f.body, f.glass]) {
      g.computeBoundingBox();
      expect(g.boundingBox!.max.y).toBeLessThanOrEqual(h.eaves + 0.05);
      expect(g.attributes.position.array.every(Number.isFinite)).toBe(true);
      g.dispose();
    }
  }
});
const dir = tilesDir();
for (const ty of [-2, -3]) {
  const file = join(dir, 'b', '3_' + ty + '.bin.gz');
  it.runIf(tilesCity() === 'leuven' && existsSync(file))(
    'fits the roof heights and wall planes of Vengerhof on 3_' + ty,
    () => {
      const bytes = Uint8Array.from(gunzipSync(readFileSync(file))).buffer;
      const { p, a } = decodeTile(bytes, true).s;
      const cz = -(ty + 0.5) * 1000;
      for (const h of accessHomes.filter((h) => (ty === -2 ? h.number === 7 : h.number !== 7))) {
        const j = p.findIndex(
          (v: number, i: number) =>
            i % 4 === 0 && v === (courtX + h.x - 3500) * 16 && p[i + 2] === (courtZ + h.z - cz) * 16 && p[i + 3] < 0,
        );
        expect(j).toBeGreaterThanOrEqual(0);
        expect(a[j + 2]).toBe(Math.round(h.eaves));
        expect(p[j + 17] / 16).toBe(h.base + h.eaves);
        expect(p[j + 33] / 16).toBe(h.base + h.peak);
        expect(p[j + 37] / 16).toBe(h.base + h.peak);
      }
    },
  );
}
