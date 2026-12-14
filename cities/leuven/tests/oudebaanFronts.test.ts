import { cornerHouses } from '../../../shared/rozenlaan.ts';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { clearPath } from '../../../shared/game.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { southFronts, oudebaanRoofs } from '../../../shared/oudebaanFronts.ts';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { houseFront } from '../../../web/src/game/oudebaanFronts.ts';
import { playableGrid } from './playableGrid.ts';

it('fits the brickwork, roof windows and doors within the street wall and keeps the footway open', () => {
  const nav = playableGrid();
  for (const house of southFronts) {
    const { body, glass } = houseFront(house);
    const width = Math.hypot(house.endX - house.x, house.endZ - house.z);
    for (const g of [body, glass]) {
      g.computeBoundingBox();
      const bounds = g.boundingBox!;
      expect(bounds.min.x).toBeGreaterThan(-width / 2 - 0.05);
      expect(bounds.max.x).toBeLessThan(width / 2 + 0.05);
      expect(bounds.min.y).toBeGreaterThan(-0.34);
      expect(bounds.max.y).toBeLessThan(house.eaves + house.rise + 0.75);
      expect(bounds.max.z).toBeLessThan(1.47);
      expect(g.attributes.position.array.every(Number.isFinite)).toBe(true);
      g.dispose();
    }
    expect(glass.boundingBox!.min.z).toBeGreaterThan(0.12);
    expect(glass.boundingBox!.max.y).toBeGreaterThan(5);
    expect(body.boundingBox!.max.y).toBeGreaterThan(house.eaves + house.rise);
  }
  expect(oudebaanSurface(4308.5, 2020)).toBe('path');
  expect(oudebaanSurface(4306, 2020)).toBe('grass');
  const fronts = [
    [4353, 2010.3],
    [4344, 2011],
    [4330, 2013],
    [4316, 2014.6],
    [4308, 2016],
    [4308.72, 2022.7],
  ];
  for (let i = 1; i < fronts.length; i++) {
    const [x, z] = fronts[i - 1],
      [u, v] = fronts[i];
    expect(clearPath(nav, { x, z }, { x: u, z: v })).toBe(true);
  }
});

const dir = tilesDir();
for (const kind of ['b', 'm']) {
  const file = join(dir, kind, '4_-3.bin.gz');
  it.runIf(tilesCity() === 'leuven' && existsSync(file))(
    'restores only the six surveyed Oudebaan roofs in ' + kind,
    () => {
      const bytes = Uint8Array.from(gunzipSync(readFileSync(file))).buffer;
      const raw = decodeTile(bytes).s;
      const { s } = decodeTile(bytes, kind === 'b');
      if (kind === 'm') oudebaanRoofs(s);
      const changed: number[] = [];
      for (let i = 0; i < raw.p.length; i += 4) if (raw.a[i] !== s.a[i]) changed.push(i);
      const n = kind === 'b' ? 10 : 12;
      expect(changed.length).toBe(6 * n);
      for (const h of [...southFronts, ...cornerHouses]) {
        const ids = changed.filter((i) => raw.a[i + 1] === h.key);
        expect(ids).toHaveLength(n);
        expect(ids.every((i) => s.a[i + 2] === Math.round(h.eaves))).toBe(true);
        const ys = ids.map((i) => s.p[i + 1] / 16);
        expect(Math.min(...ys)).toBeLessThan(h.base);
        const top = h.base + h.eaves + h.rise;
        if (kind === 'm') {
          expect(Math.max(...ys)).toBeCloseTo(h.base + h.eaves + 0.42 * h.rise, 1);
          continue;
        }
        expect(ys.filter((y) => y === h.base + h.eaves)).toHaveLength(4);
        expect(ys.filter((y) => y === top)).toHaveLength(2);
        const ridge = ids.slice(-2);
        const length = Math.hypot(s.p[ridge[1]] - s.p[ridge[0]], s.p[ridge[1] + 2] - s.p[ridge[0] + 2]) / 16;
        expect(length).toBeGreaterThan(3);
        if (h.number === 44) expect(length).toBeLessThan(5);
        if (h.number === 54) expect(length).toBeGreaterThan(13);
        const west = Math.min(...ids.map((i) => s.p[i] / 16));
        const north = Math.min(...ids.map((i) => s.p[i + 2] / 16));
        const info = Array.from<number>(s.info);
        const id = info.findIndex(
          (v, i) => i % 7 === 0 && Math.abs(v / 4 - west) <= 0.25 && Math.abs(-info[i + 3] / 4 - north) <= 0.25,
        );
        expect(id).toBeGreaterThanOrEqual(0);
        expect(info[id + 5]).toBe(Math.round(top * 4));
      }
    },
  );
}
