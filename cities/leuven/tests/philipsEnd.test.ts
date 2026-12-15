import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { crossingLamp, endPole, endKerbs, endSigns, endTrees, endZebra } from '../../../shared/philipsEnd.ts';
import { uphill } from '../../../shared/philipsNorth.ts';
import { clearPath } from '../../../shared/game.ts';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { packedMesh, tracePackedMesh } from '../../../shared/packedMesh.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { PhilipsPath } from '../../../web/src/game/philipsTraffic.ts';
import { neighbourhoodName } from '../../../web/src/game/oudebaanStreets.ts';
import type { StreetRoute } from '../../../web/src/game/routes.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();
const streets: StreetRoute[] = JSON.parse(
  gunzipSync(readFileSync('cities/leuven/static/game/streets.json.gz')).toString(),
);
const path = new PhilipsPath(streets.find((s) => s[2] === 'Philipslaan')![3]);
it('keeps the name of the through road and picks up each side street after turning', () => {
  expect(path.length).toBeCloseTo(821, 0);
  const names: string[] = [];
  for (let d = 0; d < path.length; d += 0.1) {
    const { x, z } = path.at(d);
    const name = neighbourhoodName(x, z);
    if (names.at(-1) !== name) names.push(name);
  }
  expect(names).toEqual(['Hoegaardsestraat', 'Philipslaan', 'Oudebaan', 'Philipslaan', 'Tiensesteenweg']);
  for (const [x, z, name] of [
    [1762.7, 1614.84, 'Spaanse-Burchtlaan'],
    [2011.53, 1499.36, 'Esplanadelaan'],
    [2095.27, 1457.71, 'Spaanse-Kroonlaan'],
    [2225.64, 1263.4, 'Philipslaan'],
    [2285.51, 1161, 'Tiensesteenweg'],
    [2344.87, 1185.28, 'Tiensesteenweg'],
    [2215.4, 1399.8, 'Oudebaan'],
    [0, 0, ''],
  ] as const)
    expect(neighbourhoodName(x, z), x + ',' + z).toBe(name);
});
it('keeps vehicle routes on asphalt and pedestrians clear of obstacles across all 821 metres', () => {
  for (const side of [0, 1.43, 2.41, 4.15, 5.75])
    for (const direction of [1, -1]) {
      let previous = path.at(0, side, direction);
      for (let d = 0.05; d < path.length; d += 0.1) {
        const q = path.at(d, side, direction);
        const surface = oudebaanSurface(q.x, q.z);
        const delta = Math.hypot(previous.x - q.x, previous.z - q.z);
        if (!nav.positionOpen(q) || delta > 0.18 || (surface !== 'street' && !(side >= 3.25 && surface === 'path'))) {
          throw new Error(JSON.stringify({ direction, side, d, q, surface, delta }));
        }
        // Test the corners too. At the narrow return onto Oudebaan
        // a hub can be inside the line even with a wheel on the kerb.
        if (side > 0 && side < 3.25 && d >= 3 && d < 818) {
          const c = Math.cos(q.heading),
            s = Math.sin(q.heading);
          for (const end of [-1, 0, 1])
            for (const sign of [-1, 1]) {
              const length = end * (side < 2 ? 2.16 : 0.66),
                width = sign * (side < 2 ? 0.92 : 0.252);
              const x = q.x + length * s + width * c,
                z = q.z + length * c - width * s;
              if (oudebaanSurface(x, z) !== 'street') throw new Error(JSON.stringify({ direction, side, d, x, z }));
            }
        }
        previous = q;
      }
    }
});
it('leaves room through the refuge and both pedestrian crossings', () => {
  for (const lamp of [crossingLamp, endPole]) expect(nav.positionOpen(lamp)).toBe(false);
  expect(clearPath(nav, uphill(-38.83, 234.78), uphill(-37.98, 242.38))).toBe(true);
  expect(clearPath(nav, uphill(-37.98, 242.38), uphill(-38.22, 251.62))).toBe(true);
  expect(clearPath(nav, uphill(-4.54, 238.7), uphill(3.57, 238.73))).toBe(true);
  // Keep the walk around the corner open past the give-way post.
  expect(clearPath(nav, uphill(3.57, 238.73), uphill(3.25, 233.48))).toBe(true);
  expect(clearPath(nav, uphill(-4.53, 233.71), uphill(-4.54, 238.7))).toBe(true);
  for (const mark of endZebra)
    for (let i = 0; i < mark.length; i += 2) expect(oudebaanSurface(mark[i], mark[i + 1])).toBe('street');
  for (const { x, z } of endSigns) {
    expect(nav.positionOpen({ x, z })).toBe(false);
    expect(oudebaanSurface(x, z)).toBe('path');
  }
  for (const tree of endTrees) {
    expect(oudebaanSurface(tree.x, tree.z)).toBe('grass');
    expect(nav.positionOpen(tree)).toBe(false);
  }
});
const dir = tilesDir();
it.runIf(tilesCity() === 'leuven' && existsSync(join(dir, 'g', '2_-2.bin.gz')))(
  'meets both sides of Tiensesteenweg and keeps the new trees outside the buildings',
  () => {
    const tile = (layer: string) =>
      decodeTile(Uint8Array.from(gunzipSync(readFileSync(join(dir, layer, '2_-2.bin.gz')))).buffer, layer === 'b').s;
    const mesh = packedMesh(tile('b'))!;
    for (const p of endTrees)
      expect(tracePackedMesh(mesh, 2500, 1500, { ...p, y: 95 }, { x: 0, y: -1, z: 0 }, 120, true)).toBeFalsy();
    const { op, oa } = tile('g');
    const edges = new Set<string>();
    for (let i = 0; i < op.length; i += 4)
      if (oa[i] === 30 || oa[i] === 31) edges.add([2500 + op[i] / 16, 1500 + op[i + 2] / 16].join(','));
    for (const edge of endKerbs) {
      expect(edges.has(edge.slice(0, 2).join(','))).toBe(true);
      expect(edges.has(edge.slice(-2).join(','))).toBe(true);
    }
  },
);
