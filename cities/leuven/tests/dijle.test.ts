import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { dreefTrees, stadiumPoint, stadiumRoof } from '../../../shared/denDreef.ts';
import { dijleRails } from '../../../shared/dijle.ts';
import { campusBridgeTile } from '../../../shared/sportcampus.ts';
import { SurfaceTriangles } from '../../../shared/streetGround.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { Path } from '../../../web/src/game/routes.ts';
import { dijleWalk } from './dijleWalk.ts';
import { playableGrid } from './playableGrid.ts';

const tiles = tilesDir();
const file = join(tiles, 'g', '-1_-2.bin.gz');
const live = tilesCity() === 'leuven' && existsSync(file);
const path = new Path(dijleWalk);

it('leaves room beside the rails from the Finse Piste to the stadium steps', () => {
  const nav = playableGrid();
  for (const rail of dijleRails) expect(nav.positionOpen(rail)).toBe(false);
  for (let d = 0; d < path.length; d += 0.1) {
    for (const side of [-0.4, 0, 0.4]) {
      const p = path.at(d, side);
      if (!nav.positionOpen(p)) throw Error('Blocked at ' + d + ' m, offset ' + side);
    }
  }
});

it('ends the ticket wing before the river bend', () => {
  const nav = playableGrid();
  for (const [u, d, open] of [
    [-21, 70, true],
    [-16, 64, false],
    [-12, 72, false],
  ] as const) {
    const p = stadiumPoint(u, d);
    expect(nav.positionOpen(p)).toBe(open);
    expect(stadiumRoof(p.x, p.z) === -Infinity).toBe(open);
  }
});

it.runIf(live)('crosses water only on visible decks, with matching foot height and no curb at either end', () => {
  const floor = readStreetGround(tiles);
  const s = decodeTile(Uint8Array.from(gunzipSync(readFileSync(file))).buffer).s;
  campusBridgeTile(s);
  function triangles(ids: ArrayLike<number>, positions: ArrayLike<number>) {
    const points = [];
    for (let j = 0; j < ids.length; j++) {
      const i = ids[j] * 4;
      points.push(-500 + positions[i] / 16, 1500 + positions[i + 2] / 16, positions[i + 1] / 16);
    }
    return new SurfaceTriangles(Float32Array.from(points));
  }
  const water = triangles(s.wi!, s.wp!),
    // Only compare the top paving. Concrete fascia extends into the banks below grade.
    deck = triangles(
      Array.from(s.si as Uint16Array | Uint32Array).filter((id) => s.sa![id * 4] !== 38),
      s.sp!,
    );
  for (const [x, z] of dreefTrees) {
    for (const [dx, dz] of [
      [0, 0],
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      expect(water.elevation(x + dx, z + dz), 'Tree on the Dijle at ' + [x, z]).toBeUndefined();
    }
  }
  for (const rail of dijleRails.filter((r) => r.z > 1200))
    expect(Math.abs(rail.y - floor(rail.x, rail.z))).toBeLessThan(0.045);
  for (const side of [-0.4, 0, 0.4]) {
    let crossings = 0,
      onDeck = false;
    let last = floor(...dijleWalk[0]);
    for (let d = 0; d < path.length; d += 0.1) {
      const { x, z } = path.at(d, side);
      const y = floor(x, z);
      if (Math.abs(y - last) > 0.1) throw Error('Step at ' + d + ' m, offset ' + side);
      last = y;
      const river = water.elevation(x, z);
      const top = deck.elevation(x, z);
      // The middle span crosses a weir with no visible water beneath the deck.
      if (!onDeck && top !== undefined) crossings++;
      onDeck = top !== undefined;
      if (river !== undefined && (top === undefined || top <= river)) throw Error('Wet at ' + d + ' m');
      if (top !== undefined && Math.abs(top - y) > 0.06) throw Error('Deck mismatch at ' + d + ' m, offset ' + side);
    }
    expect(crossings).toBe(3);
  }
});
