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
  front,
  belfry,
  launch,
  balconyY,
  balconyWalk,
  libraryArrival,
  hallEntrance,
  hallMarker,
  libraryPoint,
  localLibrary,
  libraryRoof,
  readingHall,
  readingHeight,
  readingWalk,
  libraryFixtures,
} from '../../../shared/bibliotheek.ts';
import { questionSet, rounds, views } from '../../../web/src/game/leeszaal.ts';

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

it('keeps the path behind the piers open and stops at both arcade ends', () => {
  const arc = (u: number) => libraryPoint(u, 1.86);
  expect(nav.positionOpen(libraryArrival)).toBe(true);
  expect(clearPath(nav, libraryArrival, arc(0))).toBe(true);
  expect(clearPath(nav, arc(-34.8), arc(34.8))).toBe(true);
  for (const p of libraryFixtures()) expect(nav.positionOpen(p)).toBe(false);
  for (const side of [-1, 1]) expect(nav.positionOpen(arc(side * 35.79))).toBe(false);
  expect(libraryRoof(belfry.x, belfry.z)).toBeGreaterThan(balconyY + 20);
  expect(libraryRoof(front.x, front.z)).toBeGreaterThan(front.y + 30);
  expect(libraryRoof(launch.x, launch.z)).toBeLessThan(balconyY);
});

it('links the Blender bays, clock faces, lamps and tables as instances', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(base + '/game/Bibliotheek.glb')).buffer,
    '',
  );
  for (const [id, count] of Object.entries({
    Pijler: 18,
    Arcade: 17,
    Leesraam: 17,
    Wijzerplaat: 4,
    Minuut: 1,
    Uur: 1,
    Studietafel: 17,
    Luchter: 22,
  })) {
    const part = scene.getObjectByName(id) as Mesh;
    expect(part?.isMesh, id).toBe(true);
    expect(
      part.parent?.children.filter((q) => (q as Mesh).geometry === part.geometry),
      id,
    ).toHaveLength(count);
    expect(part.geometry.getAttribute('color').count).toBe(part.geometry.getAttribute('position').count);
  }
  expect(scene.getObjectByName('GroteLeeszaal')?.children.filter((m) => m.name.startsWith('Boekenkast'))).toHaveLength(
    78,
  );
});

it('lets walkers circle the clock tower but stops at railings and tower walls', () => {
  const p = { ...launch };
  function move(u: number, d: number) {
    const target = libraryPoint(u, d, 0, belfry);
    balconyWalk(p, target.x - p.x, target.z - p.z);
    return localLibrary(p, belfry);
  }
  for (const [u, d] of [
    [0, 4.7],
    [4.7, 4.7],
    [4.7, -4.7],
    [-4.7, -4.7],
    [-4.7, 4.7],
    [0, 4.7],
  ]) {
    const q = move(u, d);
    expect(q.u).toBeCloseTo(u);
    expect(q.d).toBeCloseTo(d);
  }
  expect(move(0, -10).d).toBeGreaterThan(3.96);
  expect(move(0, 20).d).toBeLessThan(11.3);
  expect(move(-20, 11).u).toBeGreaterThan(-1.46);
});

it('walks up and down the stairs and separates both floors at the gallery rail', () => {
  const visit = { upper: false },
    p = { ...hallEntrance };
  function move(u: number, d: number) {
    const goal = libraryPoint(u, d);
    readingWalk(visit, p, goal.x - p.x, goal.z - p.z);
    return localLibrary(p);
  }
  const u = readingHall.stair,
    y = front.y + readingHall.floor;
  expect(move(u, -2.16).u).toBeCloseTo(u);
  move(u, (readingHall.foot + readingHall.top) * 0.5);
  expect(readingHeight(p, visit)).toBeCloseTo(y + readingHall.upper * 0.5);
  expect(move(-12, -6).u).toBeLessThan(-23.2);
  move(u, -11.5);
  expect(visit.upper).toBe(true);
  expect(move(22, -11.5).u).toBeCloseTo(22);
  expect(move(22, -3).d).toBeLessThan(readingHall.top);
  expect(readingHeight(p, visit)).toBeCloseTo(y + readingHall.upper);
  move(u, -11.5);
  move(u, -2.1);
  expect(visit.upper).toBe(false);
  expect(readingHeight(p, visit)).toBeCloseTo(y);
  move(0, -2.1);
  expect(move(0, -8).d).toBeGreaterThan(-2.42);
});

it.each([
  [24, -10.97, true, 'Stairs'],
  [-26.6, -12, true, 'Stairs'],
  [-23.3, -11.2, true, 'Downstairs'],
  [-24, -6.1, false, 'Downstairs'],
  [-24, -11.2, false, 'End of tables'],
  [-26.6, -11.2, false, 'Front aisle'],
  [9, -9.6, false, 'End of tables'],
] as const)('guides walkers from (%s, %s), upper %s, via %s and the public entrance', (u, d, upper, label) => {
  const visit = { upper };
  const p = libraryPoint(u, d);
  expect(hallMarker(p, visit).label).toBe(label);
  // Follow each successive arrow, including turns while in motion. Any
  // direction into the rail, staircase side or furniture loses distance.
  for (let step = 0; step < 600; step++) {
    const { point } = hallMarker(p, visit);
    const x = point.x - p.x, z = point.z - p.z;
    const length = Math.hypot(x, z);
    if (length < 0.01) break;
    const stride = Math.min(0.25, length);
    const before = { ...p };
    readingWalk(visit, p, x * stride / length, z * stride / length);
    expect(Math.hypot(p.x - before.x, p.z - before.z)).toBeCloseTo(stride, 4);
  }
  expect(visit.upper).toBe(false);
  expect(p.x).toBeCloseTo(hallEntrance.x);
  expect(p.z).toBeCloseTo(hallEntrance.z);
});

it('uses distinct photos, plausible answer choices and walkable destinations', () => {
  expect(new Set(views.map((v) => v.clue)).size).toBe(views.length);
  for (const view of views) {
    expect(nav.positionOpen(view), view.name).toBe(true);
    expect(new Set([view.name, ...view.alternatives]).size).toBe(4);
  }
  for (let turn = 0; turn < 20; turn++) {
    const set = questionSet();
    expect(new Set(set.map((q) => q.id)).size).toBe(rounds);
    for (const { id, choices } of set) {
      expect(new Set(choices).size).toBe(3);
      expect(choices).toContain(views[id].name);
    }
  }
});
