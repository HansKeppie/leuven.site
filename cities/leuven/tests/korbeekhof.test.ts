import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { courtHouses, courtPosts, kx, kz } from '../../../shared/korbeekhof.ts';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { oudebaanRoofs } from '../../../shared/oudebaanFronts.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { courtFront } from '../../../web/src/game/korbeekhof.ts';
import { playableGrid } from './playableGrid.ts';

it('keeps both lanes open round the planted beds, from the entrance to the turning head', () => {
  const nav = playableGrid();
  const route = [
    [69, 106],
    [59, 87],
    [54, 79],
    [51, 77],
    [41, 73.6],
    [38, 70.2],
    [23.25, 43],
    [13.12, 44.98],
    [11.28, 44.1],
    [9.83, 41],
    [2.65, 20],
    [-3.9, 1.4],
    [-11.9, -15],
    [-14.45, -23],
    [-7, -9],
    [-2, -3.6],
    [1.28, -2.36],
    [5, 4.1],
    [24.52, 40.46],
    [24.5, 43.75],
    [38, 70.2],
  ];
  for (let j = 1; j < route.length; j++) {
    const [u, v] = route[j - 1],
      [a, b] = route[j],
      n = Math.ceil(Math.hypot(a - u, b - v) / 0.12);
    for (let i = 0; i <= n; i++) {
      const x = kx + u + ((a - u) * i) / n,
        z = kz + v + ((b - v) * i) / n;
      expect(nav.positionOpen({ x, z }), x + ',' + z).toBe(true);
      expect(oudebaanSurface(x, z)).toBe('street');
    }
  }
  for (const [x, z] of courtPosts) {
    expect(oudebaanSurface(kx + x, kz + z)).toBe('path');
    expect(nav.positionOpen({ x: kx + x, z: kz + z })).toBe(false);
  }
  expect(nav.positionOpen({ x: kx + 8.6, z: kz + 45 })).toBe(false);
  for (const [x, z, kind] of [
    [4, 11, 'grass'],
    [8, 19.5, 'path'],
    [13, 28, 'path'],
    [15, 38, 'grass'],
  ] as const)
    expect(oudebaanSurface(kx + x, kz + z)).toBe(kind);
});

it('fits the doors and glazing to the wall and keeps the two breaks in the western row', () => {
  expect(courtHouses).toHaveLength(14);
  for (const house of courtHouses) {
    const [x, z, u, v] = house.ring;
    const { body, glass, bell } = courtFront(house);
    const half = Math.hypot(u - x, v - z) / 2;
    expect(Math.abs(bell)).toBeLessThan(half - 0.28);
    for (const g of [body, glass]) {
      g.computeBoundingBox();
      const box = g.boundingBox!;
      expect(g.attributes.position.array.every(Number.isFinite)).toBe(true);
      expect(box.min.x).toBeGreaterThan(-half - 0.45);
      expect(box.max.x).toBeLessThan(half + 0.45);
      expect(box.max.z).toBeLessThan(0.91);
      expect(box.max.y).toBeGreaterThan(4);
      expect(box.max.y).toBeLessThan(house.top - house.base + house.rise + 0.48);
      g.dispose();
    }
    if (house.number % 2 === 0 || house.number === 27 || house.number === 21) continue;
    const next = courtHouses.find((h) => h.number === house.number + 2)!;
    const gap = Math.hypot(u - next.ring[0], v - next.ring[1]);
    if ([17, 11].includes(house.number)) expect(gap).toBeGreaterThan(5);
    else {
      expect(gap).toBe(0);
      expect(house.ring.slice(4, 6)).toEqual(next.ring.slice(6));
      expect(house.top + house.rise).toBe(next.top + next.rise);
    }
  }
});

for (const kind of ['b', 'm']) {
  const file = join(tilesDir(), kind, '4_-3.bin.gz');
  it.runIf(tilesCity() === 'leuven' && existsSync(file))(
    'fits all 14 Korbeekhof homes without changing nearby garages in ' + kind,
    () => {
      const bytes = Uint8Array.from(gunzipSync(readFileSync(file))).buffer;
      const raw = decodeTile(bytes).s;
      const { s } = decodeTile(bytes, kind === 'b');
      if (kind === 'm') oudebaanRoofs(s, 4500);
      const changed: number[] = [];
      for (let j = 0; j < raw.p.length; j += 4) if (raw.p[j] >= -1600 && raw.a[j] !== s.a[j]) changed.push(j);
      expect(changed).toHaveLength(kind === 'b' ? 146 : 168);
      for (const h of courtHouses) {
        const group = changed.filter((i) => raw.a[i + 1] === h.key);
        expect(group, h.number.toString()).toHaveLength(kind === 'b' && h.rise ? 10 : 12);
        expect(group.at(-1)).toBe(group[0] + 4 * (group.length - 1));
        expect(group.slice(0, 4).flatMap((i) => [s.p[i] / 16 + 60, s.p[i + 2] / 16 + 440])).toEqual(h.ring.slice(0, 8));
        const heights = group.map((i) => s.p[i + 1] / 16);
        expect(Math.max(...heights)).toBeCloseTo(h.top + h.rise * (kind === 'b' ? 1 : 0.42), 1);
        if (kind === 'm') continue;
        expect(heights.slice(4, 8)).toEqual(Array(4).fill(h.top));
        const west = Math.min(...group.map((i) => raw.p[i] / 4)),
          north = -Math.min(...group.map((i) => raw.p[i + 2] / 4));
        const meta = s.info.findIndex(
          (v: number, i: number) => i % 7 === 0 && Math.abs(v - west) <= 1 && Math.abs(s.info[i + 3] - north) <= 1,
        );
        expect(meta).toBeGreaterThanOrEqual(0);
        expect(s.info[meta + 5]).toBe(Math.round((h.top + h.rise) * 4));
      }
    },
  );
}
