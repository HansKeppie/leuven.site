import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { clearPath } from '../../../shared/game.ts';
import { arcadesDisplays as rows, arcadesCentre } from '../../../shared/bondWest.ts';
import { arcadesCorridor, arcadesUpper, arcadesWindow } from '../../../web/src/game/bondWest.ts';
import plan from '../../../shared/bondArcades.json';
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
  [0, -1.397],
  [1, 0.875],
  [3, -1.367],
  [4, 1.832],
  [5, -1.288],
  [6, -0.754],
  [7, 0.031],
  [8, 2.273],
  [9, 0.762],
  [12, -0.159],
  [14, -8.544],
];
it('replaces the eight shop pins between Royal Kapsalon and Juttu and only their fitted upper walls', async () => {
  const text = readFileSync(dir + 'windows.json', 'utf8');
  const raw = JSON.parse(text) as Shop[];
  expect(raw.filter(arcadesWindow)).toHaveLength(8);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(text));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(arcadesWindow)).toBe(false);
    expect(
      raw
        .filter(arcadesWindow)
        .map(([name]) => name)
        .sort(),
    ).toEqual([
      'Caroline Biss',
      'ICI PARIS XL',
      'Juttu',
      'Proximus Shop',
      'Royal Kapsalon',
      'Swarovski',
      'Vandenbalck Eyecare',
      'WEAR',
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
    .filter(([x, z]) => arcadesUpper(x, z));
  expect(walls).toHaveLength(13);
  expect(arcadesUpper(413, 9.59375)).toBe(false); // Vandenbalck Eyewear at 50A
  expect(arcadesUpper(463.09375, 2.3125)).toBe(false); // Beyond the angled door in Jan Stasstraat
  const corridors = JSON.parse(readFileSync(dir + 'corridor-frontage.json', 'utf8')) as Record<string, number[][]>;
  const covered = Object.entries(corridors).flatMap(([street, spans]) =>
    spans.filter(([x, z]) => arcadesCorridor(street, x, z)),
  );
  expect(covered.map(([x]) => x).sort((a, b) => a - b)).toEqual([
    382.06, 407.41, 416.83, 429.87, 431.99, 438.75, 446.24, 452.05,
  ]);
  for (const wall of walls)
    elevation(wall, 26, () => {
      throw Error('Second wall at ' + wall[0]);
    });
});

it('joins the twin arches, three faces of Juttu and two sides of the Caroline Biss corner', () => {
  for (const left of [0, 1, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13]) {
    const right = left + 1;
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
    const d = i === 9 ? 2.248 : 1.57;
    expect(clearPath(nav, point(i, -site.width / 2 + 0.24, d), point(i, site.width / 2 - 0.24, d)), site.name).toBe(
      true,
    );
  }
});

it('checks the four batches, recessed entrances, glazing and upper floors in the actual Blender export', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + 'BondArcades.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [85.59, 19.819, 37.902],
    tolerance: 0.012,
    parts: { BondArcades_Frame: 1, BondArcades_Counter: 1, BondArcades_Brick: 1, BondArcades_Glas: 1 },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.position.set(arcadesCentre.x, plan.grade, arcadesCentre.z);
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

    expect(hit.part, rows[i].name).toBe('BondArcades_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.125, 3);
  }

  for (const [i, u] of [
    [0, 1.477],
    [1, -0.619],
    [2, -1.451],
    [3, 2.313],
    [4, -0.571],
    [5, 1.1],
    [6, 1.1],
    [7, 1.41],
    [8, -1.6],
    [9, -1.22],
    [10, -0.44],
    [11, -0.67],
    [13, 3.221],
    [14, -2.841],
  ]) {
    const hit = ray(i, u, 2.14);
    expect(hit.part, rows[i].name).toBe('BondArcades_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.502, 3);
  }
  // The glass screen turns twice and stops at the pier on the side street.
  for (const [i, x] of [
    [9, 1.382],
    [10, -0.875],
    [11, -1.207],
  ]) {
    const screen = ray(i, x, 7.084);
    expect(screen.part, rows[i].name).toBe('BondArcades_Glas');
    expect(screen.d).toBeCloseTo(0.703, 3);
  }
  expect(ray(11, 3.2, 7.084).d).toBeLessThan(0.5);
  for (const i of [3, 6, 7]) expect(ray(i, 0, 13).d, rows[i].name).toBeGreaterThan(0.1);
  expect(ray(8, 0, 16).d).toBeGreaterThan(0.1);
  expect(ray(14, -8.544, 6.1).d).toBeGreaterThan(0.59);
});
