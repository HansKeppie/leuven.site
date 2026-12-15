import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { approachTile } from '../../../shared/bridgeApproaches.ts';
import { clearPath } from '../../../shared/game.ts';
import {
  sluiceSeats,
  sluisPaving,
  sluisSection,
  sluisSpans,
  sluisTile,
  sluisTrees,
} from '../../../shared/sluispark.ts';
import { sluiceRails } from '../../../shared/dijle.ts';
import { decodeTile, decodeHeight } from '../../../shared/tileCodec.ts';
import { sampleStreetTerrain } from '../../../shared/streetGround.ts';
import { TrafficTile } from '../../../web/src/engine/trafficRoads.ts';
import { playableGrid } from './playableGrid.ts';

it('keeps the sluice landings open, stops walkers at the rails and connects both branches to all three seats', () => {
  const nav = playableGrid();
  for (const span of sluisSpans) {
    for (let z = span[0][2]; z <= span[4][2]; z += 0.04) {
      const [a, b] = sluisSection(span, z);
      for (const delta of [-0.49, 0, 0.49]) {
        const x = (a + b) / 2 + delta;
        if (!nav.positionOpen({ x, z })) throw Error('Blocked at ' + [x, z]);
      }
      if (z < span[1][2] || z > span[3][2]) continue;
      if (!sluisPaving((a + b) / 2, z)) throw Error('Missing deck ' + z);
      for (const x of [a + 0.24, b - 0.24]) if (nav.positionOpen({ x, z })) throw Error('Missing rail at ' + [x, z]);
    }
  }
  for (const rail of sluiceRails) {
    const section = sluisSection(sluisSpans[rail.x < -97 ? 0 : 1], rail.z);
    expect(rail.y).toBeCloseTo(section[3], 6);
    expect(Math.min(Math.abs(rail.x - section[0]), Math.abs(rail.x - section[1]))).toBeLessThan(0.001);
  }
  for (const [x, z, u, v] of [
    [-102.7, -727, -106, -745],
    [-106, -745, -105, -755],
    [-105, -755, -112, -760],
    [-105, -755, -92, -750],
    [-92, -750, -79, -765],
    [-92, -750, -73, -743],
    [-91.6, -728, -106, -739],
    [-92.4, -703, -102, -703],
  ]) {
    expect(clearPath(nav, { x, z }, { x: u, z: v })).toBe(true);
  }
  for (const { x, z, yaw } of sluiceSeats) {
    expect(nav.positionOpen({ x, z })).toBe(false);
    expect(nav.positionOpen({ x: x + Math.sin(yaw) * 1.52, z: z + Math.cos(yaw) * 1.52 })).toBe(true);
  }
});

it.runIf(tilesCity() === 'leuven')(
  'matches both sluice grades and the river on the packed tile, keeping all four lips flush',
  () => {
    const dir = tilesDir();
    const read = (name: string) => Uint8Array.from(gunzipSync(readFileSync(join(dir, name + '.bin.gz')))).buffer;
    const meta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8'));
    const heights = Float32Array.from(decodeHeight(read('height'), meta.gw, meta.gh), (q) => q / 16);
    const ground = (x: number, z: number) => sampleStreetTerrain(meta, heights, x, z);
    const floor = readStreetGround(dir);
    const { s } = decodeTile(read('g/-1_0'));
    approachTile(s, -500, -500, ground);
    sluisTile(s);
    // The draped overlay shares the base surface, so omit the input ribbons.
    const mesh = new TrafficTile(-500, -500, { ...s, op: undefined, oi: undefined });
    const pools = new Set<number>();
    let gap = 0,
      slope = 0;
    for (let i = 0; i < s.wp.length; i += 4) {
      const x = s.wp[i] / 16 - 500,
        z = s.wp[i + 2] / 16 - 500;
      if (x < -111 || x > -87 || z < -721 || z > -710) continue;
      const water = s.wp[i + 1] / 16;
      expect(water).toBe(x < -102 ? 18.9375 : x > -90 ? 18.75 : 19);
      pools.add(water);
    }
    expect(pools.size).toBe(3);
    for (const span of sluisSpans)
      for (const d of [-0.49, 0, 0.49]) {
        let previous: number | undefined;
        for (let z = -728; z < -703; z += 0.025) {
          const [a, b, , y] = sluisSection(span, z),
            x = (a + b) / 2 + d;
          const h = floor(x, z);
          gap = Math.max(gap, Math.abs(h - mesh.elevation(x, z, true)!));
          if (previous !== undefined) slope = Math.max(slope, Math.abs(h - previous) / 0.025);
          if (z >= span[1][2] && z <= span[3][2]) {
            if (h < 19.625 || Math.abs(h - y) > 0.0001) throw Error('Deck level at ' + [x, z, h]);
          }
          previous = h;
        }
      }
    expect(slope).toBeLessThan(0.065);
    expect(gap).toBeLessThan(0.0001);
    const {
      s: { t },
    } = decodeTile(read('t/-1_0'));
    sluisTrees(t, ground);
    for (let i = 0; i < t.length; i += 4) {
      const x = t[i] / 16 - 500,
        z = t[i + 2] / 16 - 500;
      if (sluisPaving(x, z)) throw Error('Tree on paving at ' + [x, z]);
    }
  },
);
