import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { toX, toZ } from '../../../shared/geo.ts';
import { fittedFrontFixtures, frontPoint, docsBar } from '../../../shared/fittedFronts.ts';
import { elevation, type StreetWall } from '../../../web/src/game/winkelstraten.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { file, edge } = docsBar;
const front = (u: number, d: number) => frontPoint(docsBar, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('locates the two doorways and canopy at 246 and retains a single pub', async () => {
  for (const [u, d, lon, lat] of [
    [-12.05, 0.03, 4.68832738, 50.88204846], [-5.47, 0.01, 4.68841578, 50.88202929],
    [-5.03, 0, 4.68842178, 50.88202803], [-3.54, -1.53, 4.68844891, 50.88203668],
    [-1.13, -1.03, 4.68847889, 50.88202541], [3.97, 0.01, 4.68854251, 50.88200151],
    [4.46, 0.03, 4.68854904, 50.88199997], [9.73, 0.15, 4.68861926, 50.88198347],
    [-5.48, 0.3, 4.68841428, 50.88202689], [4.37, 0.67, 4.68854481, 50.88199475],
    [-2.67, 1.63, 4.68844594, 50.88200731], [0.94, 3.53, 4.68848551, 50.88198056],
  ]) {
    const p = front(u, d);
    expect(Math.hypot(p.x - toX(lon), p.z - toZ(lat))).toBeLessThan(0.015);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([name]) => name === "Doc's Bar")).toEqual([
      ["Doc's Bar", 'Brusselsestraat', 'pub', docsBar.x, docsBar.z, docsBar.yaw, docsBar.right - docsBar.left],
    ]);
    for (let i = 1; i < edge.length; i++) {
      const [u, d] = edge[i - 1], [x, z] = edge[i];
      for (let j = 0; j <= 100; j++) {
        const a = u + (x - u) * j / 100;
        for (const p of [front(a, 0), front(a, d + (z - d) * j / 100)]) expect(hasDisplay(p.x, p.z)).toBe(true);
      }
    }
    for (const p of [front(-13.182, 0), front(10.829, 0), front(-2.01, -2.332), front(0.141, 0.921)])
      expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
  // The grey house occupies the old loft wall at 244. Keep the one across the street.
  const { Brusselsestraat } = JSON.parse(readFileSync(dir + 'winkelstraten.json', 'utf8')) as Record<string, StreetWall[]>;
  for (const [x, expected] of [[-838.625, false], [-846.03125, true]] as const) {
    const row = Brusselsestraat.find(([a]) => a === x)!;
    const put = vi.fn();
    elevation(row, row[4] - 11, put);
    expect(put.mock.calls.length > 0).toBe(expected);
  }
});

it('fits four arches under the tapered canopy, two plaques, raised letters and the dormer', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [21.783, 13.089, 14.749],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Arches', 'Bikes', 'Brick', 'Canopy', 'Doors', 'Eaves', 'FineStone', 'Footway', 'Joinery',
      'Letters', 'Notices', 'Plaques', 'Privet', 'Racks', 'Render', 'Roof', 'Screen',
    ].map((k) => ['DocsBar_' + k, 1])),
  });
  const bounds = (name: string) => new Box3().setFromObject(scene.getObjectByName('DocsBar_' + name)!, true);
  expect(bounds('Arches').max.y).toBeCloseTo(3.362, 3);
  expect(bounds('Canopy').min.y).toBeCloseTo(3.597, 3);
  expect(bounds('Letters').max.z).toBeCloseTo(0.099, 3);
  expect(bounds('Letters').max.y).toBeLessThan(bounds('Plaques').min.y);
  expect(bounds('Bikes').min.z).toBeGreaterThan(1.65);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => { if (m instanceof Mesh) m.material = both; });
  // Sight lines at street level, over both ends of the canopy and up to the dormer.
  for (const [u, y, depth, part] of [
    [-11.165, 1.173, -0.082, 'Screen'], [-10.563, 5.018, -0.084, 'Screen'], [-6.57, 8.118, -0.096, 'Screen'],
    [-5.199, 1.51, 0.047, 'Doors'], [-4.364, 1.273, -0.718, 'Doors'], [-2.622, 1.352, -1.416, 'Screen'],
    [-2.282, 1.349, -1.347, 'Screen'], [-2.811, 2.658, -1.293, 'Arches'], [-2.513, 3.319, -1.225, 'Arches'],
    [-1.667, 2.357, -1.035, 'Arches'], [-1.641, 1.175, -1.060, 'Arches'], [-0.671, 1.434, -1.016, 'Screen'],
    [-0.711, 0.373, -0.884, 'Arches'], [1.113, 1.831, -0.650, 'Screen'], [2.962, 1.593, -0.271, 'Screen'],
    [3.867, 0.721, 0.070, 'Arches'], [4.342, 1.195, 0.030, 'FineStone'], [-5.393, 3.722, 0.327, 'Canopy'],
    [4.276, 3.72, 0.690, 'Canopy'], [-4.781, 4.954, 0.171, 'Plaques'], [-2.494, 4.15, 0.091, 'Letters'],
    [0.321, 4.146, 0.022, 'FineStone'], [3.833, 4.875, 0.201, 'Plaques'], [-2.341, 5.477, 0.013, 'Joinery'],
    [1.171, 5.441, -0.086, 'Screen'], [-3.242, 7.452, 0.667, 'Eaves'], [-2.37, 8.691, -0.507, 'Roof'],
    [5.396, 1.447, -0.058, 'Screen'], [8.627, 2.517, 0.148, 'Joinery'], [8.624, 8.316, 0.016, 'Screen'],
  ] as const) {
    const ray = new Raycaster(new Vector3(u, y, 1.399), new Vector3(0, 0, -1));
    const [hit] = ray.intersectObject(scene);
    expect(hit.object.name).toBe('DocsBar_' + part);
    expect(hit.point.z).toBeCloseTo(depth, 3);
  }
  both.dispose();
});

