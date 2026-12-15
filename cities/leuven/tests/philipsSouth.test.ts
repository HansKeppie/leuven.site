import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { alongPhilips, localPhilips, southHomes, southRoofs } from '../../../shared/philipsSouth.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { packedMesh, tracePackedMesh } from '../../../shared/packedMesh.ts';
import { clearPath } from '../../../shared/game.ts';
import { philipsFront } from '../../../web/src/game/philipsFront.ts';
import { playableGrid } from './playableGrid.ts';

it('keeps every landing accessible without letting players through the doors', () => {
  const nav = playableGrid();
  expect(southHomes).toHaveLength(35);
  expect(southHomes.filter((h) => h.garage)).toHaveLength(29);
  for (const h of southHomes) {
    const door = h.point(h.door, 1.3);
    const { v } = localPhilips(door.x, door.z);
    const start = alongPhilips((h.number % 2 ? 4 : -4.8) + v * 0.004, v);
    expect(clearPath(nav, start, door), String(h.number)).toBe(true);
    expect(nav.positionOpen(h.point(h.door, -0.87)), String(h.number)).toBe(false);
    if (h.garage) expect(Math.abs(h.door - h.garage)).toBeGreaterThan(2.32);
    const { body, glass, bell } = philipsFront(h);
    expect(Math.abs(bell)).toBeLessThan(h.width / 2 - 0.11);
    for (const g of [body, glass]) {
      g.computeBoundingBox();
      const { min, max } = g.boundingBox!;
      expect(max.y).toBeLessThan(h.peak + 1.04);
      expect(max.z).toBeLessThan(0.88);
      expect(Math.max(-min.x, max.x)).toBeLessThan(h.width / 2 + 0.11);
      g.dispose();
    }
  }
});

for (const kind of ['b', 'm']) {
  const tile = join(tilesDir(), kind, '1_-2.bin.gz');
  it.runIf(tilesCity() === 'leuven' && existsSync(tile))(
    'fits the roof pitch to each Philipslaan frontage in tile ' + kind,
    () => {
      const { s } = decodeTile(Uint8Array.from(gunzipSync(readFileSync(tile))).buffer, kind === 'b');
      if (kind === 'm') southRoofs(s);
      expect(s.p.length).toBe(s.a.length);
      const mesh = packedMesh(s)!;
      for (const h of southHomes) {
        const sample = (d: number, x = 0) => {
          const at = h.point(x, -d);
          return (
            tracePackedMesh(mesh, 1500, 1500, { ...at, y: 95 }, { x: 0, y: -1, z: 0 }, 120, true)!.point.y - h.base
          );
        };
        if (kind === 'm') expect(sample(4), String(h.number)).toBeCloseTo(h.eaves + 0.42 * (h.peak - h.eaves), 1);
        else {
          for (const fraction of [-0.35, 0, 0.35]) {
            for (const depth of [0.16, 0.8, 1.52]) {
              const point = h.point(fraction * h.width, depth);
              expect(
                tracePackedMesh(mesh, 1500, 1500, { ...point, y: 95 }, { x: 0, y: -1, z: 0 }, 120, true),
                'obstruction in front of ' + h.number,
              ).toBeFalsy();
            }
          }
          // Trace across the ridge. For front gables this is a horizontal
          // sweep because the highest point can be off centre.
          const profile = Array.from({ length: 111 }, (_, i) =>
            h.rotate ? sample(0.17 + i * 0.081) : sample(1, (i / 110 - 0.5) * (h.width - 0.2)),
          );
          expect(Math.abs(Math.max(...profile) - h.peak), String(h.number)).toBeLessThan(0.09);
          expect(Math.min(...profile), String(h.number)).toBeGreaterThan(h.eaves - 0.04);
        }
      }
    },
  );
}
