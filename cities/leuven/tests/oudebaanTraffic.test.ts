import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { it, expect } from 'vitest';
import { Matrix4, Vector3 } from 'three';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { oudebaanParking } from '../../../shared/oudebaanParking.ts';
import { footprints, dimensions } from '../../../shared/livingCity.ts';
import { axleOffset, parkVehicle } from '../../../web/src/game/livingVehicles.ts';
import {
  courtyard,
  groundPath,
  oudebaanWalks,
  localRides,
  OudebaanPath,
  roadTraffic,
} from '../../../web/src/game/oudebaanTraffic.ts';
import { Path, type StreetRoute } from '../../../web/src/game/routes.ts';
import { korbeekRoads } from '../bake/roadMesh.ts';
import { nav } from './streetRoute.ts';

const roads: StreetRoute[] = JSON.parse(
  gunzipSync(readFileSync('cities/leuven/static/game/streets.json.gz')).toString(),
);
it('keeps walkers on both sides of the sidestep range and riders off planted islands', () => {
  let paved = 0;
  for (const path of [...oudebaanWalks, ...localRides]) {
    const ride = localRides.includes(path);
    for (let i = 0; i <= Math.ceil(path.length * 10); i++) {
      for (const side of ride ? [0] : [-0.2, 0, 0.2]) {
        const p = path.at(i / 10, side);
        const ground = oudebaanSurface(p.x, p.z);
        if (!nav.positionOpen(p) || (ground && ground !== (ride ? 'street' : 'path')))
          throw new Error(JSON.stringify({ p, ground, ride }));
        if (!ride && side === 0 && ground === 'path') paved += 0.1;
      }
    }
  }
  expect(paved).toBeGreaterThan(1500);
  expect(roads.filter(([, , name, points]) => courtyard(name, new Path(points)))).toHaveLength(7);
  expect(
    courtyard(
      'Korbeekhof',
      new Path([
        [-3191, 2216],
        [-3162, 2238],
      ]),
    ),
  ).toBe(false);
});
it('keeps the main road busier than the residential roads without changing the route into town', () => {
  const at = (name: string) => roadTraffic(name, 4200, 2000)!;
  expect(at('Tiensesteenweg').driving).toBeLessThan(at('Oudebaan').driving / 3);
  expect(at('Oudebaan').cycling).toBeLessThan(at('Vengerstraat').cycling);
  expect(at('Vengerstraat').speed).toBeLessThan(at('Bierbeekstraat').speed);
  expect(roadTraffic('Oudebaan', 2500, 1400)).toBeUndefined();
});
it('leaves room beside parked cars on both approaches to the bend', () => {
  const way = roads.find(([, , name, pts]) => name === 'Oudebaan' && pts[0][0] > 4300)!;
  const path = new OudebaanPath(way[3]);
  for (const direction of [1, -1]) {
    const at = path.nearest({ x: 3931, z: 2079 }).at;
    let gap = Infinity;
    for (let d = at - 25; d <= at + 25; d += 0.1)
      for (const side of [1.43, 2.41]) {
        const p = path.at(d, side, direction);
        if (!nav.positionOpen(p)) throw new Error(JSON.stringify(p));
        for (const f of oudebaanParking.slice(0, 2).flatMap(footprints))
          gap = Math.min(gap, Math.hypot(p.x - f.x, p.z - f.z) - f.radius - (side === 1.43 ? 0.98 : 0.36));
      }
    expect(gap).toBeGreaterThan(0.1);
  }
});
it('puts all six vehicle footprints on the same kerb or pad and blocks them for players', () => {
  for (const site of oudebaanParking) {
    const [kind, x, z, yaw] = site,
      [w, h] = dimensions[kind];
    expect(nav.positionOpen({ x, z })).toBe(false);
    for (const a of [-w / 2, w / 2])
      for (const b of [-h / 2, h / 2])
        expect(
          oudebaanSurface(x + Math.cos(yaw) * a + Math.sin(yaw) * b, z - Math.sin(yaw) * a + Math.cos(yaw) * b),
        ).toBe(z < 1981 && x < 3920 ? 'path' : 'street');
  }
});
const dir = tilesDir();
it.runIf(tilesCity() === 'leuven' && existsSync(join(dir, 'height.bin.gz')))(
  'grounds the tyres within a centimetre on the sloping bays',
  () => {
    const floor = readStreetGround(dir),
      mesh = korbeekRoads();
    for (const [kind, x, z, yaw, seed] of oudebaanParking) {
      if (kind !== 'car' && kind !== 'van') throw new Error(kind);
      const v = seed % (kind === 'van' ? 2 : 4),
        axle = axleOffset(kind, v);
      const m = new Matrix4();
      parkVehicle(m, kind, v, x, z, yaw, floor);
      for (const a of [-axle, axle])
        for (const b of [-0.819, 0.819]) {
          const p = new Vector3(a, 0, b).applyMatrix4(m);
          const road = mesh.elevation(p.x, p.z);
          expect(road).toBeDefined();
          expect(Math.abs(road! - floor(p.x, p.z))).toBeLessThan(0.0001);
          expect(Math.abs(p.y - road!)).toBeLessThan(0.01);
        }
    }
  },
);

it('keeps walkers on the garden path north of Vengerhof off the elevated link', () => {
  const path = roads.find(([mode, , , pts]) => mode === 'path' && pts[0][0] === 3905.11)![3];
  expect(groundPath(path)).toEqual(path.slice(4));
  expect(groundPath(path.slice(4))).toEqual(path.slice(4));
});
