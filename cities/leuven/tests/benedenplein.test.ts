import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { clearPath } from '../../../shared/game.ts';
import {
  stationHeight,
  stationPoint as at,
  stationLocal,
  stationRacks,
  stationCeiling,
  onStationDeck,
  stationObstacles,
} from '../../../shared/benedenplein.ts';
import { sampleStreetTerrain, SurfaceTriangles } from '../../../shared/streetGround.ts';
import { decodeHeight } from '../../../shared/tileCodec.ts';
import { leuvenDecks } from '../../../shared/bridgeApproaches.ts';
import { stationPaving } from '../../../web/src/game/benedenplein.ts';
import { crossing, measuredPaving } from '../bake/stationWalk.ts';
import { playableGrid } from './playableGrid.ts';

it('keeps the station entrance, both ramps and all six rack approaches open', () => {
  const nav = playableGrid();
  for (const [, x, z] of stationRacks) {
    expect(nav.positionOpen({ x, z })).toBe(false);
    const { u, v } = stationLocal(x, z);
    expect(nav.positionOpen(at(u, v - 2.14))).toBe(true);
  }
  for (const p of stationObstacles) expect(nav.positionOpen(p)).toBe(false);
  expect(nav.positionOpen(at(-45, 3.35))).toBe(false);
  expect(nav.positionOpen(at(-45, -3.35))).toBe(false);
  // The Leuven ramp faces the back of the station. Turn north to clear the building.
  expect(clearPath(nav, crossing[0], at(-116, -81))).toBe(true);
  expect(clearPath(nav, at(-116, -81), at(-173, -81))).toBe(true);
  for (const points of [crossing, crossing.slice().reverse()]) {
    for (let i = 1; i < points.length; i++) {
      expect(clearPath(nav, points[i - 1], points[i])).toBe(true);
      for (const z of [-0.46, 0.46]) {
        const shift = (p: { x: number; z: number }) => ({ x: p.x, z: p.z + z });
        expect(clearPath(nav, shift(points[i - 1]), shift(points[i]))).toBe(true);
      }
    }
  }
});

it.runIf(tilesCity() === 'leuven' && existsSync(join(tilesDir(), 'bridge-decks.bin.gz')))(
  'matches the passage floor under the tracks and the Martelarenlaan deck, including the two grade transitions',
  () => {
    const dir = tilesDir();
    const meta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8'));
    const read = (name: string) => Uint8Array.from(gunzipSync(readFileSync(join(dir, name + '.bin.gz')))).buffer;
    const data = Float32Array.from(decodeHeight(read('height'), meta.gw, meta.gh), (q) => q / 16);
    const ground = (x: number, z: number) => sampleStreetTerrain(meta, data, x, z);
    const floor = readStreetGround(dir);
    const deck = new SurfaceTriangles(leuvenDecks(new Float32Array(read('bridge-decks')), ground));
    const g = stationPaving(ground);
    const surface = measuredPaving(g.attributes.position.array);
    let maxError = 0,
      maxSlope = 0,
      under = 0;
    for (let i = 1; i < crossing.length; i++) {
      const a = crossing[i - 1],
        b = crossing[i];
      const dist = Math.hypot(a.x - b.x, a.z - b.z),
        steps = Math.ceil(dist / 0.075);
      let last = floor(a.x, a.z);
      for (let j = 1; j <= steps; j++) {
        const x = a.x + ((b.x - a.x) * j) / steps,
          z = a.z + ((b.z - a.z) * j) / steps;
        const y = floor(x, z),
          { u } = stationLocal(x, z);
        maxSlope = Math.max(maxSlope, (Math.abs(y - last) * steps) / dist);
        last = y;
        if (u <= -115 || u >= 97) continue;
        maxError = Math.max(maxError, Math.abs(y - surface.elevation(x, z)!));
        if (Math.abs(y - stationHeight(x, z, ground(x, z))!) > 1e-5) throw Error('Station height at ' + u);
        if (u > -82 && u < 0 && Math.abs(y - 24.8) > 0.001) throw Error('Tunnel at ' + u);
        if (onStationDeck({ x, z }) && u >= 37 && u <= 47) {
          const road = deck.elevation(x, z);
          if (!road || road - y < 3.86) throw Error('Bridge clearance at ' + u);
          under++;
        }
      }
    }
    g.dispose();
    expect(under).toBeGreaterThan(120);
    expect(maxSlope).toBeLessThan(0.15);
    expect(maxError).toBeLessThan(0.003);
    for (const q of [at(-61, 0), at(42, -8)]) {
      expect(stationCeiling({ ...q, y: 29 })).toBe(true);
      expect(stationCeiling({ ...q, y: floor(q.x, q.z) + 2.05 })).toBe(false);
    }
  },
);
