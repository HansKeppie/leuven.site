import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { clearPath } from '../../../shared/game.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import {
  besideCafe,
  bureau,
  cafeTables,
  look,
  parasol,
  patio,
  salonPots,
  smets,
  shopRoofs,
} from '../../../shared/oudebaanShops.ts';
import { packedMesh, tracePackedMesh } from '../../../shared/packedMesh.ts';
import { shopFront } from '../../../web/src/game/oudebaanShops.ts';
import { playableGrid } from './playableGrid.ts';

for (const site of [bureau, look, smets]) {
  it('fits the signs and door at Oudebaan ' + site.number + ' and recovers its public pavement', () => {
    const nav = playableGrid();
    const { body, glass, point, width, door } = shopFront(site);
    for (const g of [body, glass]) {
      g.computeBoundingBox();
      const b = g.boundingBox!;
      expect(b.min.x).toBeGreaterThanOrEqual(-width / 2 - (site === look ? 0.14 : 0.01));
      expect(b.max.x).toBeLessThanOrEqual(width / 2 + (site === bureau ? patio.width + 0.04 : 0.01));
      expect(b.max.z).toBeLessThan(site === look ? 0.708 : 0.61);
      expect(b.max.y).toBeLessThan(site.peak + 0.09);
      g.dispose();
    }
    for (const d of [1.01, 1.35, 1.75, 2.1, 2.45])
      expect(clearPath(nav, point(-width / 2, d), point(width / 2, d))).toBe(true);
    if (site === bureau) {
      expect(width).toBeCloseTo(6.21, 2);
      for (const gap of [-0.31, 0, 0.31]) {
        const outer = patio.width + 1.15 + gap;
        const turn = besideCafe(door + gap, outer);
        const corner = besideCafe(-1.92, outer);
        for (const dir of [-1, 1]) {
          expect(clearPath(nav, corner, point(dir * (width / 2 - 0.16), 1.55 + gap))).toBe(true);
        }
        expect(clearPath(nav, corner, turn)).toBe(true);
        expect(clearPath(nav, turn, besideCafe(door + gap, 0.9))).toBe(true);
        expect(nav.positionOpen(besideCafe(door + gap, -0.23))).toBe(false);
      }
      for (const d of cafeTables) expect(nav.positionOpen(besideCafe(d, 1.58))).toBe(false);
      expect(nav.positionOpen(besideCafe(parasol.depth, parasol.out))).toBe(false);
      for (let d = patio.front; d < patio.length; d += 0.1)
        expect(nav.positionOpen(besideCafe(d, patio.width))).toBe(false);
      return;
    }
    if (site === look) {
      expect(width).toBeCloseTo(4.54, 1);
      for (const u of salonPots) expect(nav.positionOpen(point(u, 0.38))).toBe(false);
    }
    expect(clearPath(nav, point(door, 3), point(door, 1.1))).toBe(true);
    expect(nav.positionOpen(point(door, -0.32))).toBe(false);
  });
  const tx = Math.floor(site.x / 1000),
    ty = Math.floor(-site.z / 1000);
  const cx = tx * 1000 + 500,
    cz = -ty * 1000 - 500;
  for (const kind of ['b', 'm']) {
    const file = join(tilesDir(), kind, tx + '_' + ty + '.bin.gz');
    it.runIf(tilesCity() === 'leuven' && existsSync(file))('fits the roof at ' + site.number + ' in ' + kind, () => {
      const bytes = Uint8Array.from(gunzipSync(readFileSync(file))).buffer;
      const { s } = decodeTile(bytes, kind === 'b');
      if (kind === 'm') shopRoofs(s, cx, cz);
      const mesh = packedMesh(s)!;
      function sample(u: number, d: number) {
        const { x, z } = site.point(u, -d);
        return tracePackedMesh(mesh, cx, cz, { x, y: 90, z }, { x: 0, y: -1, z: 0 }, 120, true)!.point.y - site.base;
      }
      for (const u of [-1.6, 0, 1.6]) {
        expect(sample(u, site === smets ? smets.ridge : 4.66)).toBeCloseTo(
          kind === 'm' ? site.eaves + 0.42 * (site.peak - site.eaves) : site.peak,
          1,
        );
        if (kind === 'b' && site === smets) {
          expect(sample(u, 8.7)).toBeGreaterThan(7.7);
          expect(sample(u, 9.7)).toBeCloseTo(smets.workshop, 2);
          expect(sample(u, 13)).toBeCloseTo(smets.workshop, 2);
        }
        if (kind === 'b') expect(Math.abs(sample(u, 0.1) - site.eaves)).toBeLessThan(0.16);
      }
      if (site !== smets) {
        // Check the free edge in the two city meshes, including the strip
        // that was previously covered by the over-wide roof.
        const sign = site === bureau ? 1 : -1;
        for (const depth of [0.35, 4.52, 8.85]) {
          const hit = (inset: number) => {
            const { x, z } = site.point(sign * (site.width / 2 - inset), -depth);
            return tracePackedMesh(mesh, cx, cz, { x, y: 90, z }, { x: 0, y: -1, z: 0 }, 120, true);
          };
          expect(hit(0.17)).toBeTruthy();
          expect(hit(-0.2)).toBeFalsy();
        }
      }
      if (s.info) {
        const selected = [];
        for (let i = 0; i < s.info.length; i += 7)
          if (
            site.x - cx >= s.info[i] / 4 - 1 &&
            site.x - cx <= s.info[i + 2] / 4 + 1 &&
            cz - site.z >= s.info[i + 1] / 4 - 1 &&
            cz - site.z <= s.info[i + 3] / 4 + 1
          )
            selected.push(s.info[i + 5]);
        expect(selected).toContain(Math.round((site.base + site.peak) * 4));
      }
    });
  }
}
