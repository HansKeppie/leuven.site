import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { clearPath } from '../../../shared/game.ts';
import { squareDisplays as rows, squareCentre } from '../../../shared/bondWest.ts';
import { squareCorridor, squareUpper, squareWindow } from '../../../web/src/game/bondWest.ts';
import plan from '../../../shared/bondSquare.json';
import { shopSites, type Shop } from '../../../web/src/game/shopSites.ts';
import { elevation, type StreetWall } from '../../../web/src/game/winkelstraten.ts';
import { playableGrid } from './playableGrid.ts';
import { checkBlender } from './checkBlender.ts';

const dir = 'cities/leuven/static/game/';
function point(i: number, u: number, d: number) {
  const { x, z, yaw } = rows[i];
  return {
    x: x + Math.cos(yaw) * u + Math.sin(yaw) * d,
    z: z - u * Math.sin(yaw) + d * Math.cos(yaw),
  };
}

const doors = [
  [2, 0],
  [8, 0.63],
  [7, -0.78],
  [4, 0],
  [10, 0.647],
  [14, -0.541],
  [17, 3.393],
  [15, -2.09],
];
it('removes just the eight old windows and overlapping elevations around the square', async () => {
  const text = readFileSync(dir + 'windows.json', 'utf8');
  const raw = JSON.parse(text) as Shop[];
  expect(raw.filter(squareWindow)).toHaveLength(8);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(text));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(squareWindow)).toBe(false);
    expect(
      raw
        .filter(squareWindow)
        .map(([name]) => name)
        .sort(),
    ).toEqual([
      '5G Phones',
      'Apotheek Medi-Market',
      'Beobank',
      'Deutsche Bank',
      'I.Ma.Gi.N',
      "McDonald's",
      'Mi-Concept Telenet',
      'Vaporshop',
    ]);
    expect(shops.some(([, street]) => street === 'Bondgenotenlaan')).toBe(false);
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
    .filter(([x, z]) => squareUpper(x, z));
  expect(walls).toHaveLength(14);
  expect(squareUpper(624.625, -47.34375)).toBe(true);
  expect(squareUpper(512.0625, -32.96875)).toBe(false);
  const corridors = JSON.parse(readFileSync(dir + 'corridor-frontage.json', 'utf8')) as Record<string, number[][]>;
  const covered = Object.entries(corridors).flatMap(([street, spans]) =>
    spans.filter(([x, z]) => squareCorridor(street, x, z)),
  );
  expect(covered.map(([x]) => x).sort((a, b) => a - b)).toEqual([
    594.91, 604, 624.64, 637.06, 651.13, 660.06, 669.07, 678.77, 695.83, 708.74,
  ]);
  for (const wall of walls)
    elevation(wall, 26, () => {
      throw Error('Second wall at ' + wall[0]);
    });
});

it('joins the fronts and returns at all four corners and along the shop runs', () => {
  for (const [first, last] of [
    [0, 2],
    [3, 8],
    [9, 14],
    [15, 20],
  ])
    for (let left = first; left < last; left++) {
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
    const d = 1.83;
    expect(clearPath(nav, point(i, -site.width / 2 + 0.24, d), point(i, site.width / 2 - 0.24, d)), site.name).toBe(
      true,
    );
  }
});

it('checks the four batches, recessed entrances, glazing and upper floors in the actual Blender export', async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'BondSquare.glb')).buffer, '');
  checkBlender(scene, {
    metres: [124.492, 18.015, 47.376],
    tolerance: 0.012,
    parts: {
      BondSquare_Frame: 1,
      BondSquare_Counter: 1,
      BondSquare_Brick: 1,
      BondSquare_Glas: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.position.set(squareCentre.x, plan.grade, squareCentre.z);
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

    expect(hit.part, rows[i].name).toBe('BondSquare_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.125, 3);
  }

  for (const [i, u] of [
    [2, 1.843],
    [3, 0.225],
    [5, 0.061],
    [6, 1.116],
    [7, 0.359],
    [8, -0.807],
    [9, 0.141],
    [10, -0.647],
    [11, -1.571],
    [12, 0],
    [13, 0.115],
    [14, -2.664],
    [15, -0.221],
    [17, -1.644],
    [18, 0.021],
    [19, 0.087],
    [20, 0.192],
  ]) {
    // Inspect the clear transom above the pharmacy lettering.
    const hit = ray(i, u, i === 18 ? 2.45 : 1.293);
    expect(hit.part, rows[i].name).toBe('BondSquare_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.502, 3);
  }
  // Keep the entire walk-in frontage clear for Zarza's door and glazing.
  for (const u of [-1.69, -.019, 1.608]) {
    const p = point(16, u, 1.382);
    const yaw = rows[16].yaw;
    const hits = new Raycaster(
      new Vector3(p.x, Number(plan.fronts[16][6]) + 1.293, p.z),
      new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)),
      0,
      1.55,
    ).intersectObject(scene);
    expect(hits, 'Duplicate display at Zarza').toHaveLength(0);
  }
  // The bakery has its own three arches and bread counter under our upper wall.
  for (const u of [-2.84, -0.83, 0.49, 2.84]) {
    const p = point(0, u, 1.382);
    const yaw = rows[0].yaw;
    for (const y of [1.046, 2.634, 3.212]) {
      const hits = new Raycaster(
        new Vector3(p.x, Number(plan.fronts[0][6]) + y, p.z),
        new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)),
        0,
        1.55,
      ).intersectObject(scene);
      expect(hits, 'Duplicate display at Julius').toHaveLength(0);
    }
  }
  for (const [i, y] of [
    [0, 6.26],
    [2, 11.86],
    [15, 10.26],
    [16, 10.52],
    [17, 11.58],
  ])
    expect(ray(i, 0, y).d, rows[i].name).toBeGreaterThan(0.05);
});
