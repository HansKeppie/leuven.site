import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { clearPath } from '../../../shared/game.ts';
import { sportsDisplays as rows, sportsCentre } from '../../../shared/diestWest.ts';
import plan from '../../../shared/diestSports.json';
import { sportsWindow, sportsUpper } from '../../../web/src/game/diestWest.ts';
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
  [0, 0],
  [1, 0.643],
  [3, -1.733],
  [5, 6.172],
  [8, 0],
  [10, -1.426],
  [11, 1.756],
  [12, 0],
  [14, -1.927],
];
it('removes eight shop pins and twelve former façades, including the two doors under the PME display', async () => {
  const text = readFileSync(dir + 'windows.json', 'utf8');
  const raw = JSON.parse(text) as Shop[];
  expect(raw.filter(sportsWindow)).toHaveLength(8);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(text));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(sportsWindow)).toBe(false);
    expect(rows).toHaveLength(15);
    expect(rows[14].x).toBeCloseTo(466.281, 2);
    expect(rows[13].name).toBe('LolaLiza display');
    for (const shop of raw.filter(sportsWindow)) expect(hasDisplay(shop[3], shop[4]), shop[0]).toBe(true);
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
    .filter(([x, z]) => sportsUpper(x, z));
  expect(walls).toHaveLength(12);
  for (const wall of walls)
    elevation(wall, 26, () => {
      throw Error('Second wall at ' + wall[0]);
    });
});

it('joins the façades including all three faces of the café, the car park return and the two LolaLiza houses', () => {
  for (const [a, b] of [
    [1, 2],
    [2, 3],
    [3, 4],
    [6, 5],
    [7, 8],
    [8, 9],
    [10, 7],
    [11, 10],
    [12, 11],
    [13, 12],
    [14, 13],
  ]) {
    const p = point(a, rows[a].width / 2, 0),
      q = point(b, -rows[b].width / 2, 0);
    expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(0.001);
  }
  expect(rows[5].width).toBeCloseTo(30.09, 2);
  expect(rows[14].width).toBeCloseTo(7.708, 2);
});

it('protects the folding doors, pavement furniture and continuous route around the café', () => {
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
    if (i === 7)
      for (const a of [-0.59, 0.59]) {
        expect(nav.positionOpen(point(i, u + a, d))).toBe(false);
        expect(nav.positionOpen(point(i, u, d + a))).toBe(false);
      }
  }
  for (const d of [3.05, 3.21, 3.37]) expect(clearPath(nav, point(7, -4.88, d), point(7, 4.88, d))).toBe(true);
});

it('checks the four batches, recessed entrances, glazing and restored upper floors in the actual Blender export', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + 'DiestSports.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [100.064, 20.065, 29.357],
    tolerance: 0.012,
    parts: { DiestSports_Frame: 1, DiestSports_Counter: 1, DiestSports_Brick: 1, DiestSports_Glas: 1 },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.position.set(sportsCentre.x, plan.grade, sportsCentre.z);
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
    expect(hit.part, String(i)).toBe('DiestSports_Glas');
    expect(hit.d, String(i)).toBeCloseTo(0.125, 3);
  }
  for (const [i, u] of [
    [0, 2.77],
    [1, -1.5],
    [2, -0.33],
    [3, 2],
    [4, 0.3],
    [5, -5.22],
    [7, -0.53],
    [10, 0.72],
    [11, -0.54],
    [13, 1.82],
    [14, 2.163],
  ]) {
    expect(ray(i, u, 1.269).d, String(i)).toBeCloseTo(0.502, 3);
  }
  for (const [i, h] of [
    [0, 10.81],
    [2, 10.981],
    [3, 10.844],
    [5, 16.91],
    [7, 13.119],
    [10, 11.38],
    [12, 10.66],
    [14, 10.94],
  ])
    expect(ray(i, 0.93, h).d, String(i)).toBeGreaterThan(0.11);
  material.dispose();
});