it('clips the three old gables but keeps the corner and the wing behind the dormer', async () => {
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
    visit.shop.position.y = 28.507113;
    const reveal = () => { for (const update of openings) update(); };
    uRoomCount.value = uRooms.value.length;
    reveal();
    expect(uRoomCount.value).toBe(uRooms.value.length);
    uRoomCount.value = old;
    reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const f = uRooms.value[old], dims = uRoomSize.value[old];
    const inside = (u: number, d: number, y: number) => {
      const p = front(u, d);
      const dx = p.x - f.x, dz = p.z - f.y, depth = dx * f.z + dz * f.w;
      return y > dims.y && y < dims.z && depth > -dims.w && depth < 0.44 && Math.abs(dx * f.w - dz * f.z) < dims.x;
    };
    for (const [u, d] of [
      [-12.04, 0.03], [-8.91, 0.08], [-5.53, 0.1], [-0.06, 0.06], [5.47, -0.01],
      [4.49, 0.2], [7.09, -1.82], [9.76, 0.16], [9.55, 0.3],
    ]) {
      expect(inside(u, d, 28.1)).toBe(true);
      expect(inside(u, d, 37)).toBe(true);
    }
    for (const [u, d] of [[-12.41, 0.1], [-15.59, -2.58], [13.04, -2.42], [-9.21, -15.89], [9.33, -24.03]])
      expect(inside(u, d, 32.362)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('keeps both approaches and doorways clear of the tree and all eight racks', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let i = 1; i < edge.length; i++) {
      const [u, d] = edge[i - 1], [x, z] = edge[i];
      for (let j = 0; j <= 100; j++)
        expect(grid.positionOpen(front(u + (x - u) * j / 100, d + (z - d) * j / 100))).toBe(false);
    }
    for (const [u, d] of [docsBar.tree, [2.718, 2.601], [7.941, 2.522], [6.446, 2.966]])
      expect(grid.positionOpen(front(u, d))).toBe(false);
    for (let i = 0; i < 8; i++) {
      const u = 1.363 + i * 1.133;
      for (const o of [-0.565, 0, 0.565]) expect(grid.positionOpen(front(u, 2.631 - u * 0.025 + o))).toBe(false);
    }
  }
  const check = (a: ReturnType<typeof front>, b: ReturnType<typeof front>) => {
    expect(clearPath(nav, a, b, 0.021)).toBe(true);
    expect(clearPath(nav, b, a, 0.021)).toBe(true);
  };
  for (let i = 0; i <= 48; i++) {
    const o = 0.025 * i;
    check(front(-11.678, 0.77 + o / 2), front(9.482, 0.77 + o / 2));
    check(front(-3.16 + o, 1.593), front(-3.16 + o, -0.388));
    check(front(-4.471 + o / 2, 1.633), front(-4.471 + o / 2, 0.092));
    check(front(-11.686, 4.24 + o), front(9.66, 4.24 + o));
    check(front(-0.334 + o, 4.174), front(-0.334 + o, 0.792));
  }
  const route = [
    front(-16.153, 1.572), front(-11.928, 1.558), front(-8.612, 1.409), front(-5.372, 1.381),
    front(-3.131, 1.309), front(-3.925, 0.292), front(-2.586, -0.387), front(-1.928, 0.809),
    front(-0.871, 1.125), front(1.634, 1.127), front(3.347, 1.179), front(5.363, 1.227),
    front(8.888, 1.203), front(12.345, 1.588), front(13.167, 5.493), front(9.383, 7.397),
    front(6.336, 6.616), front(3.154, 5.711), front(1.427, 8.641), front(0.103, 5.278),
    front(-2.909, 6.142), front(-4.476, 8.526), front(-5.917, 5.864), front(-8.275, 7.396),
  ];
  for (let i = 1; i < route.length; i++) check(route[i - 1], route[i]);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/-1_0.bin.gz')))('grounds the cobbles, slabs and stone apron', async () => {
  const { scene } = await model();
  scene.updateMatrixWorld(true);
  const ground = terrainMesh();
  const p = front(0, 1);
  const base = ground(p.x, p.z)!;
  expect(base).toBeCloseTo(28.507113, 4);
  for (const [u, d] of [
    [-11.841, 1.228], [-9.688, 0.691], [-7.133, 2.183], [-6.124, 3.225],
    [-4.624, 0.278], [-4.217, -0.246], [-2.861, -0.819], [-2.147, 0.664],
    [-0.764, 1.418], [0.306, 3.273], [1.148, 0.756], [1.831, 2.274],
    [3.368, 0.451], [4.816, 1.204], [5.118, 2.267], [9.379, 0.645],
  ]) {
    const q = front(u, d);
    const [hit] = new Raycaster(new Vector3(u, 1.06, d), new Vector3(0, -1, 0))
      .intersectObject(scene.getObjectByName('DocsBar_Footway')!);
    expect(hit, `Ground under ${u}, ${d}`).toBeDefined();
    const rise = hit.point.y + base - ground(q.x, q.z)!;
    expect(rise).toBeGreaterThan(0.022);
    expect(rise).toBeLessThan(0.046);
  }
});
