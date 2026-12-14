import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { finseLoop, onFinsePiste, trailWidth, trailTrees } from '../../../shared/finse.ts';
import { onSportkotTrack, sportkotTrees } from '../../../shared/sportkot.ts';
import { hallGround, indoorTrees } from '../../../shared/indoor.ts';
import { SurfaceTriangles } from '../../../shared/streetGround.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { Path } from '../../../web/src/game/routes.ts';
import { trailTexture } from '../../../web/src/engine/finse.ts';
import { playableGrid } from './playableGrid.ts';

const lap = new Path(finseLoop);
const nav = playableGrid();
it('returns to the fork beside the rugby field, clear of the oval, tennis fences and halls', () => {
  expect(lap.length).toBeCloseTo(1044.14, 1);
  expect(finseLoop[0]).toEqual(finseLoop.at(-1));
  for (let i = 0; i < lap.length; i += 0.2) {
    for (const side of [-0.75, 0, 0.75]) {
      const { x, z } = lap.at(i, side);
      if (
        !nav.positionOpen({ x, z }) ||
        !onFinsePiste(x, z) ||
        onSportkotTrack(x, z, true) ||
        hallGround(x, z) === 'street'
      )
        throw Error(JSON.stringify({ i, x, z, side }));
    }
  }
  expect(onFinsePiste(-646, 1290)).toBe(false);
});
it('keeps the woodchip surface continuous through the bends and off the field', () => {
  const map = trailTexture().image;
  const pixels = map.data;
  if (!pixels) throw Error('Missing trail texture');
  const value = (x: number, z: number) => pixels[Math.floor((z - 1180) * 3) * map.width + Math.floor((x + 875) * 3)];
  for (let i = 0; i < lap.length; i += 0.25) {
    const { x, z } = lap.at(i);
    if (value(x, z) < 220) throw Error('trail gap at ' + i);
  }
  expect(value(-646, 1290)).toBe(0);
});

const tiles = tilesDir();
function tile(level: string) {
  return decodeTile(Uint8Array.from(gunzipSync(readFileSync(join(tiles, level, '-1_-2.bin.gz')))).buffer).s;
}
it.runIf(tilesCity() === 'leuven' && existsSync(join(tiles, 'g', '-1_-2.bin.gz')))(
  'stays clear of the actual Dijle water triangles along both edges',
  () => {
    const { wp, wi } = tile('g');
    const vertices = new Float32Array(wi.length * 3);
    for (const [i, index] of wi.entries()) {
      vertices[i * 3] = -500 + wp[index * 4] / 16;
      vertices[i * 3 + 1] = 1500 + wp[index * 4 + 2] / 16;
      vertices[i * 3 + 2] = wp[index * 4 + 1] / 16;
    }
    const water = new SurfaceTriangles(vertices);
    for (let i = 0; i < lap.length; i += 0.15)
      for (const side of [-trailWidth / 2, 0, trailWidth / 2]) {
        const { x, z } = lap.at(i, side);
        if (water.elevation(x, z) !== undefined) throw Error(JSON.stringify({ x, z, i, side }));
      }
  },
);

it.runIf(tilesCity() === 'leuven' && existsSync(join(tiles, 't', '-1_-2.bin.gz')))(
  'shades the junctions without trunks in the jogging line or lanes',
  () => {
    const floor = () => 23;
    const data = indoorTrees(sportkotTrees(tile('t').t, -500, 1500), -500, 1500, floor);
    const trees = trailTrees(data, -500, 1500, floor);
    const junctions = [0, 197, 271, 415, 698, 904, 990].map((d) => ({ ...lap.at(d), count: 0 }));
    for (let i = 0; i < trees.length; i += 4) {
      const x = -500 + trees[i] / 16,
        z = 1500 + trees[i + 2] / 16;
      if (onFinsePiste(x, z, 0.6) || onSportkotTrack(x, z, true)) throw Error('obstruction at ' + [x, z]);
      for (const node of junctions) if (Math.hypot(node.x - x, node.z - z) < 18) node.count++;
    }
    for (const node of junctions) expect(node.count, JSON.stringify(node)).toBeGreaterThanOrEqual(2);
  },
);
