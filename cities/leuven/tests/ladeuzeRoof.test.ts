import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { it, expect } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { libraryRoof } from '../../../shared/bibliotheek.ts';
import { centre, marketTop } from '../../../shared/kerstmarkt.ts';
import { eastPoint, ladeuzeRoof } from '../../../shared/ladeuzeRoof.ts';
import { packedMesh, tracePackedMesh, type PackedMesh } from '../../../shared/packedMesh.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { cablePoint, cableY, zipHeading, zipFinish } from '../../../web/src/game/zipMotion.ts';

const file = (kind: string) => join(tilesDir(), kind, '0_-1.bin.gz');
const local = tilesCity() === 'leuven' && existsSync(file('b'));
const tile = (kind: string, surveyed = false) =>
  decodeTile(Uint8Array.from(gunzipSync(readFileSync(file(kind)))).buffer, surveyed).s;
function height(mesh: PackedMesh, { x, z }: { x: number; z: number }) {
  return tracePackedMesh(mesh, 500, 500, { x, y: 150, z }, { x: 0, y: -1, z: 0 }, 150)?.point.y ?? -Infinity;
}

it.runIf(local)('keeps the Ladeuze mansard, flat ridge and sunken courtyard at both viewing distances', () => {
  for (const kind of ['b', 'm']) {
    const s = tile(kind);
    const old = s.i;
    ladeuzeRoof(s);
    // A building colour can occur anywhere in the tile. Preserve every
    // triangle outside the row even if it has the same material.
    let lost = 0;
    const kept = new Set<number>(s.i);
    for (const index of old) {
      if (kept.has(index)) continue;
      const x = 500 + s.p[4 * index] / 16,
        z = 500 + s.p[4 * index + 2] / 16;
      if (x < 440 || x > 506.2 || z < 60 || z > 145) lost++;
    }
    expect(lost).toBe(0);
    const mesh = packedMesh(s)!;
    for (const u of [5, 23, 37, 48, 61]) {
      expect(height(mesh, eastPoint(u, 7))).toBeCloseTo(54.75, 2);
      expect(height(mesh, eastPoint(u, 1))).toBeLessThan(51.1);
      expect(height(mesh, eastPoint(u, 1))).toBeGreaterThan(50.2);
      if (u < 46) expect(height(mesh, eastPoint(u, 24))).toBeCloseTo(37.4375, 2);
    }
  }
});

it.runIf(local)('clears the kiosk, the Totem, trees and winter stalls across the whole width of the rider', () => {
  const mesh = packedMesh(tile('b', true))!;
  const ground = readStreetGround(tilesDir());
  const end = ground(zipFinish.x, zipFinish.z);
  const { t } = tile('t');
  const trees = [];
  for (let j = 0; j < t.length; j += 4) {
    const x = 500 + t[j] / 16,
      z = 500 + t[j + 2] / 16,
      y = t[j + 1] / 16,
      h = t[j + 3] / 10;
    if (x > 380 && x < 510 && z > 75 && z < 200) trees.push({ x, y, z, h });
  }
  let roof = Infinity,
    market = Infinity,
    mast = Infinity,
    tree = Infinity,
    floor = Infinity;
  for (let i = 0; i <= 600; i++) {
    const [cx, cy, cz] = cablePoint(i / 600, end);
    const foot = cy - cableY;
    floor = Math.min(floor, foot - ground(cx, cz));
    for (const offset of [-0.6, 0, 0.6]) {
      const x = cx + offset * Math.cos(zipHeading),
        z = cz - offset * Math.sin(zipHeading);
      roof = Math.min(roof, foot - Math.max(height(mesh, { x, z }), libraryRoof(x, z)));
      market = Math.min(market, foot - ground(x, z) - marketTop({ x, z }));
      mast = Math.min(mast, Math.hypot(x - centre.x, z - centre.z));
      for (const b of trees)
        tree = Math.min(tree, Math.max(Math.hypot(b.x - x, b.z - z) - 0.35 * b.h, foot - b.y - b.h));
    }
  }
  expect(roof).toBeGreaterThan(12);
  expect(market).toBeGreaterThan(2);
  expect(mast).toBeGreaterThan(23);
  expect(tree).toBeGreaterThan(4);
  expect(floor).toBeCloseTo(0, 4);
});
