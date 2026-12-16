import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { toX, toZ } from '../../../shared/geo.ts';
import { fittedFrontFixtures, frontPoint, kwadraat, kwadraatPavement } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { file, left, right, door, wing } = kwadraat;
const front = (u: number, d: number) => frontPoint(kwadraat, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('fits the GRB outline, both wings and the passage without duplicate window displays', async () => {
  for (const [u, d, lon, lat] of [
    [left, -0.01, 4.76474561, 50.92048385], [right, 0.02, 4.76460974, 50.92047959],
    [-12.82, -9.53, 4.76487112, 50.92040229], [-4.44, wing, 4.76475227, 50.92039908],
    [8.54, -2.35, 4.76456279, 50.92045670], [10.34, 0.09, 4.76453534, 50.92047781],
    [10.95, 0.10, 4.76452681, 50.92047761], [19.83, 0.12, 4.76440067, 50.92047359],
  ]) {
    const p = front(u, d);
    expect(Math.hypot(p.x - toX(lon), p.z - toZ(lat))).toBeLessThan(0.015);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([name]) => name === 'Het Kwadraat')).toEqual([
      ['Het Kwadraat', 'Kortrijksebaan', 'restaurant', kwadraat.x, kwadraat.z, kwadraat.yaw, right - left],
    ]);
    for (const [a, b, c, d] of [
      [-12.82, -9.53, -4.44, wing], [-4.44, wing, left, -0.01], [left, -0.01, right, 0.02],
      [right, 0.02, 5.11, -11.473], [8.54, -2.35, 8.59, -5.85], [8.54, -2.35, 10.38, -2.33],
      [10.38, -2.33, 10.34, 0.09], [10.34, 0.09, 19.83, 0.12], [19.83, 0.12, 19.85, -9.30],
    ]) {
      for (let j = 0; j <= 100; j++) {
        const p = front(a + (c - a) * j / 100, b + (d - b) * j / 100);
        expect(hasDisplay(p.x, p.z)).toBe(true);
      }
    }
    for (const p of [front(-14.11, wing), front(7.114, -8.831), front(6.831, 0.162)]) expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('faces both signs towards the street and retains a clear opening under the new storey', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [36.331, 9.494, 16.561],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Blade', 'Brick', 'Dining', 'Entrance', 'Footway', 'Forecourt', 'Frames', 'Grasses', 'Led', 'Lime', 'Mark',
      'Menu', 'Next_Brick', 'Passage', 'Planters', 'Privet', 'Roof', 'Screen', 'Stella', 'Tile', 'Upper', 'Wing',
    ].map((k) => ['Kwadraat_' + k, 1])),
  });
  const bounds = (name: string) => new Box3().setFromObject(scene.getObjectByName('Kwadraat_' + name)!, true);
  expect(bounds('Blade').max.z).toBeCloseTo(1.379, 3);
  expect(bounds('Blade').min.y).toBeGreaterThan(bounds('Entrance').max.y);
  expect(bounds('Mark').min.x).toBeGreaterThan(bounds('Entrance').min.x);
  expect(bounds('Footway').max.y).toBeLessThan(bounds('Frames').min.y);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => { if (m instanceof Mesh) m.material = both; });
  const ray = (u: number, y: number) => new Raycaster(new Vector3(u, y, 4.785), new Vector3(0, 0, -1)).intersectObject(scene);
  for (const [x, d, y, part, contact] of [
    [-9.997, -1.774, 3.91, 'Stella', -4.58], [-4.013, 0.794, 3.837, 'Blade', 0.215],
    [4.146, 0.534, 3.853, 'Blade', 0.419],
  ] as const) {
    const [hit] = new Raycaster(new Vector3(x, y, d), new Vector3(-Math.sign(x), 0, 0)).intersectObject(scene);
    expect(hit.object.name).toBe('Kwadraat_' + part);
    expect(hit.point.x).toBeCloseTo(contact, 3);
  }
  for (const [u, y, d, part] of [
    [0.711, 1.58, -0.34, 'Dining'], [-1.935, 2.066, -0.068, 'Dining'],
    [1.84, 2.139, -0.067, 'Menu'], [3.215, 1.07, -0.067, 'Grasses'],
  ] as const) {
    const [glass, behind] = ray(u, y);
    expect(glass.object.name).toBe('Kwadraat_Screen');
    expect(glass.point.z).toBeCloseTo(d, 3);
    expect(behind.object.name).toBe('Kwadraat_' + part);
  }
  for (const [u, y, part] of [
    [-4.182, 1.18, 'Upper'], [door, 3.876, 'Blade'], [door, 5.318, 'Upper'], [door, 6.423, 'Lime'],
    [-2.895, 0.531, 'Footway'], [7.821, 3.733, 'Next_Brick'], [9.461, 1.321, 'Passage'],
  ] as const) expect(ray(u, y)[0].object.name).toBe('Kwadraat_' + part);
  for (const u of [6.821, 7.234, 7.879]) expect(ray(u, 1.341)).toHaveLength(0);
  both.dispose();
});

