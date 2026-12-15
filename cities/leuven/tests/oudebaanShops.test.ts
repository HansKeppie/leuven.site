import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { clearPath } from '../../../shared/game.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { bureau, look, smets, shopRoofs } from '../../../shared/oudebaanShops.ts';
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
      expect(b.min.x).toBeGreaterThanOrEqual(-width / 2 - 0.01);
      expect(b.max.x).toBeLessThanOrEqual(width / 2 + 0.01);
      expect(b.max.z).toBeLessThan(site === smets ? 0.61 : 0.59);
      expect(b.max.y).toBeLessThan(site.eaves + 0.05);
      g.dispose();
    }
    for (const d of [1.01, 1.35, 1.75, 2.1, 2.45])
      expect(clearPath(nav, point(-width / 2, d), point(width / 2, d))).toBe(true);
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
