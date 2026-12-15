import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { fashionDisplays as rows, junctionSpot as at, fashionCentre } from '../../../shared/diestWest.ts';
import junction from '../../../shared/diestJunction.json';
import plan from '../../../shared/diestFashion.json';
import { fashionWindow, fashionUpper } from '../../../web/src/game/diestWest.ts';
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
  [0, -3.82, 0.169],
  [0, 4.427, 2.533],
  [1, 3.616, -3.816],
  [4, -0.933, -3.084],
  [5, -2.163, -4.664],
  [5, 0.382, 2.731],
  [5, 4.794, 2.731],
  [7, 0, 2.309],
  [8, 3.115, -2.059],
  [9, 0.314, -2.629],
  [11, -3.294, 2.017],
  [11, -0.264, 2.949],
];

it('replaces all eight fashion pins and the old upper walls without losing the opposite shops', async () => {
  const text = readFileSync(dir + 'windows.json', 'utf8');
  const raw = JSON.parse(text) as Shop[];
  expect(raw.filter(fashionWindow)).toHaveLength(8);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(text));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(fashionWindow)).toBe(false);
    for (const [x, z] of [
      [256.92, -59.07],
      [224.13, -45.06],
      [211.52, -38.94],
      [218.76, -42.43],
    ])
      expect(hasDisplay(x, z)).toBe(true);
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
    .filter(([x, z]) => fashionUpper(x, z));
  expect(walls).toHaveLength(9);
  for (const wall of walls)
    elevation(wall, 26, () => {
      throw Error('Second wall at ' + wall[0]);
    });
});

it('leaves a continuous path past the flags and through the crossing with access to every door', () => {
  const nav = playableGrid();
  for (const [i, { width }] of rows.entries()) {
    for (let u = -width / 2; u < width / 2; u += 0.114) expect(nav.positionOpen(point(i, u, 0.494))).toBe(false);
  }
  for (const [i, u] of doors) expect(clearPath(nav, point(i, u, 5.08), point(i, u, 1.362)), String(i)).toBe(true);
  for (const [i, u, d] of plan.stands) expect(nav.positionOpen(point(i, u, d))).toBe(false);
  for (let offset = -0.72; offset <= 0.72; offset += 0.12) {
    expect(clearPath(nav, at(-1, 6 + offset), at(111, 6 + offset))).toBe(true);
    expect(clearPath(nav, at(42 + offset, 8), at(42 + offset, 21))).toBe(true);
  }
});

it('distinguishes the recessed doors from the arched display at 53, both corner panes and the window at 28', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + 'DiestFashion.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [109.174, 17.683, 27.605],
    tolerance: 0.012,
    parts: { DiestFashion_Frame: 1, DiestFashion_Counter: 1, DiestFashion_Brick: 1, DiestFashion_Glas: 1 },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.rotation.y = junction.yaw;
  scene.position.set(fashionCentre.x, plan.grade, fashionCentre.z);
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
    expect(door.part, String(i)).toBe('DiestFashion_Glas');
    expect(door.d).toBeCloseTo(0.125, 3);
    expect(ray(i, v).d, String(i)).toBeCloseTo(0.502, 3);
  }
  for (const i of [2, 3, 6, 10]) expect(ray(i, 0.201).d, String(i)).toBeCloseTo(0.502, 3);
  // Balcony, stone balustrade and three-sided oriel above the old shop labels.
  expect(ray(5, 1.193, 4.312).d).toBeGreaterThan(0.811);
  expect(ray(7, 0.421, 4.896).d).toBeGreaterThan(0.45);
  expect(ray(10, 0, 6.122).d).toBeGreaterThan(0.62);
  // The straight transom stops at the stone arch. A spoke or recessed
  // pane is visible through the top of the fanlight.
  expect(ray(8, 3.376, 3.537).d).toBeLessThan(0.254);
  expect(ray(9, 0, 15.542).d).toBeGreaterThan(0.115);
  material.dispose();
});
