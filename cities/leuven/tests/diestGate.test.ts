import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { clearPath } from '../../../shared/game.ts';
import { gateDisplays as rows, gateCentre } from '../../../shared/diestWest.ts';
import plan from '../../../shared/diestGate.json';
import { gateWindow, gateUpper } from '../../../web/src/game/diestWest.ts';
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
  [0, -1.749],
  [1, -1.672],
  [2, -1.608],
  [2, 4.026],
  [5, 0],
  [6, -2.384],
  [7, 0.382],
  [8, 1.689],
  [9, -1.347],
  [10, -1.112],
  [11, 1.167],
  [12, 0.707],
];
it('removes just the eight shop records and the upper wall facing the clothing store', async () => {
  const text = readFileSync(dir + 'windows.json', 'utf8');
  const raw = JSON.parse(text) as Shop[];
  expect(raw.filter(gateWindow)).toHaveLength(8);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(text));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(gateWindow)).toBe(false);
    expect(rows).toHaveLength(13);
    expect(
      raw
        .filter(gateWindow)
        .map(([name]) => name)
        .sort(),
    ).toEqual(
      [
        'Accent',
        'Loncin',
        'Sheikh & Sons',
        'Workzone',
        'Frituur Smullende Heks',
        'BLACK&WHITE',
        "Domino's",
        'Sheikh & Sons',
      ].sort(),
    );
    for (const shop of raw.filter(gateWindow)) expect(hasDisplay(shop[3], shop[4]), shop[0]).toBe(true);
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
    .filter(([x, z]) => gateUpper(x, z));
  expect(walls).toHaveLength(1);
  for (const wall of walls)
    elevation(wall, 26, () => {
      throw Error('Second wall at ' + wall[0]);
    });
});

it('meets both neighbours along the changing building line', () => {
  for (let right = 1; right < rows.length; right++) {
    if (right === 4) continue;
    const left = right - 1;
    const a = point(left, rows[left].width / 2, 0),
      b = point(right, -rows[right].width / 2, 0);
    expect(Math.hypot(a.x - b.x, a.z - b.z), rows[right].name).toBeLessThan(0.001);
  }
  expect(rows[2].width).toBeCloseTo(11.84, 2);
  expect(rows[5].width).toBeCloseTo(3.24, 2);
  expect(rows[10].width).toBeCloseTo(13.46, 2);
  expect(point(0, -rows[0].width / 2, 0)).toEqual({ x: 909.1875, z: -268.5625 });
  expect(point(12, rows[12].width / 2, 0)).toEqual({ x: 890, z: -244.5625 });
});

it('keeps the doors approachable without opening a path through their glass', () => {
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
  for (const [i, u, d] of plan.stands) expect(nav.positionOpen(point(i, u, d)), rows[i].name).toBe(false);
  for (const d of [2.242, 2.52, 2.74]) {
    expect(clearPath(nav, point(6, -2.8, d), point(7, 3.35, d))).toBe(true);
    expect(clearPath(nav, point(7, 3.35, d), point(8, 3.12, d))).toBe(true);
  }
});

it('leaves a continuous path between the parked bikes and the display windows at 263 and 265', () => {
  const nav = playableGrid();
  for (const [i, u] of [
    [1, 1.285],
    [2, -4.25],
  ]) {
    expect(nav.positionOpen(point(i, u, 2.36))).toBe(false);
    for (const d of [1.23, 1.36, 1.48]) {
      expect(clearPath(nav, point(i, u - 1.08, d), point(i, u + 1.08, d))).toBe(true);
    }
  }
});

it('checks the four batches, recessed entrances, glazing and restored upper floors in the actual Blender export', async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'DiestGate.glb')).buffer, '');
  checkBlender(scene, {
    metres: [49.761, 15.26, 51.726],
    tolerance: 0.012,
    parts: { DiestGate_Frame: 1, DiestGate_Counter: 1, DiestGate_Brick: 1, DiestGate_Glas: 1 },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.position.set(gateCentre.x, plan.grade, gateCentre.z);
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
    const hit = ray(i, u + 0.171, 1.691);
    if (i === 0) {
      // The frosted inset is on the outside of the glazed door.
      expect(hit.d).toBeCloseTo(0.159, 3);
      continue;
    }
    expect(hit.part, rows[i].name).toBe('DiestGate_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.125, 3);
  }
  for (const [i, u] of [
    [1, 0.687],
    [2, -3.382],
    [3, -1.014],
    [4, -2.332],
    [6, 2.471],
    [7, -0.91],
    [8, -1.782],
    [9, 1.168],
    [10, -4.316],
    [11, -0.911],
    [12, -1.051],
  ]) {
    const hit = ray(i, u, i === 9 ? 1.18 : 2.214);
    expect(hit.part, rows[i].name).toBe('DiestGate_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.502, 3);
  }
  expect(ray(0, 1.12, 1.485).d).toBeGreaterThan(0.523);
  expect(ray(9, 0.746, 1.98).d).toBeGreaterThan(0.575);
  expect(ray(7, -0.89, 5.742).d).toBeGreaterThan(0.95);
  for (let i = 0; i < rows.length; i++) expect(ray(i, 0.028, 8.118).d, rows[i].name).toBeGreaterThan(0.1);
});
