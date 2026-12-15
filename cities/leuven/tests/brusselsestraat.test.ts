import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { brusselsestraatTile, brusselsestraatDeck } from '../../../shared/brusselsestraat.ts';
import { brusselsestraatRails } from '../../../shared/dijle.ts';
import { SurfaceTriangles } from '../../../shared/streetGround.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { playableGrid } from './playableGrid.ts';

describe.runIf(tilesCity() === 'leuven')('Brusselsestraat over the Dijle', () => {
  const read = (name: string) => Uint8Array.from(gunzipSync(readFileSync(join(tilesDir(), name + '.bin.gz')))).buffer;
  it('gives both pavements the same triangles as the visible deck', () => {
    const { s } = decodeTile(read('g/-1_-1'));
    const last = s.si.length - 60;
    brusselsestraatTile(s);
    const drawn: number[] = [];
    for (const i of s.si.subarray(last)) {
      const k = 4 * i;
      if (s.sa[k] !== 21) drawn.push(-500 + s.sp[k] / 16, 500 + s.sp[k + 2] / 16, s.sp[k + 1] / 16);
    }
    const original = new Float32Array(read('bridge-decks'));
    const replaced = brusselsestraatDeck(original);
    expect(drawn.length).toBe(48 * 9);
    expect(Array.from(replaced.subarray(original.length - 36))).toEqual(drawn);
    const deck = new SurfaceTriangles(replaced);
    expect(deck.elevation(-149.25, 2.75)).toBeLessThan(21.4);
    expect(deck.elevation(-148, -8)).toBeDefined();
    expect(deck.elevation(-151, 6)).toBeUndefined();
    expect(deck.elevation(-139, -26)).toBeUndefined();
  });
  it('joins both streets without a step and leaves room to turn up Lei', () => {
    const nav = playableGrid(),
      height = readStreetGround(tilesDir());
    let worst = 0;
    for (const way of [
      [
        [-160, 0],
        [-155.5, 2],
        [-151.1, 3.8],
        [-146.4, 4.7],
        [-142.1, 5.1],
        [-138, 5.4],
      ],
      [
        [-158, -10],
        [-153.5, -8.7],
        [-149, -6.8],
        [-144, -6],
        [-139, -8.4],
        [-134, -11],
      ],
      [
        [-143, -8],
        [-140.3, -17],
        [-138.5, -22.8],
      ],
      [
        [-162, -5.7],
        [-155, -2.4],
        [-149, -0.88],
        [-144, -0.7],
        [-139, -2.33],
        [-134, -6.25],
        [-131.2, -11.15],
      ],
    ]) {
      let y = height(way[0][0], way[0][1]);
      for (let i = 1; i < way.length; i++) {
        const [u, v] = way[i - 1],
          [dx, dz] = [way[i][0] - u, way[i][1] - v];
        const steps = Math.ceil(Math.hypot(dx, dz) / 0.05);
        for (let j = 0; j <= steps; j++) {
          const x = u + (dx * j) / steps,
            z = v + (dz * j) / steps;
          if (!nav.positionOpen({ x, z })) throw Error('Blocked at ' + x + ', ' + z);
          const next = height(x, z);
          worst = Math.max(worst, Math.abs(y - next));
          y = next;
        }
      }
    }
    expect(worst).toBeLessThan(0.006);
  });
  it('blocks the water side of every baluster and railing bay, including the returns', () => {
    const nav = playableGrid();
    expect(brusselsestraatRails.filter((r) => r.name === 'Balustrade')).toHaveLength(6);
    for (const rail of brusselsestraatRails) {
      for (let i = -10; i <= 10; i++) {
        const x = rail.x + (rail.stretch * Math.cos(rail.rotation) * i) / 10,
          z = rail.z - (rail.stretch * Math.sin(rail.rotation) * i) / 10;
        expect(nav.positionOpen({ x, z })).toBe(false);
      }
    }
  });
});
