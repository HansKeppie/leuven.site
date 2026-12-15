import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir, tilesCity } from '../../../server/src/core/load.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';
import { cityGrid, WalkGrid, clearPath } from '../../../shared/game.ts';

import {
  atWall,
  canopies,
  entranceHall,
  fanlightView,
  inspectingFanlight,
  hotelApproach,
  hotelSeats,
  planters,
  terraceDepth,
  fountainView,
  tafelrondView,
  marketWalls,
} from '../../../shared/groteMarkt.ts';
import plan from '../../../shared/onthaal.json' with { type: 'json' };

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

it('walks from Grote Markt to the reception desk and back without crossing the furniture', () => {
  const hall = entranceHall;
  expect(clearPath(nav, { x: 95, z: 73 }, hall.approach)).toBe(true);
  expect(clearPath(nav, hall.exit, tafelrondView)).toBe(true);
  for (const u of [-0.37, 0, 0.37]) {
    const p = hall.point(u, 4.2);
    for (const d of [-8, 3.4]) {
      const target = hall.point(u, d);
      hall.walk(nav, p, target.x - p.x, target.z - p.z);
      expect(hall.local(p).d).toBeCloseTo(d, 4);
      expect(hall.visit(p)?.inside).toBe(d < 0);
    }
  }
  for (const [x, z] of [plan.reception, ...plan.benches]) expect(hall.access(x, z)).toBe(false);
  const view = hall.local(fanlightView);
  expect(hall.access(view.u, view.d)).toBe(true);
  expect(inspectingFanlight(fanlightView)).toBe(true);
  expect(inspectingFanlight({ ...fanlightView, pitch: 0 })).toBe(false);
  const [x, y, z] = plan.fanlight;
  expect(view.u).toBeCloseTo(x, 4);
  expect(1.66 + plan.floor + Math.tan(fanlightView.pitch) * (z - view.d)).toBeCloseTo(y, 4);
  for (const u of [-2.8, -0.75, 0.75, 2.8]) expect(hall.access(u, 0.1)).toBe(false);
});

it('keeps the exported threshold clear, slopes the apron and frames a real fanlight', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(base + '/game/GroteMarkt.glb')).buffer, '',
  );
  const wing = scene.getObjectByName('Onthaal')!;
  const material = new MeshBasicMaterial({ side: DoubleSide });
  wing.traverse(obj => { if (obj instanceof Mesh) obj.material = material; });
  wing.updateMatrixWorld(true);
  const straight = new Vector3(0, 0, -1);
  for (const x of [-0.61, 0, 0.61]) {
    for (const y of [0.19, 1.66]) {
      const ray = new Raycaster(new Vector3(x, y, 3), straight, 0, 10.1);
      expect(ray.intersectObject(wing).map(h => h.object.name)).toEqual([]);
    }
    let last = plan.floor;
    for (let d = 0.483; d < plan.pavement; d += 0.025) {
      const ray = new Raycaster(new Vector3(x, 0.41, d), new Vector3(0, -1, 0), 0, 0.7);
      const y = ray.intersectObject(wing)[0]?.point.y;
      expect(Math.abs(y - last)).toBeLessThan(0.002);
      last = y;
    }
    expect(last).toBeLessThan(0);
  }
  const [x, y] = plan.fanlight;
  const pane = new Raycaster(new Vector3(x, y, -3.7), new Vector3(0, 0, 1), 0, 3.3);
  expect(pane.intersectObject(wing)[0]?.object.name).toMatch(/^Inkom_Bovenlicht/);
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
