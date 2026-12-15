import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { Matrix4, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { philipsHomes, philipsRoofs } from '../../../shared/philipsHomes.ts';
import { northParking, northTrees, uphill, uphillLocal } from '../../../shared/philipsNorth.ts';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { packedMesh, tracePackedMesh } from '../../../shared/packedMesh.ts';
import { clearPath } from '../../../shared/game.ts';
import { philipsFront } from '../../../web/src/game/philipsFront.ts';
import { PhilipsPath } from '../../../web/src/game/philipsTraffic.ts';
import { type StreetRoute } from '../../../web/src/game/routes.ts';
import { axleOffset, parkVehicle } from '../../../web/src/game/livingVehicles.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();
it('links the footway to every numbered front door without opening a wall', () => {
  expect(philipsHomes.length).toBe(14);
  for (const h of philipsHomes) {
    const door = h.point(h.door, 1.3);
    const { v } = uphillLocal(door.x, door.z);
    const start = uphill(h.number % 2 ? (v < 22 || v > 215 ? 4.32 : 2.54) : -4.68, v);
    expect(clearPath(nav, start, door), String(h.number)).toBe(true);
    for (let i = 1; i <= 16; i++) {
      const x = start.x + ((door.x - start.x) * i) / 16,
        z = start.z + ((door.z - start.z) * i) / 16;
      expect(oudebaanSurface(x, z), String(h.number)).toBe('path');
    }
    expect(nav.positionOpen(h.point(h.door, -0.87)), String(h.number)).toBe(false);
    const { body, glass } = philipsFront(h);
    for (const g of [body, glass]) {
      g.computeBoundingBox();
      expect(g.boundingBox!.max.y).toBeLessThan(h.eaves + 0.14);
      expect(g.boundingBox!.max.z).toBeLessThan(0.88);
      expect(g.boundingBox!.min.x).toBeGreaterThan(-h.width / 2 - 0.16);
      expect(g.boundingBox!.max.x).toBeLessThan(h.width / 2 + 0.16);
      g.dispose();
    }
  }
  for (const p of northTrees) {
    expect(oudebaanSurface(p.x, p.z)).toBe('grass');
    expect(nav.positionOpen(p)).toBe(false);
  }
});
it('keeps walkers on both pavements, tyres on asphalt and the lane clear past the parked cars', () => {
  const streets: StreetRoute[] = JSON.parse(
    gunzipSync(readFileSync('cities/leuven/static/game/streets.json.gz')).toString(),
  );
  const path = new PhilipsPath(streets.find((r) => r[2] === 'Philipslaan')![3]);
  const distance = path.nearest(uphill(0, 0)).at;
  for (let i = 0; i < 1940; i++) {
    for (const side of [1.43, 2.41, 4.15, 5.75])
      for (const direction of [1, -1]) {
        const p = path.at(distance + 22 + 0.1 * i, side, direction);
        if (!nav.positionOpen(p) || oudebaanSurface(p.x, p.z) !== (side > 3 ? 'path' : 'street'))
          throw new Error(JSON.stringify({ p, side, direction, i }));
      }
  }
});
const dir = tilesDir();
it.runIf(tilesCity() === 'leuven' && existsSync(join(dir, 'height.bin.gz')))(
  'grounds all four tyres on each driveway',
  () => {
    const floor = readStreetGround(dir);
    for (const [kind, x, z, yaw, seed] of northParking) {
      expect(nav.positionOpen({ x, z })).toBe(false);
      if (kind !== 'car') throw new Error(kind);
      const v = seed % 4,
        m = new Matrix4(),
        axle = axleOffset(kind, v);
      parkVehicle(m, kind, v, x, z, yaw, floor);
      for (const a of [-axle, axle])
        for (const b of [-0.819, 0.819]) {
          const p = new Vector3(a, 0, b).applyMatrix4(m);
          expect(oudebaanSurface(p.x, p.z), JSON.stringify(uphillLocal(p.x, p.z))).toBe('path');
          expect(Math.abs(p.y - floor(p.x, p.z))).toBeLessThan(0.01);
        }
    }
  },
);
for (const kind of ['b', 'm']) {
  const tile = join(dir, kind, '2_-2.bin.gz');
  it.runIf(tilesCity() === 'leuven' && existsSync(tile))(
    'aligns the street walls with the roof mesh in tile ' + kind,
    () => {
      const { s } = decodeTile(Uint8Array.from(gunzipSync(readFileSync(tile))).buffer, kind === 'b');
      if (kind === 'm') philipsRoofs(s);
      const mesh = packedMesh(s)!;
      for (const { x, z } of northTrees) {
        expect(
          tracePackedMesh(mesh, 2500, 1500, { x, y: 90, z }, { x: 0, y: -1, z: 0 }, 120, true),
          JSON.stringify(uphillLocal(x, z)),
        ).toBeFalsy();
      }
      for (const h of philipsHomes) {
        const sample = (d: number) => {
          const { x, z } = h.point(0, -d);
          return tracePackedMesh(mesh, 2500, 1500, { x, y: 90, z }, { x: 0, y: -1, z: 0 }, 120, true)!.point.y - h.base;
        };
        if (kind === 'm') expect(sample(4), String(h.number)).toBeCloseTo(h.eaves + 0.42 * (h.peak - h.eaves), 1);
        else {
          const peak = Math.max(...Array.from({ length: 98 }, (_, i) => sample(0.12 + 0.1 * i)));
          expect(peak, String(h.number)).toBeCloseTo(h.peak, 1);
          expect(sample(0.12), String(h.number)).toBeGreaterThan(h.eaves - 0.04);
        }
      }
    },
  );
}
