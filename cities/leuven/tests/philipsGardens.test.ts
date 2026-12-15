import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { Matrix4, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { southHomes, alongPhilips as along, localPhilips as local } from '../../../shared/philipsSouth.ts';
import { burchtKerbs, southParking, southTrees } from '../../../shared/philipsGardens.ts';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { packedMesh, tracePackedMesh } from '../../../shared/packedMesh.ts';
import { PhilipsPath } from '../../../web/src/game/philipsTraffic.ts';
import { type StreetRoute } from '../../../web/src/game/routes.ts';
import { axleOffset, parkVehicle } from '../../../web/src/game/livingVehicles.ts';
import { playableGrid } from './playableGrid.ts';

const dir = tilesDir();
const nav = playableGrid();
it('paves the walking line up to every door including the corner at 82', () => {
  for (const h of southHomes) {
    const door = h.point(h.door, 1.3);
    const { v } = local(door.x, door.z);
    const start = along((h.number % 2 ? 4 : -4.8) + v * 0.004, v);
    for (let i = 1; i <= 16; i++) {
      const x = start.x + ((door.x - start.x) * i) / 16,
        z = start.z + ((door.z - start.z) * i) / 16;
      expect(oudebaanSurface(x, z), String(h.number)).toBe('path');
    }
  }
});
it('keeps walkers on both sidewalks except across Spaanse-Burchtlaan, and vehicles between kerbs', () => {
  const streets: StreetRoute[] = JSON.parse(
    gunzipSync(readFileSync('cities/leuven/static/game/streets.json.gz')).toString(),
  );
  const path = new PhilipsPath(streets.find((r) => r[2] === 'Philipslaan')![3]);
  const d = path.nearest(along(0, 0)).at;
  for (const side of [1.43, 2.41, 4.15, 5.75])
    for (const direction of [1, -1]) {
      for (let v = 20; v <= 303.1; v += 0.1) {
        const p = path.at(d + v, side, direction);
        const surface = oudebaanSurface(p.x, p.z);
        const crossing = direction < 0 && v > 50 && v < 67;
        if (
          !nav.positionOpen(p) ||
          (side < 3 ? surface !== 'street' : surface !== 'path' && !(crossing && surface === 'street'))
        )
          throw new Error(JSON.stringify({ p, side, v, surface }));
      }
    }
});
const tile = (kind: string) => join(dir, kind, '1_-2.bin.gz');
const bytes = (kind: string) => Uint8Array.from(gunzipSync(readFileSync(tile(kind)))).buffer;
it.runIf(tilesCity() === 'leuven' && existsSync(tile('g')))(
  'joins all three exits to the original road vertices',
  () => {
    const { s } = decodeTile(bytes('g'));
    const points = new Set<string>();
    for (let i = 0; i < s.op.length; i += 4)
      if (s.oa[i] === 30) points.add([1500 + s.op[i] / 16, 1500 + s.op[i + 2] / 16].join(','));
    for (const edge of burchtKerbs) {
      expect(points.has(edge.slice(0, 2).join(','))).toBe(true);
      expect(points.has(edge.slice(-2).join(','))).toBe(true);
    }
  },
);
it.runIf(tilesCity() === 'leuven' && existsSync(tile('b')))(
  'keeps trees and the full parking footprint outside houses and all tyres on the drives',
  () => {
    const mesh = packedMesh(decodeTile(bytes('b'), true).s)!;
    const floor = readStreetGround(dir);
    function open(x: number, z: number) {
      return !tracePackedMesh(mesh, 1500, 1500, { x, z, y: 100 }, { x: 0, y: -1, z: 0 }, 120, true);
    }
    expect(southTrees).toHaveLength(80);
    for (const { x, z } of southTrees) {
      expect(open(x, z)).toBe(true);
      expect(oudebaanSurface(x, z)).toBe('grass');
      expect(nav.positionOpen({ x, z })).toBe(false);
    }
    expect(southParking).toHaveLength(20);
    for (const [kind, x, z, yaw, seed] of southParking) {
      if (kind !== 'car') throw new Error(kind);
      expect(nav.positionOpen({ x, z })).toBe(false);
      const v = seed % 4,
        m = new Matrix4(),
        axle = axleOffset(kind, v);
      parkVehicle(m, kind, v, x, z, yaw, floor);
      for (const a of [-axle, axle])
        for (const b of [-0.819, 0.819]) {
          const p = new Vector3(a, 0, b).applyMatrix4(m);
          expect(oudebaanSurface(p.x, p.z)).toBe('path');
          expect(Math.abs(p.y - floor(p.x, p.z)), JSON.stringify(local(x, z))).toBeLessThan(0.01);
        }
      for (const a of [-2.19, 0, 2.19])
        for (const b of [-0.905, 0, 0.905]) {
          const p = new Vector3(a, 0, b).applyMatrix4(m);
          expect(open(p.x, p.z), JSON.stringify(local(x, z))).toBe(true);
          expect(oudebaanSurface(p.x, p.z)).toBe('path');
        }
    }
  },
);
