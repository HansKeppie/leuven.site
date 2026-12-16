import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { clearPath } from '../../../shared/game.ts';
import { bondDisplays as rows, bondCentre } from '../../../shared/bondWest.ts';
import { bondCorridor, bondUpper, bondWindow } from '../../../web/src/game/bondWest.ts';
import plan from '../../../shared/bondWest.json';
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
  [0, -0.75],
  [1, -0.42],
  [2, 0.15],
  [3, 1.67],
  [4, -0.08],
  [5, 1.976],
  [6, 0.59],
  [7, 0.65],
  [8, 1.57],
  [9, 0.96],
];
it('replaces the eight western windows and only their fitted upper walls', async () => {
  const text = readFileSync(dir + 'windows.json', 'utf8');
  const raw = JSON.parse(text) as Shop[];
  expect(raw.filter(bondWindow)).toHaveLength(8);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(text));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(bondWindow)).toBe(false);
    expect(rows.map((site) => site.name)).toEqual([
      'Darza',
      'Bancontact',
      'Dirk De Witte',
      'Marco Bellini',
      'Hell Tattoo',
      'Brown Betty',
      'Dampshop Leuven',
      'Neuhaus',
      'Oh Fresh',
      'Boekenvoordeel',
    ]);
    expect(
      raw
        .filter(bondWindow)
        .map(([name]) => name)
        .sort(),
    ).toEqual([
      'Boekenvoordeel',
      'Brown Betty',
      'Dampshop Leuven',
      'Darza',
      'Dirk De Witte',
      'Hell Tattoo',
      'Marco Bellini',
      'Neuhaus',
    ]);
    for (const name of ['Bike Republic Service Point', 'Villeroy & Boch'])
      expect(shops.some(([n, s]) => n === name && s === 'Bondgenotenlaan')).toBe(true);
    for (const shop of raw.filter(bondWindow)) expect(hasDisplay(shop[3], shop[4]), shop[0]).toBe(true);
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
    .filter(([x, z]) => bondUpper(x, z));
  expect(walls).toHaveLength(8);
  const corridors = JSON.parse(readFileSync(dir + 'corridor-frontage.json', 'utf8')) as Record<string, number[][]>;
  const covered = Object.entries(corridors).flatMap(([street, spans]) =>
    spans.filter(([x, z]) => bondCorridor(street, x, z)),
  );
  expect(covered.map(([x]) => x).sort((a, b) => a - b)).toEqual([208.23, 222.4, 229.44, 243.25, 256.69, 272.56]);
  for (const wall of walls)
    elevation(wall, 26, () => {
      throw Error('Second wall at ' + wall[0]);
    });
});

it('meets the shared party walls and divides the Atlantic Building at its central pier', () => {
  for (const [left, right] of [
    [0, 1],
    [1, 2],
    [2, 3],
    [5, 4],
    [7, 8],
  ]) {
    const a = point(left, rows[left].width / 2, 0),
      b = point(right, -rows[right].width / 2, 0);
    expect(Math.hypot(a.x - b.x, a.z - b.z), rows[right].name).toBeLessThan(0.001);
  }
  expect(rows[0].width).toBeCloseTo(4.957, 2);
  expect(rows[7].width + rows[8].width).toBeCloseTo(12.506, 2);
  expect(rows[9].width).toBeCloseTo(6.748, 2);
});

it('keeps the doors approachable without opening a path through their glass', () => {
  const nav = playableGrid();
  for (const [i, { width }] of rows.entries()) {
    for (let u = -width / 2; u < width / 2; u += 0.128)
      expect(nav.positionOpen(point(i, u, 0.46)), String(i)).toBe(false);
  }
  for (const [i, u] of doors)
    for (const offset of [-0.12, 0, 0.12])
      expect(clearPath(nav, point(i, u + offset, 3.028), point(i, u + offset, 1.242)), [i, u, offset].join(' ')).toBe(
        true,
      );
  for (const d of [1.71, 2.24, 2.74]) {
    for (const [i, site] of rows.entries()) {
      expect(clearPath(nav, point(i, -site.width / 2 + 0.24, d), point(i, site.width / 2 - 0.24, d)), site.name).toBe(
        true,
      );
    }
  }
});

it('checks the four batches, recessed entrances, glazing and upper floors in the actual Blender export', async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'BondWest.glb')).buffer, '');
  checkBlender(scene, {
    metres: [76.079, 20.403, 35.407],
    tolerance: 0.012,
    parts: { BondWest_Frame: 1, BondWest_Counter: 1, BondWest_Brick: 1, BondWest_Glas: 1 },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.position.set(bondCentre.x, plan.grade, bondCentre.z);
  scene.updateMatrixWorld(true);
  const ray = (i: number, u: number, h = 1.293) => {
    const { x, z } = point(i, u, 4),
      { yaw } = rows[i];
    const [hit] = new Raycaster(
      new Vector3(x, Number(plan.fronts[i][6]) + h, z),
      new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)),
      0,
      15,
    ).intersectObject(scene);
    return { d: 4 - hit.distance, part: hit.object.name };
  };

  for (const [i, u] of doors) {
    const hit = ray(i, u + 0.171);

    expect(hit.part, rows[i].name).toBe('BondWest_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.125, 3);
  }

  for (const [i, u] of [
    [0, 1.12],
    [1, 1.18],
    [2, 1.148],
    [3, -0.89],
    [4, 2.13],
    [5, -1.34],
    [6, -0.929],
    [7, -1.051],
    [8, -1.357],
    [9, -1.72],
  ]) {
    const hit = ray(i, u, 2.45);
    expect(hit.part, rows[i].name).toBe('BondWest_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.502, 3);
  }
  expect(ray(2, 0, 6.17).d).toBeGreaterThan(0.58);
  expect(ray(9, 0, 3.519).d).toBeGreaterThan(1.7);
  for (const [i] of doors) expect(ray(i, 0.028, 8.118).d, rows[i].name).toBeGreaterThan(0.1);
});
