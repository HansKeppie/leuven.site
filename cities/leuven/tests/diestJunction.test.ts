import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { junctionDisplays as rows, junctionSpot as at, junctionCentre } from '../../../shared/diestWest.ts';
import plan from '../../../shared/diestJunction.json';
import { junctionWindow, junctionUpper } from '../../../web/src/game/diestWest.ts';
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
  [0, 1.636, -2.224],
  [1, 0.757, -1.92],
  [2, 0, -1.689],
  [3, 1.761, -1.322],
  [4, -0.637, 1.253],
  [5, 0, -1.992],
  [6, 1.57, -1.131],
  [12, 3.388, 0.92],
];

it('covers the eight pins, the buried party wall and the Vanderkelenstraat return without dropping adjacent shops', async () => {
  const text = readFileSync(dir + 'windows.json', 'utf8');
  const raw = JSON.parse(text) as Shop[];
  expect(raw.filter(junctionWindow)).toHaveLength(8);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(text));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(junctionWindow)).toBe(false);
    for (const [x, z] of [
      [165.09, -2.8],
      [208.48, -23.95],
    ])
      expect(hasDisplay(x, z)).toBe(true);
    expect(hasDisplay(211.52, -38.94)).toBe(true);
    for (const n of ['Vivantia Vaartstraat', 'Multipharma'])
      expect(
        shops.some(([name]) => name === n),
        n,
      ).toBe(true);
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
    .filter(([x, z]) => junctionUpper(x, z));
  expect(walls).toHaveLength(13);
  for (const wall of walls)
    elevation(wall, 26, () => {
      throw Error('Second wall at ' + wall[0]);
    });
});

it('keeps the full crossing, side streets, café aisle and both residential doorways accessible', () => {
  const nav = playableGrid();
  for (const [i, { width }] of rows.entries()) {
    for (let u = -width / 2; u < width / 2; u += 0.114) expect(nav.positionOpen(point(i, u, 0.494))).toBe(false);
  }
  for (const [i, u] of [...doors, [0, -5.96], [3, -3.689]])
    expect(clearPath(nav, point(i, u, 5.08), point(i, u, 1.226)), String(i)).toBe(true);
  expect(nav.positionOpen({ x: 162.34, z: -11.81 })).toBe(true);
  expect(nav.positionOpen(point(0, -4.88, 3.396))).toBe(false);
  for (const x of plan.tables)
    for (const d of plan.aisles)
      for (const u of [-0.564, 0, 0.564]) expect(nav.positionOpen(point(0, x + u, d))).toBe(false);
  for (const x of plan.palms) expect(nav.positionOpen(point(0, x, 3.55))).toBe(false);
  for (let offset = -0.72; offset <= 0.72; offset += 0.12) {
    expect(clearPath(nav, at(-53, 8 + offset), at(61, 6 + offset))).toBe(true);
    expect(clearPath(nav, at(38 + offset, 5), at(38 + offset, -8))).toBe(true);
    expect(clearPath(nav, at(40 + offset, 6), at(43 + offset, 20))).toBe(true);
  }
});

it('puts Cook & Serve glazing on the diagonal, the door farther east, and the cosmetics entrance on the return', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + 'DiestJunction.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [110.121, 18.172, 34.782],
    tolerance: 0.012,
    parts: { DiestJunction_Frame: 1, DiestJunction_Counter: 1, DiestJunction_Brick: 1, DiestJunction_Glas: 1 },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.rotation.y = plan.yaw;
  scene.position.set(junctionCentre.x, plan.grade, junctionCentre.z);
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
    expect(door.part, String(i)).toBe('DiestJunction_Glas');
    expect(door.d).toBeCloseTo(0.125, 3);
    expect(ray(i, v).d, String(i)).toBeCloseTo(0.502, 3);
  }
  for (const i of [7, 8, 9, 10, 11]) expect(ray(i, 0.201).d, String(i)).toBeCloseTo(0.502, 3);
  expect(ray(3, 2.18, 15.242).d).toBeGreaterThan(0.1);
  expect(ray(12, 3.621, 4.694).d).toBeGreaterThan(0.4);
  material.dispose();
});
