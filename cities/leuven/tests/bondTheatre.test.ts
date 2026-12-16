import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { clearPath } from '../../../shared/game.ts';
import { theatreDisplays as rows, theatreCentre } from '../../../shared/bondWest.ts';
import { theatreCorridor, theatreUpper, theatreWindow } from '../../../web/src/game/bondWest.ts';
import plan from '../../../shared/bondTheatre.json';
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
  [0, -2.329],
  [1, 1.203],
  [2, -1.602],
  [3, -0.908],
  [3, 6.024],
  [4, 1.191],
  [5, -0.576],
  [6, 0.087],
  [7, 0.966],
  [8, 0.744],
  [10, 0.104],
];
it('replaces the eight shop pins around the Theater Hotel and only their fitted upper walls', async () => {
  const text = readFileSync(dir + 'windows.json', 'utf8');
  const raw = JSON.parse(text) as Shop[];
  expect(raw.filter(theatreWindow)).toHaveLength(8);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(text));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(theatreWindow)).toBe(false);
    expect(rows.map((site) => site.name)).toEqual([
      'Bike Republic Service Point',
      'Portobello',
      'Portobello 16',
      'Café Leffe',
      'Twice as Nice',
      'Filou & Friends',
      'Fnac',
      '34',
      'Susula',
      '30',
      'Leonidas',
    ]);
    expect(
      raw
        .filter(theatreWindow)
        .map(([name]) => name)
        .sort(),
    ).toEqual([
      'Bike Republic Service Point',
      'Filou & Friends',
      'Fnac',
      'Leffe café',
      'Leonidas',
      'Portobello',
      'Susula',
      'Twice as Nice',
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
    .filter(([x, z]) => theatreUpper(x, z));
  expect(walls).toHaveLength(11);
  const corridors = JSON.parse(readFileSync(dir + 'corridor-frontage.json', 'utf8')) as Record<string, number[][]>;
  const covered = Object.entries(corridors).flatMap(([street, spans]) =>
    spans.filter(([x, z]) => theatreCorridor(street, x, z)),
  );
  expect(covered.map(([x]) => x).sort((a, b) => a - b)).toEqual([
    215.35, 278.12, 284.67, 295.56, 313.06, 328.83, 338.92, 339.11,
  ]);
  for (const wall of walls)
    elevation(wall, 26, () => {
      throw Error('Second wall at ' + wall[0]);
    });
});

it('joins the two Portobello windows, hotel, fashion shops and the arcade at their party walls', () => {
  for (const [left, right] of [
    [1, 2],
    [3, 1],
    [4, 5],
    [6, 7],
    [7, 8],
    [8, 9],
  ]) {
    const a = point(left, rows[left].width / 2, 0),
      b = point(right, -rows[right].width / 2, 0);
    expect(Math.hypot(a.x - b.x, a.z - b.z), rows[right].name).toBeLessThan(0.001);
  }
  expect(rows[3].width).toBeCloseTo(15.87, 2);
  expect(rows[9].width).toBeCloseTo(6.958, 2);
});

it('keeps the doors approachable without opening a path through their glass', () => {
  const nav = playableGrid();
  for (const [i, { width }] of rows.entries()) {
    for (let u = -width / 2; u < width / 2; u += 0.128)
      expect(nav.positionOpen(point(i, u, 0.46)), String(i)).toBe(false);
  }
  for (const [i, u] of doors)
    for (const offset of [-0.12, 0, 0.12])
      expect(clearPath(nav, point(i, u + offset, 2.664), point(i, u + offset, 1.44)), [i, u, offset].join(' ')).toBe(
        true,
      );
  for (const [i, u, d] of plan.stands) expect(nav.positionOpen(point(i, u, d)), rows[i].name).toBe(false);
  for (const [i, site] of rows.entries()) {
    const d = i === 10 ? 3.12 : 1.9;
    expect(clearPath(nav, point(i, -site.width / 2 + 0.24, d), point(i, site.width / 2 - 0.24, d)), site.name).toBe(
      true,
    );
  }
});

it('checks the four batches, recessed entrances, glazing and upper floors in the actual Blender export', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + 'BondTheatre.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [137.616, 22.364, 53.845],
    tolerance: 0.012,
    parts: { BondTheatre_Frame: 1, BondTheatre_Counter: 1, BondTheatre_Brick: 1, BondTheatre_Glas: 1 },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.position.set(theatreCentre.x, plan.grade, theatreCentre.z);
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

    expect(hit.part, rows[i].name).toBe('BondTheatre_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.125, 3);
  }

  for (const [i, u] of [
    [0, 1.67],
    [1, -0.7],
    [2, 1],
    [3, -3.23],
    [4, -0.5],
    [5, 2.19],
    [6, 1.983],
    [7, -1.61],
    [8, -0.67],
    [10, -1.7],
  ]) {
    const hit = ray(i, u, 2.14);
    expect(hit.part, rows[i].name).toBe('BondTheatre_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.502, 3);
  }
  expect(ray(9, 0, 10).d).toBeGreaterThan(0.1);
  expect(ray(3, 0, 15.8).d).toBeGreaterThan(0.05);
  expect(ray(10, 0, 2.79).d).toBeGreaterThan(2.2);
  for (const [i] of doors) expect(ray(i, 0.028, 8.118).d, rows[i].name).toBeGreaterThan(0.1);
});
