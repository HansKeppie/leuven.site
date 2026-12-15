import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { Object3D } from 'three';
import { it, expect } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { atKerb, centrePosts, centreBays } from '../../../shared/korbeekCentre.ts';
import { centreHomes, centreFrontages, garageWidth, centreRoofs } from '../../../shared/korbeekHomes.ts';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { SurfaceTriangles } from '../../../shared/streetGround.ts';
import { villageFront, overheadCables } from '../../../web/src/game/korbeekCentre.ts';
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
  expect(centreFrontages).toHaveLength(21);
  for (const h of centreFrontages) {
    const front = villageFront(h);
    for (const g of [front.body, front.glass]) {
      g.computeBoundingBox();
      const b = g.boundingBox!;
      expect(Number.isFinite(b.max.y)).toBe(true);
      expect(b.min.x).toBeGreaterThan(-h.width * 0.5 - (h.roof === 'fold' ? 6.63 : 0) - 0.17);
      expect(b.max.x).toBeLessThan(h.width * 0.5 + (h.number === 24 ? garageWidth : 0) + 0.17);
      g.dispose();
    }
    expect(front.bell).toBeLessThan(h.width * 0.5);
    expect(front.bell).toBeGreaterThan(-h.width * 0.5 - (h.roof === 'fold' ? 6.63 : 0));
    expect(Math.sign(Math.cos(h.angle))).toBe(h.number % 2 ? -1 : 1);
  }
});

it('keeps the garage and three stepped entrances solid without blocking the footway', () => {
  const nav = playableGrid();
  for (const [x, z] of [
    [4229.35, 2013.53],
    [4238.53, 2012.89],
    [4240.75, 2012.8],
    [4242.89, 2012.75],
  ]) {
    expect(nav.positionOpen({ x, z: z + 0.43 })).toBe(false);
    const [, path] = atKerb(0, x, -0.78);
    expect(nav.positionOpen({ x, z: path })).toBe(true);
  }
  const pair = centreFrontages.filter((h) => [24, 26].includes(h.number));
  expect(pair.map((h) => h.number)).toEqual([26, 24]);
  expect(pair[0].firstX + Math.cos(pair[0].angle) * pair[0].width).toBeCloseTo(pair[1].firstX);
  expect(pair[1].firstX + Math.cos(pair[1].angle) * pair[1].width + garageWidth).toBeCloseTo(4241.8125);
});

it('sags between the concrete poles and follows changes in terrain height', () => {
  const poles = centrePosts.map(([x, z]) => {
    const p = new Object3D();
    p.position.set(x, 48, z);
    return p;
  });
  const cables = overheadCables(poles);
  cables.regrade();
  const attr = cables.lines.geometry.attributes.position;
  expect(attr.count).toBe((poles.length - 1) * 14 * 4);
  expect(attr.getY(13)).toBeLessThan(attr.getY(0) - 0.4);
  const old = attr.getY(27);
  poles[1].position.y += 0.75;
  cables.regrade();
  expect(attr.getY(27) - old).toBeCloseTo(0.75);
  expect(attr.getY(27)).toBe(attr.getY(56));
  cables.lines.geometry.dispose();
  cables.lines.material.dispose();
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
        function height(u: number, d: number) {
          const x = h.x - d * Math.sin(h.angle) + u * Math.cos(h.angle);
          const z = h.z - d * Math.cos(h.angle) - u * Math.sin(h.angle);
          return Math.max(...surfaces.map((s) => s.elevation(x, z) ?? -Infinity));
        }
        // The middle of the garage now passes under the lower hip. The
        // main ridge is 3.32 m to the east of the garage centreline.
        let top = -Infinity;
        for (let d = 0.13; d < h.depth - 0.15; d += 0.05) top = Math.max(top, height(h.roof === 'fold' ? -3.32 : 0, d));
        if (kind === 'b' && h.roof === 'fold') {
          expect(height(0, 4)).toBeCloseTo(h.base + h.eaves + 0.45 * (h.peak - h.eaves), 1);
          expect(height(-6.48, 2.95)).toBeLessThan(h.base + h.eaves + 0.19);
        }
        if (kind === 'b' && h.roof === 'front') {
          expect(height(0, 0.27)).toBeGreaterThan(h.base + h.peak - 0.1);
          expect(height(0.46 * h.width, 0.27)).toBeLessThan(h.base + h.eaves + 0.56);
        }
        // A reversed ridge leaves a triangular gap on one side of the roof.
        if (kind === 'b' && h.roof === 'gable') {
          for (const side of [-1, 1]) {
            const y = height(h.width * 0.361 * side, h.depth * 0.25);
            expect(y, h.number + ' side ' + side).toBeCloseTo(h.base + h.eaves + 0.5 * (h.peak - h.eaves), 0);
          }
        }
        const target = h.base + h.eaves + (kind === 'b' ? 1 : 0.42) * (h.peak - h.eaves);
        expect(Math.abs(top - target), h.number + ' at ' + top + ' expected ' + target).toBeLessThan(0.065);
      }
    },
  );
}
