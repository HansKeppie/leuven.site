import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { clearPath } from '../../../shared/game.ts';
import { gableDisplays as rows, gableCentre } from '../../../shared/diestWest.ts';
import plan from '../../../shared/diestGables.json';
import { gableWindow, gableUpper } from '../../../web/src/game/diestWest.ts';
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
  [0, 1.347],
  [1, 2.318],
  [3, 0],
  [5, 0],
  [6, 0.446],
  [7, -1.396],
  [8, -1.824],
  [9, 0],
  [11, 0.665],
  [13, 2.41],
];
it('removes eight shop pins and six upper façades without claiming the HEMA marker', async () => {
  const text = readFileSync(dir + 'windows.json', 'utf8');
  const raw = JSON.parse(text) as Shop[];
  expect(raw.filter(gableWindow)).toHaveLength(8);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(text));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(gableWindow)).toBe(false);
    expect(rows).toHaveLength(14);
    expect(rows[1].name).toBe('Vivaldis');
    expect(rows[7].name).toBe('Kruidvat');
    const hema = raw.find(([name, street]) => name === 'HEMA' && street === 'Diestsestraat')!;
    expect(gableWindow(hema)).toBe(false);
    expect(hasDisplay(hema[3], hema[4])).toBe(true);
    for (const shop of raw.filter(gableWindow)) {
      // The former bank marker lies behind the façade on a party wall.
      if (shop[0] === 'Fintro') {
        expect(Math.hypot(shop[3] - rows[1].x, shop[4] - rows[1].z)).toBeGreaterThan(5);
        expect(hasDisplay(rows[1].x, rows[1].z)).toBe(true);
      } else expect(hasDisplay(shop[3], shop[4]), shop[0]).toBe(true);
    }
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
    .filter(([x, z]) => gableUpper(x, z));
  expect(walls).toHaveLength(6);
  for (const wall of walls)
    elevation(wall, 26, () => {
      throw Error('Second wall at ' + wall[0]);
    });
});

it('joins the ends of the arches and both recessed returns to the neighbouring shops', () => {
  for (const [a, b] of [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
    [5, 6],
    [6, 7],
    [7, 8],
    [10, 9],
    [11, 10],
    [12, 11],
    [13, 12],
  ]) {
    const p = point(a, rows[a].width / 2, 0),
      q = point(b, -rows[b].width / 2, 0);
    expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(0.001);
  }
  expect(rows[5].width).toBeCloseTo(11.97, 2);
  expect(rows[7].width).toBeCloseTo(11.17, 2);
});

it('protects the entrances and street furniture while keeping a route past the pavement sign', () => {
  const nav = playableGrid();
  for (const [i, { width }] of rows.entries()) {
    for (let u = -width / 2; u < width / 2; u += 0.128)
      expect(nav.positionOpen(point(i, u, 0.46)), String(i)).toBe(false);
  }
  for (const [i, u] of doors)
    for (const offset of [-0.12, 0, 0.12])
      expect(clearPath(nav, point(i, u + offset, 4.23), point(i, u + offset, 1.242)), [i, u, offset].join(' ')).toBe(
        true,
      );
  for (const [i, u, d] of plan.stands) {
    expect(nav.positionOpen(point(i, u, d))).toBe(false);
  }
  for (const d of [3.05, 3.21, 3.37]) expect(clearPath(nav, point(7, -5.32, d), point(7, 5.32, d))).toBe(true);
});

it('checks the four batches, recessed entrances, glazing and restored upper floors in the actual Blender export', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + 'DiestGables.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [67.012, 15.5235, 34.726],
    tolerance: 0.012,
    parts: { DiestGables_Frame: 1, DiestGables_Counter: 1, DiestGables_Brick: 1, DiestGables_Glas: 1 },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.position.set(gableCentre.x, plan.grade, gableCentre.z);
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

  for (const [i, u] of doors) {
    const hit = ray(i, u + 0.171);
    expect(hit.part, String(i)).toBe('DiestGables_Glas');
    expect(hit.d, String(i)).toBeCloseTo(0.125, 3);
  }
  // The rectangular window frames must stay behind the curved stonework.
  for (const side of [-1, 1]) {
    for (const u of [3.059, 3.403]) expect(ray(5, side * u, 3.53).d).toBeCloseTo(0.557, 3);
    for (const u of [3.085, 3.378]) expect(ray(5, side * u, 3.53).d).toBeCloseTo(0.5505, 3);
  }
  for (const [i, u] of [
    [0, -1.49],
    [1, -0.88],
    [2, 0.427],
    [3, -4.283],
    [5, 4.173],
    [6, -1.893],
    [7, 1.16],
    [8, 0.568],
    [9, 2.161],
    [11, -1.322],
    [13, -1.13],
  ]) {
    expect(ray(i, u, 1.269).d, String(i)).toBeCloseTo(0.502, 3);
  }
  for (const [i, u, h] of [
    [0, -2.066, 11.148],
    [0, 2.04, 8.52],
    [1, 2.24, 8.24],
    [3, -1.344, 13.053],
    [5, 0, 9.117],
    [6, 0.44, 11.231],
    [7, 1.39, 10.227],
    [8, 0.22, 9.2],
    [9, 0, 12.53],
    [11, 0.75, 9.87],
    [13, -0.25, 8.65],
  ])
    expect(ray(i, u, h).d, String(i)).toBeGreaterThan(0.11);
  material.dispose();
});
