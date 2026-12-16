import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { clearPath } from '../../../shared/game.ts';
import { pianoDisplays as rows, pianoCentre, shiftDiestTrees, shopGoTree } from '../../../shared/diestWest.ts';
import plan from '../../../shared/diestPiano.json';
import { pianoWindow, pianoUpper } from '../../../web/src/game/diestWest.ts';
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
  [0, 0.043],
  [1, -2.022],
  [3, 0],
  [6, -0.631],
  [7, -1.291],
  [8, -1.413],
  [9, -1.172],
  [10, 0.083],
  [11, -5.737],
  [13, 0.145],
  [14, -0.254],
  [15, -0.416],
];
it('removes just the eight snapshot shops and four upper walls at the piano workshop and Vanden Tymplestraat', async () => {
  const text = readFileSync(dir + 'windows.json', 'utf8');
  const raw = JSON.parse(text) as Shop[];
  expect(raw.filter(pianoWindow)).toHaveLength(8);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(text));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(pianoWindow)).toBe(false);
    expect(rows).toHaveLength(16);
    expect(rows[7].name).toBe('MKT Fashion');
    expect(rows[15].name).toBe('Ladbrokes');
    expect(
      raw
        .filter(pianoWindow)
        .map(([name]) => name)
        .sort(),
    ).toEqual(
      [
        'Bolster',
        'Apotheek Davidts',
        'Ladbrokes',
        'Vigor',
        'All Acoustic Piano Services',
        'Kringwinkel ViTeS',
        'Quick Shop',
        'Alexandre',
      ].sort(),
    );
    for (const [x, z] of [
      [816.01, -242.9],
      [827.32, -238.07],
      [879.64, -241.27],
      [873.97, -239.37],
    ])
      expect(hasDisplay(x, z), String(x)).toBe(true);
    for (const shop of raw.filter(pianoWindow)) expect(hasDisplay(shop[3], shop[4]), shop[0]).toBe(true);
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
    .filter(([x, z]) => pianoUpper(x, z));
  expect(walls).toHaveLength(4);
  for (const wall of walls)
    elevation(wall, 26, () => {
      throw Error('Second wall at ' + wall[0]);
    });
});

it('matches party walls, both corners and the adjoining stretch of Diestsestraat', () => {
  for (const block of [
    [0, 1, 2, 3, 4],
    [5, 6, 7, 8, 9, 10, 11],
    [12, 13, 14, 15],
  ]) {
    for (let i = 1; i < block.length; i++) {
      const left = block[i - 1],
        right = block[i];
      const a = point(left, rows[left].width / 2, 0),
        b = point(right, -rows[right].width / 2, 0);
      expect(Math.hypot(a.x - b.x, a.z - b.z), rows[right].name).toBeLessThan(0.001);
    }
  }
  expect(rows[9].width).toBeCloseTo(4.14, 2);
  expect(rows[11].width).toBeCloseTo(16.74, 2);
  expect(point(0, -rows[0].width / 2, 0)).toEqual({ x: 788.375, z: -227.125 });
});

it('keeps the doors approachable without opening a path through their glass', () => {
  const nav = playableGrid();
  for (const [i, { width }] of rows.entries()) {
    if (i === 12) continue;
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
  for (const d of [2.64, 3.05, 3.31]) expect(clearPath(nav, point(6, -4.83, d), point(7, 2.38, d))).toBe(true);
});

it('moves the tree by 232 out of the doorway and preserves its canopy size', () => {
  const data = new Int16Array([6062, 406, 4098, 135, 6063, 406, 4098, 123]);
  shiftDiestTrees(data, 500, -500, (x, z) => {
    expect({ x, z }).toEqual(shopGoTree);
    return 25.25;
  });
  expect([...data]).toEqual([6033, 404, 4103, 135, 6063, 406, 4098, 123]);
  expect(playableGrid().positionOpen(shopGoTree)).toBe(false);
});

it('opens the drive at Alexandre and keeps the neighbouring display and both jambs solid', () => {
  const nav = playableGrid();
  for (const u of [1.01, 1.66, 2.373]) {
    expect(clearPath(nav, point(12, u, 4.217), point(12, u, -3.024)), String(u)).toBe(true);
    expect(nav.positionOpen(point(12, u, -3.952))).toBe(false);
  }
  for (const u of [0.087, 3.359])
    for (const d of [0.04, -1.858, -3.3]) expect(nav.positionOpen(point(12, u, d))).toBe(false);
  for (const u of [-2.711, -1.907, -0.415]) expect(nav.positionOpen(point(12, u, 0.432))).toBe(false);
});

it('checks the four batches, recessed entrances, glazing and restored upper floors in the actual Blender export', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + 'DiestPiano.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [104.638, 14.76, 31.74],
    tolerance: 0.012,
    parts: { DiestPiano_Frame: 1, DiestPiano_Counter: 1, DiestPiano_Brick: 1, DiestPiano_Glas: 1 },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.position.set(pianoCentre.x, plan.grade, pianoCentre.z);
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

    expect(hit.part, rows[i].name).toBe('DiestPiano_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.125, 3);
  }

  for (const [i, u] of [
    [0, -1.32],
    [1, 1.138],
    [2, -0.33],
    [4, 2.014],
    [6, 1.154],
    [7, 0.741],
    [8, -2.475],
    [9, 0.984],
    [11, 1.836],
    [12, -1.294],
    [13, 1.578],
    [14, -2.176],
  ]) {
    const hit = ray(i, u, i === 9 ? 2.283 : 2.681);
    expect(hit.part, rows[i].name).toBe('DiestPiano_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.502, 3);
  }
  expect(ray(12, 1.51).d).toBeLessThan(-3.85);
  expect(ray(12, 1.51, 3.316).d).toBeGreaterThan(0.445);
  expect(ray(9, 0.468, 2.613).d).toBeGreaterThan(1.95);
  for (const i of [1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15])
    expect(ray(i, 0.028, 8.118).d, rows[i].name).toBeGreaterThan(0.1);
});
