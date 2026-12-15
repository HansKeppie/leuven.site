import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import {
  allEsplanade,
  esplanadeKerbs,
  esplanadeRoofs,
  esplanadeTrees,
  tableStripes,
} from '../../../shared/esplanade.ts';
import { clearPath } from '../../../shared/game.ts';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { packedMesh, tracePackedMesh } from '../../../shared/packedMesh.ts';
import { alongPhilips as along, localPhilips as local } from '../../../shared/philipsSouth.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { PhilipsPath } from '../../../web/src/game/philipsTraffic.ts';
import type { StreetRoute } from '../../../web/src/game/routes.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();
it('links five corner buildings to their own pavements', () => {
  for (const home of allEsplanade) {
    const door = home.point(home.door, 1.3);
    const { u, v } = local(door.x, door.z);
    const start = home.number === 2 ? along(u, 337.4) : along(home.number % 2 ? 5.7 : -3.41, v);
    expect(clearPath(nav, start, door), String(home.number)).toBe(true);
    expect(nav.positionOpen(home.point(home.door, -0.87))).toBe(false);
    for (let i = 0; i <= 16; i++) {
      const x = start.x + ((door.x - start.x) * i) / 16,
        z = start.z + ((door.z - start.z) * i) / 16;
      expect(oudebaanSurface(x, z)).toBe('path');
    }
  }
  for (const tree of esplanadeTrees) {
    expect(oudebaanSurface(tree.x, tree.z)).toBe('grass');
    expect(nav.positionOpen(tree)).toBe(false);
  }
});
it('keeps walkers and traffic on their sides through the offset in the road', () => {
  const streets: StreetRoute[] = JSON.parse(
    gunzipSync(readFileSync('cities/leuven/static/game/streets.json.gz')).toString(),
  );
  const path = new PhilipsPath(streets.find((s) => s[2] === 'Philipslaan')![3]);
  const distance = path.nearest(along(0, 0)).at;
  for (const direction of [1, -1])
    for (const side of [1.43, 2.41, 4.15, 5.75]) {
      for (let v = 303.31; v < 356.7; v += 0.1) {
        const p = path.at(distance + v, side, direction);
        const street = oudebaanSurface(p.x, p.z);
        const crossing = direction < 0 && v > 325 && v < 342;
        if (
          !nav.positionOpen(p) ||
          (side < 3 ? street !== 'street' : street !== 'path' && !(crossing && street === 'street'))
        )
          throw new Error(JSON.stringify({ direction, side, v, p, street }));
      }
    }
  for (const stripe of tableStripes)
    for (let k = 0; k < stripe.length; k += 2) expect(oudebaanSurface(stripe[k], stripe[k + 1])).toBe('street');
});
const dir = tilesDir();
const bytes = (kind: string, x: number) =>
  Uint8Array.from(gunzipSync(readFileSync(join(dir, kind, x + '_-2.bin.gz')))).buffer;
it.runIf(tilesCity() === 'leuven' && existsSync(join(dir, 'b', '1_-2.bin.gz')))(
  'matches either side of the tile boundary and both levels of detail',
  () => {
    const ends = new Set<string>();
    for (const tx of [1, 2]) {
      const cx = tx * 1000 + 500;
      const { s: g } = decodeTile(bytes('g', tx));
      for (let j = 0; j < g.op.length; j += 4)
        if (g.oa[j] === 30) ends.add([cx + g.op[j] / 16, 1500 + g.op[j + 2] / 16].join(','));
      for (const kind of ['b', 'm']) {
        const { s } = decodeTile(bytes(kind, tx), kind === 'b');
        if (kind === 'm') esplanadeRoofs(s, cx);
        const mesh = packedMesh(s)!;
        const elevation = (x: number, z: number) =>
          tracePackedMesh(mesh, cx, 1500, { x, y: 95, z }, { x: 0, y: -1, z: 0 }, 120, true)?.point.y;
        if (kind === 'b') for (const tree of esplanadeTrees) expect(elevation(tree.x, tree.z)).toBeUndefined();
        for (const h of allEsplanade) {
          if ((h.number === 38) !== (tx === 1)) continue;
          const heights = Array.from({ length: 73 }, (_, j) => {
            const p = h.point(0, -0.12 - j * 0.1);
            return elevation(p.x, p.z)! - h.base;
          });
          expect(Math.max(...heights), String(h.number)).toBeCloseTo(
            kind === 'b' ? h.peak : h.eaves + 0.42 * (h.peak - h.eaves),
            1,
          );
        }
      }
    }
    for (const edge of esplanadeKerbs) {
      expect(ends.has(edge.slice(0, 2).join(','))).toBe(true);
      expect(ends.has(edge.slice(-2).join(','))).toBe(true);
    }
  },
);
