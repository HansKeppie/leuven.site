import { drapeOverlay } from '../../../web/src/engine/drapeOverlay.ts';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { approachTile, leuvenDecks } from '../../../shared/bridgeApproaches.ts';
import {
  motorwayPoint,
  motorwayBearing,
  rennesPoint as at,
  rennesBearing,
  westBridgeRoof,
  westBridgeTile,
  WestBridgeTravel,
} from '../../../shared/rennes.ts';
import { decodeTile, decodeHeight } from '../../../shared/tileCodec.ts';
import { sampleStreetTerrain, SurfaceTriangles } from '../../../shared/streetGround.ts';
import { TrafficTile } from '../../../web/src/engine/trafficRoads.ts';
import { playableGrid } from './playableGrid.ts';

it('appends the two ring lanes without truncating wide indices or altering neighbouring structures', () => {
  for (const [size, Index, Result] of [
    [83, Uint16Array, Uint16Array],
    [83, Uint32Array, Uint32Array],
    [65534, Uint16Array, Uint32Array],
  ] as const) {
    const sp = new Int16Array(size * 4);
    const sa = new Uint8Array(size * 4);
    for (const [start, x, z] of [[0, -1206.4375, -360.6875], [40, -1200.125, -374.5]]) {
      sp.set([(x + 1500) * 16, 0, (z + 500) * 16, 0], start * 4);
      sa[start * 4] = 27;
      sa[(start + 32) * 4] = 31;
    }
    const si = new Index([0, 1, 2, 80, 81, 82, 40, 41, 42]);
    const ssurface = new Uint8Array(size);
    ssurface[82] = 9;
    const tile = { sp, sa, si, ssurface };
    westBridgeTile(tile, () => 40);
    expect(tile.si).toBeInstanceOf(Result);
    expect([...tile.si.subarray(0, 3)]).toEqual([80, 81, 82]);
    expect(Math.min(...tile.si.subarray(3))).toBe(size);
    expect(Math.max(...tile.si.subarray(3))).toBe(tile.sp.length / 4 - 1);
    expect(tile.ssurface[82]).toBe(9);
    expect(tile.ssurface.length).toBe(tile.sp.length / 4);
    expect(tile.sa.length).toBe(tile.sp.length);
    expect(si[0]).toBe(0);
  }
});

