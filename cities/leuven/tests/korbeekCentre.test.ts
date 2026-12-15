import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { it, expect } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { atKerb, centrePosts, centreBays } from '../../../shared/korbeekCentre.ts';
import { centreHomes, centreRoofs } from '../../../shared/korbeekHomes.ts';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { SurfaceTriangles } from '../../../shared/streetGround.ts';
import { villageFront } from '../../../web/src/game/korbeekCentre.ts';
import { playableGrid } from './playableGrid.ts';

it('keeps the parking paint inside the kerbs and both pavements open beside the poles', () => {
  const nav = playableGrid();
  for (const [x, z] of centrePosts) expect(nav.positionOpen({ x, z })).toBe(false);
  for (const [side, a, b] of centreBays) {
    for (let x = a; x <= b; x += 0.1)
      for (const d of [0.15, 2.2]) {
        const [, z] = atKerb(side, x, d);
        expect(oudebaanSurface(x, z)).toBe('street');
      }
  }
  for (const side of [0, 1])
    for (let x = 4101.6; x < 4318; x += 0.12) {
      const [, z] = atKerb(side, x, -0.78);
      if (oudebaanSurface(x, z) !== 'path' || !nav.positionOpen({ x, z })) throw Error(JSON.stringify({ x, z }));
    }
});

it('centres each assembled wall on its tile edge with the doors facing the road', () => {
  expect(centreHomes.length).toBe(20);
  for (const h of centreHomes) {
    const front = villageFront(h);
    for (const g of [front.body, front.glass]) {
      g.computeBoundingBox();
      const b = g.boundingBox!;
      expect(Number.isFinite(b.max.y)).toBe(true);
      expect(b.min.x).toBeGreaterThan(-h.width * 0.5 - (h.roof === 'fold' ? 6.63 : 0) - 0.17);
      expect(b.max.x).toBeLessThan(h.width * 0.5 + 0.17);
      g.dispose();
    }
    expect(Math.abs(front.bell)).toBeLessThan(h.width * 0.5);
    expect(Math.sign(Math.cos(h.angle))).toBe(h.number % 2 ? -1 : 1);
  }
});

const dir = tilesDir();
for (const kind of ['b', 'm']) {
  it.runIf(tilesCity() === 'leuven' && existsSync(join(dir, kind, '4_-3.bin.gz')))(
    'matches the street and garden roof heights on both sides of z=2000 at detail ' + kind,
    () => {
      const surfaces: SurfaceTriangles[] = [];
      for (const cz of [1500, 2500]) {
        const bytes = gunzipSync(readFileSync(join(dir, kind, '4_' + Math.floor(-cz / 1000) + '.bin.gz')));
        const { s } = decodeTile(Uint8Array.from(bytes).buffer, kind === 'b');
        if (kind === 'm') centreRoofs(s, cz);
        const triangles: number[] = [];
        for (const v of s.i) {
          const j = v * 4;
          triangles.push(4500 + s.p[j] / 16, cz + s.p[j + 2] / 16, s.p[j + 1] / 16);
        }
        surfaces.push(new SurfaceTriangles(Float32Array.from(triangles)));
      }
      for (const h of centreHomes) {
        // Sample the mesh itself. The return wing on 33 folds over a six-corner plan.
        let top = -Infinity;
        for (let d = 0.13; d < h.depth - 0.15; d += 0.05) {
          const x = h.x - d * Math.sin(h.angle),
            z = h.z - d * Math.cos(h.angle);
          for (const s of surfaces) top = Math.max(top, s.elevation(x, z) ?? -Infinity);
        }
        const target = h.base + h.eaves + (kind === 'b' ? 1 : 0.42) * (h.peak - h.eaves);
        expect(Math.abs(top - target), h.number + ' at ' + top + ' expected ' + target).toBeLessThan(0.065);
      }
    },
  );
}
