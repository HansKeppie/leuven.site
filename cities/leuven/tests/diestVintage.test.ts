import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { clearPath } from '../../../shared/game.ts';
import { vintageDisplays as rows, vintageCentre } from '../../../shared/diestWest.ts';
import plan from '../../../shared/diestVintage.json';
import { vintageWindow, vintageUpper } from '../../../web/src/game/diestWest.ts';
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
  [0, 1.817],
  [1, -2.346],
  [2, -1.153],
];
it('removes just the two shop records and the upper wall at 255–259', async () => {
  const text = readFileSync(dir + 'windows.json', 'utf8');
  const raw = JSON.parse(text) as Shop[];
  expect(raw.filter(vintageWindow)).toHaveLength(2);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(text));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(vintageWindow)).toBe(false);
    expect(rows.map((site) => site.name)).toEqual(['Think Twice', 'Solidaris Brabant', 'Sewar Snack']);
    expect(
      raw
        .filter(vintageWindow)
        .map(([name]) => name)
        .sort(),
    ).toEqual(['Ice for all', 'Think Twice']);
    for (const shop of raw.filter(vintageWindow)) expect(hasDisplay(shop[3], shop[4]), shop[0]).toBe(true);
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
    .filter(([x, z]) => vintageUpper(x, z));
  expect(walls).toHaveLength(1);
  for (const wall of walls)
    elevation(wall, 26, () => {
      throw Error('Second wall at ' + wall[0]);
    });
});

it('meets both neighbours along the changing building line', () => {
  for (let right = 1; right < rows.length; right++) {
    const left = right - 1;
    const a = point(left, rows[left].width / 2, 0),
      b = point(right, -rows[right].width / 2, 0);
    expect(Math.hypot(a.x - b.x, a.z - b.z), rows[right].name).toBeLessThan(0.001);
  }
  expect(rows[0].width).toBeCloseTo(5.9, 2);
  expect(rows[1].width).toBeCloseTo(6.41, 2);
  expect(rows[2].width).toBeCloseTo(4.11, 2);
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
  for (const d of [1.71, 2.24, 2.98]) {
    expect(clearPath(nav, point(0, -2.8, d), point(1, -2.72, d))).toBe(true);
    expect(clearPath(nav, point(1, -2.72, d), point(2, 1.86, d))).toBe(true);
  }
});

it('checks the four batches, recessed entrances, glazing and restored upper floors in the actual Blender export', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + 'DiestVintage.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [16.89, 13.214, 14.423],
    tolerance: 0.012,
    parts: { DiestVintage_Frame: 1, DiestVintage_Counter: 1, DiestVintage_Brick: 1, DiestVintage_Glas: 1 },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.position.set(vintageCentre.x, plan.grade, vintageCentre.z);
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

    expect(hit.part, rows[i].name).toBe('DiestVintage_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.125, 3);
  }

  for (const [i, u] of [
    [0, -1.742],
    [1, 1.18],
    [2, 1.148],
  ]) {
    const hit = ray(i, u, 2.45);
    expect(hit.part, rows[i].name).toBe('DiestVintage_Glas');
    expect(hit.d, rows[i].name).toBeCloseTo(0.502, 3);
  }
  expect(ray(0, 1.75, 3.669).d).toBeGreaterThan(0.56);
  expect(ray(1, 1.128, 5.37).d).toBeGreaterThan(0.51);
  expect(ray(2, -0.801, 4.466).d).toBeGreaterThan(0.37);
  for (const [i] of doors) expect(ray(i, 0.028, 8.118).d, rows[i].name).toBeGreaterThan(0.1);
});
