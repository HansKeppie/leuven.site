import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { allCrown, crownTrees, crownKerbs, crownRoofs, crownDoors } from '../../../shared/philipsBend.ts';
import { philipsFront } from '../../../web/src/game/philipsFront.ts';
import { clearPath } from '../../../shared/game.ts';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { packedMesh, tracePackedMesh } from '../../../shared/packedMesh.ts';
import { alongPhilips as along } from '../../../shared/philipsSouth.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { PhilipsPath } from '../../../web/src/game/philipsTraffic.ts';
import type { StreetRoute } from '../../../web/src/game/routes.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();
it('connects each of the twenty front doors to the pavement and keeps the walls solid', () => {
  expect(allCrown).toHaveLength(20);
  for (const [i, h] of allCrown.entries()) {
    const start = crownDoors[i],
      door = h.point(h.door, 1.3);
    for (let j = 0; j <= 16; j++) {
      const x = start.x + ((door.x - start.x) * j) / 16,
        z = start.z + ((door.z - start.z) * j) / 16;
      expect(oudebaanSurface(x, z), String(h.number)).toBe('path');
    }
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

it('keeps walkers, bikes and the corners of passing cars on the correct surfaces through the bend', () => {
  const streets: StreetRoute[] = JSON.parse(
    gunzipSync(readFileSync('cities/leuven/static/game/streets.json.gz')).toString(),
  );
  const route = new PhilipsPath(streets.find((s) => s[2] === 'Philipslaan')![3]);
  const distance = route.nearest(along(0, 0)).at;
  for (const direction of [1, -1])
    for (const side of [1.43, 2.41, 4.15, 5.75]) {
      let previous = route.at(distance + 342, side, direction);
      for (let v = 342.1; v < 530; v += 0.1) {
        const p = route.at(distance + v, side, direction);
        const surface = oudebaanSurface(p.x, p.z);
        const crossing = direction < 0 && v > 418 && v < 437;
        if (
          !nav.positionOpen(p) ||
          (side < 3 ? surface !== 'street' : surface !== 'path' && !(crossing && surface === 'street'))
        )
          throw new Error(JSON.stringify({ direction, side, v, p, surface }));
        if (Math.hypot(previous.x - p.x, previous.z - p.z) > 0.17) throw new Error('Jump at ' + v + ' on ' + side);
        previous = p;
        if (side !== 1.43) continue;
        const c = Math.cos(p.heading),
          s = Math.sin(p.heading);
        for (const a of [-2.2, 0, 2.2])
          for (const b of [-0.97, 0.97]) {
            const x = p.x + s * a + c * b,
              z = p.z + c * a - s * b;
            if (oudebaanSurface(x, z) !== 'street') throw new Error(JSON.stringify({ direction, v, x, z }));
          }
      }
    }
});

const dir = tilesDir();
it.runIf(tilesCity() === 'leuven' && existsSync(join(dir, 'b', '2_-2.bin.gz')))(
  'meets existing road vertices at each of the three seams',
  () => {
    const { s } = decodeTile(Uint8Array.from(gunzipSync(readFileSync(join(dir, 'g', '2_-2.bin.gz')))).buffer);
    const corners = new Set<string>();
    for (let j = 0; j < s.op.length; j += 4)
      if (s.oa[j] === 30) corners.add([2500 + s.op[j] / 16, 1500 + s.op[j + 2] / 16].join(','));
    for (const kerb of crownKerbs) {
      expect(corners.has(kerb.slice(0, 2).join(','))).toBe(true);
      expect(corners.has(kerb.slice(-2).join(','))).toBe(true);
    }
  },
);
for (const kind of ['b', 'm']) {
  const tile = join(tilesDir(), kind, '2_-2.bin.gz');
  it.runIf(tilesCity() === 'leuven' && existsSync(tile))(
    'fits the roof pitch to each Philipslaan frontage in tile ' + kind,
    () => {
      const { s } = decodeTile(Uint8Array.from(gunzipSync(readFileSync(tile))).buffer, kind === 'b');
      if (kind === 'm') crownRoofs(s);
      expect(s.p.length).toBe(s.a.length);
      const mesh = packedMesh(s)!;
      if (kind === 'b')
        for (const tree of crownTrees) {
          expect(oudebaanSurface(tree.x, tree.z)).toBe('grass');
          expect(nav.positionOpen(tree)).toBe(false);
          expect(tracePackedMesh(mesh, 2500, 1500, { ...tree, y: 95 }, { x: 0, y: -1, z: 0 }, 120, true)).toBeFalsy();
        }
      for (const h of allCrown) {
        const sample = (d: number, x = 0) => {
          const at = h.point(x, -d);
          return (
            tracePackedMesh(mesh, 2500, 1500, { ...at, y: 95 }, { x: 0, y: -1, z: 0 }, 120, true)!.point.y - h.base
          );
        };
        if (kind === 'm') expect(sample(4), String(h.number)).toBeCloseTo(h.eaves + 0.42 * (h.peak - h.eaves), 1);
        else {
          for (const fraction of [-0.35, 0, 0.35]) {
            for (const depth of [0.16, 0.8, 1.52]) {
              const point = h.point(fraction * h.width, depth);
              expect(
                tracePackedMesh(mesh, 2500, 1500, { ...point, y: 95 }, { x: 0, y: -1, z: 0 }, 120, true),
                'obstruction in front of ' + h.number,
              ).toBeFalsy();
            }
          }
          // Trace across the ridge. For front gables this is a horizontal
          // sweep because the highest point can be off centre.
          const profile = Array.from({ length: 111 }, (_, i) =>
            h.rotate || h.number < 3 || h.number === 22
              ? sample(0.17 + i * 0.078)
              : sample(1, (i / 110 - 0.5) * (h.width - 0.2)),
          );
          expect(Math.abs(Math.max(...profile) - h.peak), String(h.number)).toBeLessThan(0.09);
          expect(Math.min(...profile), String(h.number)).toBeGreaterThan(h.eaves - 0.04);
        }
      }
    },
  );
}
