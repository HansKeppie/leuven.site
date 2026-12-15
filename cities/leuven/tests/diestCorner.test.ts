import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { clearPath } from '../../../shared/game.ts';
import {
  cornerDisplays as rows,
  cornerCentre,
  shiftDiestTrees,
  hemaTree,
  cksLocal,
} from '../../../shared/diestWest.ts';
import plan from '../../../shared/diestCorner.json';
import { cornerWindow, cornerUpper } from '../../../web/src/game/diestWest.ts';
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
  [5, 0.026],
  [6, -1.718],
  [7, 0.664],
  [8, -0.32],
  [9, -1.237],
  [10, 0],
  [11, 0.946],
  [12, 0.659],
  [13, -0.82],
  [15, 0],
];
it('replaces only the eight survey records and seven overlapping upper fronts including HEMA’s returns', async () => {
  const text = readFileSync(dir + 'windows.json', 'utf8');
  const raw = JSON.parse(text) as Shop[];
  expect(raw.filter(cornerWindow)).toHaveLength(8);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(text));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(cornerWindow)).toBe(false);
    expect(rows).toHaveLength(17);
    expect(rows[6].name).toBe('WEAR');
    expect(rows[12].name).toBe('SeventyOne');
    expect(shops.some(([name, street]) => street === 'Diestsestraat' && name === 'Apotheek Raf Bex')).toBe(true);
    for (const shop of raw.filter(cornerWindow)) expect(hasDisplay(shop[3], shop[4]), shop[0]).toBe(true);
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
    .filter(([x, z]) => cornerUpper(x, z));
  expect(walls).toHaveLength(7);
  for (const wall of walls)
    elevation(wall, 26, () => {
      throw Error('Second wall at ' + wall[0]);
    });
});

it('joins every return from Weekday through HEMA and every odd frontage to the CKS side window', () => {
  for (let i = 1; i < rows.length; i++) {
    if (i === 6) continue;
    const a = point(i - 1, rows[i - 1].width / 2, 0),
      b = point(i, -rows[i].width / 2, 0);
    expect(Math.hypot(a.x - b.x, a.z - b.z), rows[i].name).toBeLessThan(0.001);
  }
  expect(rows[0].width).toBeCloseTo(13.45, 2);
  expect(rows[11].width).toBeCloseTo(4.45, 2);
  expect(rows[15].width).toBeCloseTo(2.947, 2);
});

it('moves the tree beside the display and clears both corners of the old CKS tile', () => {
  const trees = new Int16Array([-97, 419, 6330, 131, -97, 420, 6331, 93]);
  shiftDiestTrees(trees, 500, -500, (x, z) => {
    expect({ x, z }).toEqual(hemaTree);
    return 26.3125;
  });
  expect(Array.from(trees)).toEqual([-142, 421, 6350, 131, -97, 420, 6331, 93]);
  const nav = playableGrid();
  expect(nav.positionOpen(hemaTree)).toBe(false);
  expect(nav.positionOpen({ x: 493.9375, z: -104.375 })).toBe(true);
  for (const [x, z] of [
    [559.3125, -152.1875],
    [559.375, -153],
  ]) {
    const { u, v } = cksLocal(x, z);
    expect(Math.abs(u)).toBeLessThan(rows[15].width / 2);
    expect(v).toBeGreaterThan(0.95);
    expect(v).toBeLessThan(1.49);
    expect(nav.positionOpen({ x, z })).toBe(true);
  }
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
  for (const d of [3.05, 3.21, 3.37]) expect(clearPath(nav, point(7, -5.32, d), point(8, 3.32, d))).toBe(true);
});

it('checks the four batches, recessed entrances, glazing and restored upper floors in the actual Blender export', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + 'DiestCorner.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [67.411, 15.151, 57.726],
    tolerance: 0.012,
    parts: { DiestCorner_Frame: 1, DiestCorner_Counter: 1, DiestCorner_Brick: 1, DiestCorner_Glas: 1 },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.position.set(cornerCentre.x, plan.grade, cornerCentre.z);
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

  // The number and intercom at 141 must project clear of the display frame.
  for (const u of [-2.197, -2.014]) expect(ray(12, u, 1.829).d).toBeGreaterThan(0.57);
  expect(ray(12, -2.105, 1.491).d).toBeGreaterThan(0.59);
  for (const [i, u] of doors) {
    const hit = ray(i, u + 0.171);
    expect(hit.part, String(i)).toBe('DiestCorner_Glas');
    expect(hit.d, String(i)).toBeCloseTo(0.125, 3);
  }
  for (const [i, u] of [
    [0, 2.52],
    [6, 1.35],
    [7, -2.16],
    [8, 1.58],
    [10, 3.16],
    [11, -0.71],
    [14, 1.68],
    [16, 0.95],
  ]) {
    const hit = ray(i, u);
    expect(hit.part, rows[i].name).toBe('DiestCorner_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.502, 3);
  }
  for (const i of [0, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]) {
    expect(ray(i, 0.09, 7.06).d, rows[i].name).toBeGreaterThan(0.1);
  }
});
