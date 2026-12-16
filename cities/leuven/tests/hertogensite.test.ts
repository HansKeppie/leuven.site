import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { bridgePath, leuvenDecks } from '../../../shared/bridgeApproaches.ts';
import { hertogenDeck, hertogenEdge, hertogenTile } from '../../../shared/brusselsestraat.ts';
import { SurfaceTriangles } from '../../../shared/streetGround.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { TrafficTile } from '../../../web/src/engine/trafficRoads.ts';
import { playableGrid } from './playableGrid.ts';

const routes = [
  [
    [-420, -87],
    [-402, -84],
  ],
  [
    [-419, -89.74],
    [-411.65, -89.08],
    [-405.3, -89.725],
  ],
  [
    [-411.65, -89.08],
    [-410, -91.8],
    [-405.3, -89.725],
  ],
  [
    [-420.11, -83.63],
    [-417.99, -83.14],
    [-410.62, -79.65],
    [-403, -81.02],
  ],
];
function sample(path: number[][], visit: (x: number, z: number) => void) {
  for (let k = 1; k < path.length; k++) {
    const [x, z] = path[k - 1],
      dx = path[k][0] - x,
      dz = path[k][1] - z;
    const steps = Math.ceil(Math.hypot(dx, dz) / 0.05);
    for (let i = 0; i <= steps; i++) visit(x + (dx * i) / steps, z + (dz * i) / steps);
  }
}
it('crosses by both kerbs and the old shop, with no route through the parapet or off the bank', () => {
  const nav = playableGrid();
  for (const route of routes)
    sample(route, (x, z) => {
      if (!nav.positionOpen({ x, z })) throw Error('Blocked at ' + x + ', ' + z);
    });
  // The fish-shop recess belongs to the ground floor, outside the bridge.
  const entrance = { x: -416.5, z: -92 };
  expect(bridgePath(entrance)).toBe(false);
  expect(nav.positionOpen(entrance)).toBe(true);
  sample(hertogenEdge, (x, z) => expect(nav.positionOpen({ x, z })).toBe(false));
  for (const [x, z] of [
    [-414, -78],
    [-415, -77],
    [-411, -74],
    [-414, -94.5],
    [-412, -95.5],
    [-416.5, -94.14],
  ]) {
    expect(bridgePath({ x, z })).toBe(false);
    expect(nav.positionOpen({ x, z }), x + ', ' + z).toBe(false);
  }
});
it.runIf(tilesCity() === 'leuven')(
  'packs the same two pavements and carriageway for pedestrians, traffic and the visible surface',
  () => {
    const read = (name: string) => Uint8Array.from(gunzipSync(readFileSync(join(tilesDir(), name + '.bin.gz')))).buffer;
    const { s } = decodeTile(read('g/-1_0'));
    const old = s.si;
    hertogenTile(s);
    expect(s.si.subarray(0, old.length)).toEqual(old);
    const drawn = [];
    for (const i of s.si.subarray(old.length)) {
      const k = 4 * i;
      if (s.ssurface[i]) drawn.push(-500 + s.sp[k] / 16, -500 + s.sp[k + 2] / 16, s.sp[k + 1] / 16);
    }
    expect(drawn).toHaveLength(6 * 4 * 18);
    expect(Array.from(hertogenDeck(new Float32Array()))).toEqual(drawn);
    const tile = new TrafficTile(-500, -500, s);
    const ground = readStreetGround(tilesDir());
    const deck = new SurfaceTriangles(leuvenDecks(new Float32Array(read('bridge-decks')), ground));
    let step = 0;
    for (const route of routes) {
      let y = ground(route[0][0], route[0][1]);
      sample(route, (x, z) => {
        const next = ground(x, z);
        step = Math.max(step, Math.abs(y - next));
        y = next;
        if (x > -414 && x < -409 && z < -81) {
          expect(deck.elevation(x, z)).toBeCloseTo(next, 4);
          expect(tile.elevation(x, z, true)).toBeCloseTo(next, 4);
        }
      });
    }
    expect(step).toBeLessThan(0.008);
    expect(deck.elevation(-414, -78)).toBeUndefined();
  },
);
