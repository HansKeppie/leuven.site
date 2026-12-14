import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { Mesh } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir, tilesCity } from '../../../server/src/core/load.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';
import { cityGrid, WalkGrid, clearPath } from '../../../shared/game.ts';

import {
  atWall,
  canopies,
  hotelApproach,
  hotelSeats,
  planters,
  terraceDepth,
  fountainView,
  tafelrondView,
  marketWalls,
} from '../../../shared/groteMarkt.ts';

const base = 'cities/leuven/static';
const { grid, bits } = cityGrid(Uint8Array.from(gunzipSync(readFileSync(base + '/game/leuven.bin.gz'))).buffer);
const walls = join(tilesDir(), 'walk-clearance.bin.gz');
const live = tilesCity() === 'leuven' && existsSync(walls);
const nav = new WalkGrid(
  grid,
  bits,
  readStreetFixtures(base),
  live ? gunzipSync(readFileSync(walls)) : undefined,
  live ? JSON.parse(readFileSync(join(tilesDir(), 'game-nav.json'), 'utf8')) : grid,
);

it('keeps sight lines and the middle path between terraces walkable', () => {
  for (const spot of [fountainView, tafelrondView, hotelApproach, { x: 95, z: 73 }])
    expect(nav.positionOpen(spot), JSON.stringify(spot)).toBe(true);
  for (const u of [-1, 0, 1])
    expect(clearPath(nav, atWall('Tafelrond', u, 1.8), atWall('Tafelrond', u, 11))).toBe(true);
  for (const u of canopies) expect(nav.positionOpen(atWall('Tafelrond', u, terraceDepth))).toBe(false);
  for (const u of planters) expect(nav.positionOpen(atWall('Tafelrond', u, 4.59))).toBe(false);
  for (const u of [-4.33, 0, 4.33]) expect(nav.positionOpen(atWall('Onthaal', u, 0.79))).toBe(false);
});
it('faces every chair towards its own table and reserves a seat overlooking the town hall', () => {
  expect(hotelSeats.length).toBe(16);
  for (const s of hotelSeats) {
    expect(nav.positionOpen(s)).toBe(false);
    const x = s.x + 0.831 * Math.sin(s.yaw),
      z = s.z + 0.831 * Math.cos(s.yaw);
    expect(nav.positionOpen({ x, z })).toBe(false);
    expect(
      canopies.some((u) =>
        [-1.03, 1.03].some((t) => {
          const target = atWall('Tafelrond', u + t, terraceDepth);
          return Math.hypot(target.x - x, target.z - z) < 0.001;
        }),
      ),
    ).toBe(true);
  }
  const dist = (s: (typeof hotelSeats)[number]) => Math.hypot(s.x - hotelApproach.x, s.z - hotelApproach.z);
  const nearest = hotelSeats.slice().sort((a, b) => dist(a) - dist(b))[0];
  expect(dist(nearest)).toBeLessThan(2.1);
  expect(nearest.reserved).toBe(true);
  expect(nearest.yaw).toBe(marketWalls.Tafelrond.yaw);
});
it('ships the linked stonework, arches and dormers at street scale', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(base + '/game/GroteMarkt.glb')).buffer,
    '',
  );
  for (const name of Object.keys(marketWalls)) expect(scene.getObjectByName(name)?.children.length).toBeGreaterThan(0);
  for (const [name, count] of [
    ['Dormer', 34],
    ['Pinnacle', 4],
    ['Oriel', 4],
    ['GlassFan', 10],
    ['GlassPaired', 48],
  ] as const) {
    const original = scene.getObjectByName(name) as Mesh;
    expect(original?.isMesh, name).toBe(true);
    expect(original.parent!.children.filter((p) => p instanceof Mesh && p.geometry === original.geometry)).toHaveLength(
      count,
    );
  }
  for (const name of ['Linnen', 'Buxus', 'Flags', 'SlateRoof', 'Plate'])
    expect((scene.getObjectByName(name) as Mesh).isMesh).toBe(true);
  const canopy = scene.getObjectByName('Linnen') as Mesh;
  canopy.geometry.computeBoundingBox();
  expect(canopy.geometry.boundingBox!.max.y).toBeCloseTo(3.276, 2);
});
