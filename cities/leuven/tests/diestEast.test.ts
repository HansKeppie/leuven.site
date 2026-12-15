import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import {
  eastDisplays as rows,
  junctionSpot as at,
  eastCentre,
  manoTree,
  shiftDiestTrees,
} from '../../../shared/diestWest.ts';
import junction from '../../../shared/diestJunction.json';
import plan from '../../../shared/diestEast.json';
import { eastWindow, eastUpper } from '../../../web/src/game/diestWest.ts';
import { shopSites, type Shop } from '../../../web/src/game/shopSites.ts';
import { elevation, type StreetWall } from '../../../web/src/game/winkelstraten.ts';
import { playableGrid } from './playableGrid.ts';
import { checkBlender } from './checkBlender.ts';

const dir = 'cities/leuven/static/game/';
function point(i: number, u: number, d: number) {
  const { x, z, yaw } = rows[i];
  return { x: x + Math.cos(yaw) * u + Math.sin(yaw) * d, z: z - u * Math.sin(yaw) + d * Math.cos(yaw) };
}
// Index of elevation, centre of the recessed entrance and an adjacent display.
const doors = [
  [0, -3.858, -2.36],
  [0, 0.821, -1.906],
  [1, -2.39, -1.19],
  [1, 0.596, 1.968],
  [2, 0, -1.665],
  [4, 1.939, -0.496],
  [5, -1.762, -0.571],
  [5, 1.539, -0.315],
  [6, 0, -1.516],
  [7, 1.577, -0.734],
  [8, 0, 1.591],
  [9, 0, 1.726],
];

it('replaces precisely eight pins and twelve upper sections up to the INNO and Memling joins', async () => {
  const text = readFileSync(dir + 'windows.json', 'utf8');
  const raw = JSON.parse(text) as Shop[];
  expect(raw.filter(eastWindow)).toHaveLength(8);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(text));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(eastWindow)).toBe(false);
    const second = raw.find(([name, , , x, z]) => name === 'Neckermann' && x === 542.55 && z === -142.67)!;
    expect(eastWindow(second)).toBe(false);
    expect(hasDisplay(second[3], second[4])).toBe(true);
    expect(hasDisplay(271.5, -50.13)).toBe(true);
    for (const shop of raw.filter(eastWindow)) expect(hasDisplay(shop[3], shop[4]), shop[0]).toBe(true);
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
    .filter(([x, z]) => eastUpper(x, z));
  expect(walls).toHaveLength(12);
  for (const wall of walls)
    elevation(wall, 26, () => {
      throw Error('Second wall at ' + wall[0]);
    });
});

it('moves only the MANO tree out of the doorway and keeps both LODs on the same spot', () => {
  const data = new Int16Array([-3506, 432, 7145, 101, -3506, 431, 7146, 97]);
  const original = data.slice();
  shiftDiestTrees(data, 500, 500, () => 28);
  expect(data).toEqual(original);
  shiftDiestTrees(data, 500, -500, (x, z) => {
    expect({ x, z }).toEqual(manoTree);
    return 26.875;
  });
  expect([data[0] / 16 + 500, data[1] / 16, data[2] / 16 - 500, data[3]]).toEqual([
    manoTree.x,
    26.875,
    manoTree.z,
    101,
  ]);
  expect(data.slice(4)).toEqual(original.slice(4));
  expect(playableGrid().positionOpen(manoTree)).toBe(false);
});

it('keeps the doors accessible and a walking line past the posters, flags and tree', () => {
  const nav = playableGrid();
  for (const [i, { width }] of rows.entries()) {
    for (let u = -width / 2; u < width / 2; u += 0.114) expect(nav.positionOpen(point(i, u, 0.494))).toBe(false);
  }
  expect(nav.positionOpen(point(0, -1.962, 1.852))).toBe(false);
  for (const [i, u] of doors) expect(clearPath(nav, point(i, u, 5.08), point(i, u, 1.362)), String(i)).toBe(true);
  for (const [i, u, d] of plan.stands) expect(nav.positionOpen(point(i, u, d))).toBe(false);
  expect(clearPath(nav, point(3, 0, 5), point(3, 0, 1.3))).toBe(true);
  for (let offset = -0.72; offset <= 0.72; offset += 0.12) {
    const path = [
      [55, 6.1],
      [100, 6.1],
      [118, 8.35],
      [139, 14.48],
    ];
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1],
        [u, d] = path[i];
      expect(clearPath(nav, at(a, b + offset), at(u, d + offset)), [a, u, offset].join(' ')).toBe(true);
    }
  }
});

it('recesses both doors at 43 and 45, the double door at 57–59 and the private entrance at 63', async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'DiestEast.glb')).buffer, '');
  checkBlender(scene, {
    metres: [76.172, 18.368, 23.481],
    tolerance: 0.012,
    parts: { DiestEast_Frame: 1, DiestEast_Counter: 1, DiestEast_Brick: 1, DiestEast_Glas: 1 },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.rotation.y = junction.yaw;
  scene.position.set(eastCentre.x, plan.grade, eastCentre.z);
  scene.updateMatrixWorld(true);
  const ray = (i: number, u: number, h = 1.293) => {
    const { x, z } = point(i, u, 1.95),
      { yaw } = rows[i];
    const [hit] = new Raycaster(
      new Vector3(x, Number(plan.fronts[i][6]) + h, z),
      new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)),
      0,
      3,
    ).intersectObject(scene);
    return { d: 1.95 - hit.distance, part: hit.object.name };
  };
  for (const [i, u, v] of doors) {
    // Sample the pane beside the centre stile of each pair.
    const door = ray(i, u + 0.18);
    expect(door.part, String(i)).toBe('DiestEast_Glas');
    expect(door.d).toBeCloseTo(0.125, 3);
    expect(ray(i, v).d, String(i)).toBeCloseTo(0.502, 3);
  }
  // Red glazing under the library canopy, two tiers of oriel above the travel agent.
  expect(ray(9, 2.308).d).toBeGreaterThan(1.13);
  expect(ray(3, 0.414).d).toBeCloseTo(0.125, 3);
  expect(ray(3, 0.414, 3.056).d).toBeGreaterThan(1.48);
  for (const height of [6.821, 11.021]) {
    expect(ray(2, 0.23, height).d).toBeGreaterThan(0.93);
    expect(ray(2, 2.062, height).d).toBeLessThan(0.72);
  }
  expect(ray(1, 0, 4.29).d).toBeGreaterThan(0.59);
  expect(ray(0, 2.45, 16.3).d).toBeGreaterThan(0.14);
  material.dispose();
});