it('cuts only the front of the mapped buildings when both masks are available', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model());
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const visit = fittedDisplay(file, openings);
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visit.shop.position.y = 25.95491;
    const reveal = () => { for (const update of openings) update(); };
    uRoomCount.value = uRooms.value.length - 1;
    reveal();
    expect(uRoomCount.value).toBe(uRooms.value.length - 1);
    uRoomCount.value = old;
    reveal();
    expect(uRoomCount.value).toBe(old + 2);
    const inside = (u: number, d: number, y: number) => {
      const p = front(u, d);
      return [old, old + 1].some((i) => {
        const f = uRooms.value[i], dims = uRoomSize.value[i];
        const dx = p.x - f.x, dz = p.z - f.y, depth = dx * f.z + dz * f.w;
        return y > dims.y && y < dims.z && depth > -dims.w && depth < 0.44 && Math.abs(dx * f.w - dz * f.z) < dims.x;
      });
    };

    for (const [u, d] of [[-12.82, -9.56], [-4.44, wing], [left, 0.02], [5.14, 0.02], [5.12, -14]])
      expect(inside(u, d, 29.375)).toBe(true);
    for (const [u, d] of [[10.96, 0.07], [19.84, 0.10], [15.42, -1.51], [15.63, -11.612]])
      expect(inside(u, d, 33.8125)).toBe(true);
    for (const [u, d] of [[-13.046, -9.85], [3.88, -18.391], [7.11, -4.43], [15.46, -21.35]])
      expect(inside(u, d, 29.375)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('keeps a path past the steps and bollards while blocking the walls and planters', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let u = left; u < right; u += 0.047) expect(grid.positionOpen(front(u, 0))).toBe(false);
    for (const [u, d] of [...kwadraat.planters, [-4.98, -0.02], [-4.813, -0.921], [door, 0.633], [8.593, -0.994]])
      expect(grid.positionOpen(front(u, d))).toBe(false);
    for (const u of kwadraat.posts) expect(grid.positionOpen(front(u, 2.127 + 0.006 * u))).toBe(false);
  }
  const recovered = (u: number, d: number) => {
    const p = front(u, d);
    return kwadraatPavement(p.x, p.z);
  };
  expect(recovered(door, 1.114)).toBe(true);
  for (const [u, d] of [[door, 0.421], [door, 2.368], [-5.47, 1.93], [20.31, 1.636]])
    expect(recovered(u, d)).toBe(false);
  const check = (a: ReturnType<typeof front>, b: ReturnType<typeof front>) => {
    expect(clearPath(nav, a, b, 0.021)).toBe(true);
    expect(clearPath(nav, b, a, 0.021)).toBe(true);
  };
  // Sample a 1.20 m strip at 25 mm intervals, bending out around the steps.
  for (let i = 0; i <= 48; i++) {
    const offset = i * 0.025;
    const lane = [-5.213, -2.083, -1.166, 1.794, 2.677, 10.321].map((x) =>
      front(x, 0.522 + offset + 0.47 * Math.max(0, Math.min(1, (2.415 - Math.abs(x - door)) / 0.861))),
    );
    for (let j = 1; j < lane.length; j++) check(lane[j - 1], lane[j]);
    for (const [u, d] of [[door - 0.6, 1.014], [-10.243, -6.743], [6.829, -6.061]])
      check(front(u + offset, d), front(u + offset, 1.993));
  }
  const route = [
    front(-18.722, 4.786), front(-13.964, 2.673), front(-11.357, -2.251), front(-9.246, -5.522),
    front(-11.357, -2.251), front(-9.236, 0.674), front(-6.198, 2.936), front(-4.221, 5.925),
    front(0.163, 7.106), front(-2.086, 3.182), front(0.329, 2.612), front(0.282, 1.174),
    front(0.329, 2.612), front(2.373, 2.916), front(4.874, 3.083), front(7.613, 2.562),
    front(7.294, -2.452), front(7.613, 2.562), front(10.659, 4.381), front(15.148, 3.442),
    front(18.968, 4.345), front(13.487, 2.856), front(8.863, 3.089), front(4.955, 2.743),
    front(2.913, 3.031), front(0.334, 3.692),
  ];
  for (let i = 1; i < route.length; i++) expect(clearPath(nav, route[i - 1], route[i], 0.024)).toBe(true);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/4_4.bin.gz')))('grounds the terrace, passage and three stone steps', async () => {
  const { scene } = await model();
  scene.updateMatrixWorld(true);
  const ground = terrainMesh();
  const p = front(0, 1);
  const base = ground(p.x, p.z)!;
  expect(base).toBeCloseTo(25.95491, 4);
  for (const offset of [-0.477, 0, 0.477]) {
    for (const [name, u, d, rise] of [
      ['Forecourt', -6.521, 1.334, 0.037], ['Forecourt', -9.136, -7.123, 0.026],
      ['Forecourt', 7.552, -3.24, 0.026], ['Forecourt', 13.549, 1.71, 0.037],
      ['Entrance', door, 0.557, 0.201], ['Entrance', door, 0.289, 0.375], ['Entrance', door, 0.099, 0.608],
    ] as const) {
      const q = front(u + offset, d);
      const hit = new Raycaster(new Vector3(u + offset, 1.06, d), new Vector3(0, -1, 0))
        .intersectObject(scene.getObjectByName('Kwadraat_' + name)!)[0];
      expect(hit.point.y + base - ground(q.x, q.z)!).toBeCloseTo(rise, 2);
    }
  }
});
