import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { clearPath } from '../../../shared/game.ts';
import { sparDisplays as rows, sparCentre } from '../../../shared/diestWest.ts';
import plan from '../../../shared/diestSpar.json';
import { sparWindow, sparUpper } from '../../../web/src/game/diestWest.ts';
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
  1.25, -2.681, -0.868, 2.561, -2.446, 1.136, -3.763, 1.851, 1.608, -1.419, 1.848, -0.511, -1.528, -4.923, 1.14, 1.24,
  -1.655, 1.24,
];
it('removes just the eight snapshot shops and thirteen old elevations between Zeeman and the bookshop', async () => {
  const text = readFileSync(dir + 'windows.json', 'utf8');
  const raw = JSON.parse(text) as Shop[];
  expect(raw.filter(sparWindow)).toHaveLength(8);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(text));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(sparWindow)).toBe(false);
    expect(rows).toHaveLength(18);
    expect(rows[8].name).toBe('De Tandenbleker');
    expect(rows[9].name).toBe('We Love Coffee');
    expect(
      raw
        .filter(sparWindow)
        .map(([name]) => name)
        .sort(),
    ).toEqual(
      [
        "Dandy's & Diva's",
        'Deals & Deals',
        'Double-Win International',
        'Spar Express',
        'Studio Strick',
        'We Love Coffee',
        'Mini Istanbul',
        'Vaude Store',
      ].sort(),
    );
    for (const shop of raw.filter(sparWindow)) expect(hasDisplay(shop[3], shop[4]), shop[0]).toBe(true);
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
    .filter(([x, z]) => sparUpper(x, z));
  expect(walls).toHaveLength(13);
  for (const wall of walls)
    elevation(wall, 26, () => {
      throw Error('Second wall at ' + wall[0]);
    });
});

it('joins the shop walls up to either corner of Lepelstraat', () => {
  for (const block of [
    [0, 1, 2, 3, 4, 5, 6, 7],
    [8, 9],
    [10, 11, 12, 13, 14, 15, 16, 17],
  ]) {
    for (let i = 1; i < block.length; i++) {
      const left = block[i - 1],
        right = block[i];
      const a = point(left, rows[left].width / 2, 0),
        b = point(right, -rows[right].width / 2, 0);
      expect(Math.hypot(a.x - b.x, a.z - b.z), rows[right].name).toBeLessThan(0.001);
    }
  }
  const east = point(9, rows[9].width / 2, 0),
    west = point(10, -rows[10].width / 2, 0);
  expect(Math.hypot(east.x - west.x, east.z - west.z)).toBeCloseTo(2.67, 2);
});

it('keeps the doors approachable and the walking route into Lepelstraat clear', () => {
  const nav = playableGrid();
  for (const [i, { width }] of rows.entries()) {
    for (let u = -width / 2; u < width / 2; u += 0.128)
      expect(nav.positionOpen(point(i, u, 0.46)), String(i)).toBe(false);
  }
  for (const [i, u] of doors.entries())
    for (const offset of [-0.12, 0, 0.12])
      expect(clearPath(nav, point(i, u + offset, 4.23), point(i, u + offset, 1.242)), [i, u, offset].join(' ')).toBe(
        true,
      );
  for (const [i, u, d] of plan.stands) {
    expect(nav.positionOpen(point(i, u, d))).toBe(false);
  }
  const route = [
    { x: 703.54, z: -197.67 },
    { x: 705.5, z: -193.9 },
    { x: 710.86, z: -183.03 },
    { x: 721.77, z: -163.23 },
  ];
  for (let i = 1; i < route.length; i++) expect(clearPath(nav, route[i - 1], route[i]), String(i)).toBe(true);
});

it('checks the four batches, recessed entrances, glazing and restored upper floors in the actual Blender export', async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'DiestSpar.glb')).buffer, '');
  checkBlender(scene, {
    metres: [73.81, 16.5875, 36.9408],
    tolerance: 0.012,
    parts: { DiestSpar_Frame: 1, DiestSpar_Counter: 1, DiestSpar_Brick: 1, DiestSpar_Glas: 1 },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.position.set(sparCentre.x, plan.grade, sparCentre.z);
  scene.updateMatrixWorld(true);
  const ray = (i: number, u: number, h = 1.293) => {
    const { x, z } = point(i, u, 4),
      { yaw } = rows[i];
    const [hit] = new Raycaster(
      new Vector3(x, Number(plan.fronts[i][6]) + h, z),
      new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)),
      0,
      5,
    ).intersectObject(scene);
    return { d: 4 - hit.distance, part: hit.object.name };
  };

  for (const [i, u] of doors.entries()) {
    const hit = ray(i, u + 0.171);

    expect(hit.part, rows[i].name).toBe('DiestSpar_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.125, 3);
  }
  for (const [i, u] of [
    [0, -1.413],
    [2, 1.048],
    [3, -0.473],
    [4, 3.892],
    [5, -0.584],
    [6, 1.238],
    [9, 0.646],
    [10, -0.77],
    [13, 1.662],
    [16, 1.673],
    [17, -1.425],
  ]) {
    // The black salon sign covers the top half of this pane.
    const hit = ray(i, u, i === 17 ? 1.15 : 2.441);
    expect(hit.part, rows[i].name).toBe('DiestSpar_Glas');
    expect(hit.d).toBeCloseTo(0.502, 3);
  }
  expect(ray(17, -1.425, 2.441).d).toBeCloseTo(0.531, 3);
  // The grocery, hardware shop and former shop at 195 stand on low tiles.
  for (const i of [0, 2, 4, 5, 6, 7]) expect(ray(i, 0.028, 8.118).d, rows[i].name).toBeGreaterThan(0.1);
});