it.runIf(tilesCity() === 'leuven')(
  'separates the two Rennes-Singel carriageways from Brusselsestraat and fits their banks',
  () => {
    const dir = tilesDir();
    const read = (name: string) => Uint8Array.from(gunzipSync(readFileSync(join(dir, name + '.bin.gz')))).buffer;
    const meta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8'));
    const heights = Float32Array.from(decodeHeight(read('height'), meta.gw, meta.gh), (q) => q / 16);
    const ground = (x: number, z: number) => sampleStreetTerrain(meta, heights, x, z);
    const floor = readStreetGround(dir);
    const { s } = decodeTile(read('g/-2_0'));
    Object.assign(s, drapeOverlay(s));
    approachTile(s, -1500, -500, ground);
    westBridgeTile(s, ground);
    const rendered = new TrafficTile(-1500, -500, s),
      upper: number[] = [];
    leuvenDecks(new Float32Array(read('bridge-decks')), ground, upper);
    const road = new SurfaceTriangles(Float32Array.from(upper));
    let err = 0,
      step = 0,
      clearance = Infinity;
    for (const v of [-9, -6, -3, 0, 3, 6, 9]) {
      let last: number | undefined;
      for (let i = -650; i <= 650; i++) {
        const u = i * 0.1,
          { x, z } = at(u, v);
        const base = ground(x, z);
        const y = Math.max(base, road.elevation(x, z) ?? base);
        err = Math.max(err, Math.abs(y - rendered.elevation(x, z, true)!));
        if (Math.abs(u) < 9) {
          clearance = Math.min(clearance, y - 0.82 - floor(x, z));
          err = Math.max(err, Math.abs(floor(x, z) - rendered.elevation(x, z, false)!));
        }
        if (Math.abs(u) > 12) err = Math.max(err, Math.abs(floor(x, z) - y));
        if (last !== undefined) step = Math.max(step, Math.abs(last - y));
        last = y;
      }
    }
    expect(clearance).toBeGreaterThan(4.12);
    expect(step).toBeLessThan(0.081);
    expect(err).toBeLessThan(0.008);
    for (let i = -40; i <= 40; i++) {
      const { x, z } = at(-0.28 + 0.066 * i, i);
      expect(floor(x, z)).toBeCloseTo(ground(x, z), 3);
      if (Math.abs(i) < 11) expect(westBridgeRoof(x, z) - ground(x, z)).toBeGreaterThan(6);
    }
  },
);
it('keeps walkers and riders on the level they entered even after a turn', () => {
  const base = playableGrid();
  for (const sign of [-1, 1]) {
    for (const upper of [false, true]) {
      const trip = new WestBridgeTravel();
      const p = upper ? at(-sign * 61, 4 * sign) : at(0, -sign * 18);
      const yaw = rennesBearing + (upper ? 0 : Math.PI / 2);
      trip.update({ ...p, yaw });
      const n = upper ? 610 : 180;
      for (let i = 1; i <= n * 2; i++) {
        const next = upper ? at((sign * (i - n)) / 10, 4 * sign) : at(0, (sign * (i - n)) / 10);
        trip.grid(base).move(p, next.x - p.x, next.z - p.z);
        trip.update({ ...p, yaw: yaw + Math.PI });
        if (i === n) {
          expect(trip.upper).toBe(upper);
          expect(trip.permits(upper ? at(0, 11) : at(12, 0))).toBe(false);
        }
      }
      const end = upper ? at(61 * sign, 4 * sign) : at(0, 18 * sign);
      expect(Math.hypot(end.x - p.x, end.z - p.z)).toBeLessThan(0.05);
    }
  }
});

it('stays outside the ramp wall on the uphill approach, with room to retreat', () => {
  const trip = new WestBridgeTravel();
  trip.update({ ...at(-25, 12.6), yaw: rennesBearing });
  expect(trip.upper).toBe(false);
  expect(trip.permits(at(-25, 11))).toBe(false);
  expect(trip.permits(at(-25, 13.3))).toBe(true);
  trip.reset();
  trip.update({ ...at(0, 0), yaw: rennesBearing });
  expect(trip.upper).toBe(true);
  trip.reset();
  trip.update({ ...at(0, 0), yaw: rennesBearing + Math.PI / 2 });
  expect(trip.upper).toBe(false);
});

it('retains the lower roads and both cycleways across the motorway without cutting through its banks', () => {
  // Keep the crossing and level checks in the lightweight CI job. Only
  // the measured headroom needs the height grid installed by deployment.
  const floor = tilesCity() === 'leuven' ? readStreetGround(tilesDir()) : undefined;
  const grid = playableGrid();
  for (const u of [6.1, -7.42, 17.57, -16.88]) {
    const road = (v: number) => motorwayPoint(u + 0.108 * v, v);
    const trip = new WestBridgeTravel();
    const p = road(-19);
    for (let i = -190; i <= 190; i++) {
      const target = road(i / 10);
      trip.update({ ...p, yaw: motorwayBearing + Math.PI / 2 });
      trip.grid(grid).move(p, target.x - p.x, target.z - p.z);
      if (Math.abs(i) < 109) {
        expect(trip.upper).toBe(false);
        if (floor) {
          const clear = westBridgeRoof(p.x, p.z) - 1.67 - floor(p.x, p.z);
          expect(clear).toBeGreaterThan(Math.abs(u) < 10 ? 3.65 : 2.45);
        }
      }
    }
    const last = road(19);
    expect(Math.hypot(last.x - p.x, last.z - p.z)).toBeLessThan(0.05);
    trip.reset();
    trip.update({ ...road(0), yaw: motorwayBearing });
    expect(trip.upper).toBe(true);
    trip.update({ ...road(0), yaw: motorwayBearing + Math.PI / 2 });
    expect(trip.upper).toBe(true);
  }
});
