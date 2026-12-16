import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { clearPath } from '../../../shared/game.ts';
import { crossingDisplays as rows, crossingCentre } from '../../../shared/bondWest.ts';
import { crossingCorridor, crossingUpper, crossingWindow } from '../../../web/src/game/bondWest.ts';
import plan from '../../../shared/bondCrossing.json';
import { shopSites, type Shop } from '../../../web/src/game/shopSites.ts';
import { elevation, type StreetWall } from '../../../web/src/game/winkelstraten.ts';
import { playableGrid } from './playableGrid.ts';
import { checkBlender } from './checkBlender.ts';

const dir = 'cities/leuven/static/game/';
function point(i: number, u: number, d: number) {
  const { x, z, yaw } = rows[i];
  return { x: x + Math.cos(yaw) * u + Math.sin(yaw) * d, z: z - u * Math.sin(yaw) + d * Math.cos(yaw) };
}

const doors = [
  [1, -1.785],
  [2, 0.692],
  [3, -2.36],
  [6, 0],
  [9, 0],
  [10, 0.112],
  [12, 1.832],
  [13, -0.062],
  [14, -0.483],
];
it('replaces the eight shop pins between Lapperre and River Woods and only their fitted upper walls', async () => {
  const text = readFileSync(dir + 'windows.json', 'utf8');
  const raw = JSON.parse(text) as Shop[];
  expect(raw.filter(crossingWindow)).toHaveLength(8);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(text));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(crossingWindow)).toBe(false);
    expect(
      raw
        .filter(crossingWindow)
        .map(([name]) => name)
        .sort(),
    ).toEqual([
      'Buffalini',
      'Dan John',
      'George Juweliers',
      'ING',
      'Mister Minit',
      'River Woods',
      'Villeroy & Boch',
      'WE',
    ]);
    for (const name of ['Mi-Concept Telenet', 'I.Ma.Gi.N'])
      expect(shops.some(([n, s]) => n === name && s === 'Bondgenotenlaan')).toBe(true);
    for (const [i, { width }] of rows.entries()) {
      for (let u = -width / 2; u <= width / 2; u += 0.22) {
        const { x, z } = point(i, u, 0.258);
        expect(hasDisplay(x, z), String(i)).toBe(true);
      }
    }
  } finally {
    vi.unstubAllGlobals();
  }
  const walls = Object.values(
    JSON.parse(readFileSync(dir + 'winkelstraten.json', 'utf8')) as Record<string, StreetWall[]>,
  )
    .flat()
    .filter(([x, z]) => crossingUpper(x, z));
  expect(walls).toHaveLength(9);
  const corridors = JSON.parse(readFileSync(dir + 'corridor-frontage.json', 'utf8')) as Record<string, number[][]>;
  const covered = Object.entries(corridors).flatMap(([street, spans]) =>
    spans.filter(([x, z]) => crossingCorridor(street, x, z)),
  );
  expect(covered.map(([x]) => x).sort((a, b) => a - b)).toEqual([
    326.08, 354.6, 362.61, 386.31, 393.37, 397.59, 399.89, 406.42, 419.25,
  ]);
  for (const wall of walls)
    elevation(wall, 26, () => {
      throw Error('Second wall at ' + wall[0]);
    });
});

it('joins the angled windows at the corners and the adjoining walls from George to number 48', () => {
  for (const [left, right] of [
    [0, 1],
    [3, 4],
    [5, 6],
    [6, 7],
    [8, 9],
    [11, 12],
    [12, 13],
    [13, 8],
  ]) {
    const a = point(left, rows[left].width / 2, 0),
      b = point(right, -rows[right].width / 2, 0);
    expect(Math.hypot(a.x - b.x, a.z - b.z), rows[right].name).toBeLessThan(0.001);
  }
});

it('keeps the doors approachable without opening a path through their glass', () => {
  const nav = playableGrid();
  for (const [i, { width }] of rows.entries()) {
    for (let u = -width / 2; u < width / 2; u += 0.128)
      expect(nav.positionOpen(point(i, u, 0.46)), String(i)).toBe(false);
  }
  for (const [i, u] of doors)
    for (const offset of [-0.12, 0, 0.12])
      expect(clearPath(nav, point(i, u + offset, 2.0), point(i, u + offset, 1.44)), [i, u, offset].join(' ')).toBe(
        true,
      );
  for (const [i, u, d] of plan.stands) expect(nav.positionOpen(point(i, u, d)), rows[i].name).toBe(false);
  for (const [i, site] of rows.entries()) {
    const d = i === 2 ? 2.44 : 1.57;
    expect(clearPath(nav, point(i, -site.width / 2 + 0.24, d), point(i, site.width / 2 - 0.24, d)), site.name).toBe(
      true,
    );
  }
});

it('checks the four batches, recessed entrances, glazing and upper floors in the actual Blender export', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + 'BondCrossing.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [146.529, 22.543, 38.076],
    tolerance: 0.012,
    parts: { BondCrossing_Frame: 1, BondCrossing_Counter: 1, BondCrossing_Brick: 1, BondCrossing_Glas: 1 },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.position.set(crossingCentre.x, plan.grade, crossingCentre.z);
  scene.updateMatrixWorld(true);
  const ray = (i: number, u: number, h = 1.293) => {
    const { x, z } = point(i, u, 3),
      { yaw } = rows[i];
    const [hit] = new Raycaster(
      new Vector3(x, Number(plan.fronts[i][6]) + h, z),
      new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)),
      0,
      15,
    ).intersectObject(scene);
    return { d: 3 - hit.distance, part: hit.object.name };
  };

  for (const [i, u] of doors) {
    const hit = ray(i, u + 0.171);

    expect(hit.part, rows[i].name).toBe('BondCrossing_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.125, 3);
  }

  for (const [i, u] of [
    [0, 1.477],
    [1, 1],
    [2, -0.769],
    [3, 2.313],
    [5, 1.1],
    [7, 1.1],
    [8, -1.6],
    [10, -1.61],
    [11, -0.67],
    [12, -1.47],
    [13, 1.74],
    [14, -2.187],
  ]) {
    const hit = ray(i, u, 2.14);
    expect(hit.part, rows[i].name).toBe('BondCrossing_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.502, 3);
  }
  expect(ray(14, 0, 13).d).toBeGreaterThan(0.1);
  expect(ray(13, 0, 12).d).toBeGreaterThan(0.05);
  expect(ray(7, 0, 3.038).d).toBeGreaterThan(2);
});
