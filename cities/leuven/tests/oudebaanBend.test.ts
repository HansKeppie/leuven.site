import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { it, expect } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { bendX, bendZ, bendHouses, bendKerbs, bendBays } from '../../../shared/oudebaanBend.ts';
import { rondX, rondZ, rondKerbs } from '../../../shared/rondelaan.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { oudebaanRoofs } from '../../../shared/oudebaanFronts.ts';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { bendFront } from '../../../web/src/game/oudebaanBend.ts';
import { playableGrid } from './playableGrid.ts';

const dir = tilesDir();
const nav = playableGrid();
it('joins the Rondelaan kerbs, keeping both footways and the through lane clear at the parking strips', () => {
  for (const [a, b] of [
    [bendKerbs[0].slice(-2), rondKerbs[0]],
    [bendKerbs[1], rondKerbs.at(-1)!.slice(-2)],
  ]) {
    expect(a[0] + bendX).toBeCloseTo(b[0] + rondX);
    expect(a[1] + bendZ).toBeCloseTo(b[1] + rondZ);
  }
  for (let u = -44; u < 35; u += 0.25) {
    const x = bendX + u,
      z = bendZ + 1.1 - 0.537 * u;
    for (const d of [-4.6, -0.46, 0, 0.46, 4.3]) {
      expect(oudebaanSurface(x, z + d)).toBe(Math.abs(d) < 1 ? 'street' : 'path');
      expect(nav.positionOpen({ x, z: z + d }), JSON.stringify([x, z + d])).toBe(true);
    }
    if (bendBays.some(([a, b]) => u >= a && u <= b)) expect(oudebaanSurface(x, z - 2.7)).toBe('street');
  }
  expect(nav.positionOpen({ x: 3912, z: 2100 })).toBe(false);
});
it('keeps seven distinct fitted fronts aligned to their wall and sunlight facing the street', () => {
  for (const house of bendHouses) {
    const f = bendFront(house);
    const [x, z, u, v] = house.front;
    const width = Math.hypot(u - x, v - z);
    expect(Math.cos(f.angle) * width).toBeCloseTo(u - x);
    expect(-Math.sin(f.angle) * width).toBeCloseTo(v - z);
    expect(Math.sign(Math.cos(f.angle))).toBe(house.number % 2 ? -1 : 1);
    for (const g of [f.body, f.glass]) {
      g.computeBoundingBox();
      const box = g.boundingBox!;
      expect(box.min.x).toBeGreaterThan(-width / 2 - 0.02);
      expect(box.max.x).toBeLessThan(width / 2 + 0.02);
      expect(box.max.z).toBeLessThan(1);
      expect(box.max.y).toBeLessThan(house.eaves + house.rise);
      expect(g.attributes.position.array.every(Number.isFinite)).toBe(true);
      g.dispose();
    }
  }
});
it.runIf(tilesCity() === 'leuven' && existsSync(join(dir, 'height.bin.gz')))(
  'follows the fall towards Vengerstraat without a step at the seam',
  () => {
    const height = readStreetGround(dir);
    const h = (x: number) => height(bendX + x, bendZ + 1.1 - 0.537 * x);
    const drop = h(35) - h(-44);
    expect(drop).toBeGreaterThan(0.55);
    expect(drop).toBeLessThan(0.75);
    for (let x = -44; x < 36; x += 0.25) expect(Math.abs(h(x + 0.25) - h(x))).toBeLessThan(0.012);
  },
);
for (const kind of ['b', 'm']) {
  const file = join(dir, kind, '3_-3.bin.gz');
  it.runIf(tilesCity() === 'leuven' && existsSync(file))(
    'keeps the Vengerstraat corner wall clear of the pavement in ' + kind,
    () => {
      const bytes = Uint8Array.from(gunzipSync(readFileSync(file))).buffer;
      const { s } = decodeTile(bytes, kind === 'b');
      if (kind === 'm') oudebaanRoofs(s, 3500);
      let count = 0;
      for (let i = 0; i < s.p.length; i += 4) {
        const x = 3500 + s.p[i] / 16,
          z = 2500 + s.p[i + 2] / 16;
        if (s.a[i + 1] !== 169 || Math.abs(x - 3917) > 11 || Math.abs(z - 2101) > 12) continue;
        expect(z - bendZ + 0.537 * (x - bendX)).toBeGreaterThan(6.1);
        count++;
      }
      expect(count).toBe(kind === 'b' ? 28 : 12);
    },
  );
}
