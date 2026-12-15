import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { clearPath } from '../../../shared/game.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import {
  cornerPair,
  cyclePortal,
  hx,
  hz,
  loweredCrossings,
  portalLength,
  shop84,
  underpassCeiling,
  westEndKerbs,
  westEndRoofs,
  westEndTrees,
} from '../../../shared/hoegaard.ts';
import { packedMesh, tracePackedMesh } from '../../../shared/packedMesh.ts';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { gardenGround } from '../../../web/src/engine/oudebaan.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();
const point = (u: number, v: number) => ({ x: hx + u, z: hz + v });
it('keeps three crossing points clear and the tunnel passable both ways', () => {
  for (const [x, z, u, v] of loweredCrossings) {
    expect(clearPath(nav, point(x, z), point(u, v))).toBe(true);
    expect(oudebaanSurface(hx + (x + u) / 2, hz + (z + v) / 2)).toBe('street');
  }
  for (const i of [-0.54, 0, 0.54]) {
    expect(clearPath(nav, cyclePortal.point(i, 10), cyclePortal.point(i, -portalLength - 2))).toBe(true);
  }
  for (let d = -portalLength; d < 9; d += 0.3) {
    const pos = cyclePortal.point(0, d);
    expect(oudebaanSurface(pos.x, pos.z)).toBe('path');
    expect(underpassCeiling({ ...pos, y: cyclePortal.base + 2.7 })).toBe(false);
    if (d > 0) continue;
    expect(underpassCeiling({ ...pos, y: cyclePortal.base + 3.16 })).toBe(true);
    for (const x of [-1.46, 1.46, -5, 5]) expect(nav.positionOpen(cyclePortal.point(x, d))).toBe(false);
  }
  for (const [u, v] of westEndTrees) {
    const p = point(u, v);
    expect(oudebaanSurface(p.x, p.z)).toBe('grass');
    expect(nav.positionOpen(p)).toBe(false);
    const c = Math.cos(cyclePortal.angle),
      s = Math.sin(cyclePortal.angle);
    expect((p.x - cyclePortal.x) * s + (p.z - cyclePortal.z) * c).toBeGreaterThan(1.7);
  }
});
const dir = tilesDir();
const tile = (kind: string) => join(dir, kind, '1_-2.bin.gz');
const bytes = (kind: string) => Uint8Array.from(gunzipSync(readFileSync(tile(kind)))).buffer;
it.runIf(tilesCity() === 'leuven' && existsSync(tile('g')))(
  'joins all six road edges and the paving to the visible slopes',
  () => {
    const { s } = decodeTile(bytes('g'));
    for (const kerb of westEndKerbs) {
      for (const [u, v] of [kerb.slice(0, 2), kerb.slice(-2)]) {
        let matched = false;
        for (let i = 0; i < s.op.length; i += 4)
          if (s.oa[i] === 30 && s.op[i] === 16 * (hx + u - 1500) && s.op[i + 2] === 16 * (hz + v - 1500))
            matched = true;
        expect(matched).toBe(true);
      }
    }
    const floor = readStreetGround(dir);
    const { qp, qa } = gardenGround(s, 1500, 1500)!;
    const k = 32767 / 16;
    let gap = 0,
      table = 0;
    for (let i = 0; i < qp.length; i += 4) {
      const x = 1500 + qp[i] * k,
        z = 1500 + qp[i + 2] * k;
      gap = Math.max(gap, Math.abs(qp[i + 1] * k - floor(x, z)));
      if (qa[i + 3] === 253) table++;
    }
    expect(gap).toBeLessThan(0.003);
    expect(table).toBeGreaterThan(12);
  },
);
for (const kind of ['b', 'm']) {
  it.runIf(tilesCity() === 'leuven' && existsSync(tile(kind)))(
    'aligns the ridge across 121 and 123 and keeps the lower rear of 84 in ' + kind,
    () => {
      const { s } = decodeTile(bytes(kind), kind === 'b');
      if (kind === 'm') westEndRoofs(s);
      const mesh = packedMesh(s)!;
      for (const h of [shop84, ...cornerPair]) {
        const sample = (d: number) => {
          const { x, z } = h.point(0, -d);
          return tracePackedMesh(mesh, 1500, 1500, { x, y: 80, z }, { x: 0, y: -1, z: 0 }, 120, true)!.point.y - h.base;
        };
        if (kind === 'm') expect(sample(4), String(h.number)).toBeCloseTo(h.eaves + 0.42 * (h.peak - h.eaves), 1);
        else {
          const peak = Math.max(...Array.from({ length: 94 }, (_, i) => sample(0.12 + 0.1 * i)));
          expect(peak, String(h.number)).toBeCloseTo(h.peak, 1);
          expect(sample(0.12), String(h.number)).toBeLessThan(h.eaves + 0.14);
          if (h === shop84) expect(sample(12)).toBeCloseTo(3.25, 2);
        }
      }
    },
  );
}
