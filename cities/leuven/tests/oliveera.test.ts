import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { toX, toZ } from '../../../shared/geo.ts';
import { fittedFrontFixtures, frontPoint, oliveera } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { file, left, right, edge } = oliveera;
const front = (u: number, d: number) => frontPoint(oliveera, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('reserves the stepped walls and places one Oliveera record between 13 and 17', async () => {
  for (const [u, d, lon, lat] of [
    [-10.42, -2.38, 4.73814967, 50.87680024], [-7.1, -1.76, 4.73817637, 50.87677506],
    [left, -1.74, 4.73821403, 50.87675043], [0.5, -1.72, 4.73825144, 50.87672596],
    [0.5, -2.22, 4.73825663, 50.87672914], [right, -2.21, 4.73829146, 50.87670648],
    [4.04, -1.94, 4.73828893, 50.87670466], [11.02, -1.89, 4.73835784, 50.87665949],
    [18, -1.84, 4.73842676, 50.87661433],
  ]) {
    const p = front(u, d);
    expect(Math.hypot(p.x - toX(lon), p.z - toZ(lat))).toBeLessThan(0.015);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([name]) => name === 'Oliveera White Couture')).toEqual([
      ['Oliveera White Couture', 'Gezusters Grégoirestraat', 'clothes', oliveera.x, oliveera.z, oliveera.yaw, right - left],
    ]);
    for (let j = 0; j <= 100; j++) {
      const u = -10.42 + 28.42 * j / 100;
      for (const q of [front(u, 0), front(u, -1.74), front(u, -2.35), front(-10.42, -0.157 * j)])
        expect(hasDisplay(q.x, q.z)).toBe(true);
    }
    for (const q of [front(20.64, -1.84), front(-13.38, -2.19), front(2.07, 3.28)])
      expect(hasDisplay(q.x, q.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('fits two pairs of garages, the three-panel door and a small wall sign below the lamp', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [32.864, 10.159, 23.014],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Beds', 'Boxes', 'Brick', 'Diagonal', 'Eaves', 'Forecourt', 'Garages', 'Plaque', 'Porch',
      'Privet', 'Rails', 'Screen', 'Stems', 'Tile', 'Windows',
    ].map((k) => ['Oliveera_' + k, 1])),
  });
  const bounds = (name: string) => new Box3().setFromObject(scene.getObjectByName('Oliveera_' + name)!, true);
  expect(bounds('Brick').min.x).toBeCloseTo(-10.42, 3);
  expect(bounds('Tile').max.y).toBeCloseTo(9.077, 3);
  const plate = bounds('Plaque');
  expect(plate.max.x - plate.min.x).toBeCloseTo(0.434, 3);
  expect(plate.max.y - plate.min.y).toBeCloseTo(0.328, 3);
  expect(plate.min.x).toBeGreaterThan(oliveera.door + 0.547);
  expect(plate.max.z).toBeCloseTo(-2.154, 3);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => { if (m instanceof Mesh) m.material = both; });
  for (const [u, y, d, part] of [
    [-8.667, 4.163, -2.413, 'Windows'], [-5.141, 4.16, -1.818, 'Windows'],
    [-1.45, 3.456, -1.569, 'Screen'], [-1.623, 1.416, -1.829, 'Garages'],
    [-3.568, 0.146, -1.707, 'Garages'], [0.326, 5.847, -1.74, 'Brick'],
    [2.074, 1.195, -2.302, 'Porch'], [1.632, 1.245, -2.167, 'Porch'],
    [2.911, 1.637, -2.16, 'Plaque'], [2.91, 2.088, -1.989, 'Porch'],
    [2.06, 4.747, -2.294, 'Windows'], [3.622, 3.518, -2.216, 'Brick'],
    [5.256, 1.141, -1.98, 'Porch'], [5.72, 4.487, -2.496, 'Windows'],
    [9.158, 3.779, -2.257, 'Screen'], [10.954, 1.089, -1.967, 'Garages'],
    [12.879, 3.579, -2.257, 'Screen'], [16.27, 1.32, -1.991, 'Porch'],
    [1.382, 6.771, -4.852, 'Tile'], [6.343, 7.914, -6.614, 'Tile'],
  ] as const) {
    const [hit] = new Raycaster(new Vector3(u, y, 0.899), new Vector3(0, 0, -1)).intersectObject(scene);
    expect(hit.object.name).toBe('Oliveera_' + part);
    expect(hit.point.z).toBeCloseTo(d, 3);
  }
  both.dispose();
});

it('removes all four old gables together while keeping number 21', async () => {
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
    visit.shop.position.y = 48.44779;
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
      [-10.85, -0.01], [-10.82, -14.42], [-3.6, 0], [3.63, -14.44], [10.93, -14.47], [18.13, -14.41],
      [-7.21, -2.75], [-0.02, 0.01], [7.23, 0.02], [14.48, 0.03],
    ]) {
      expect(inside(u, d, 47.6)).toBe(true);
      expect(inside(u, d, 56.1875)).toBe(true);
    }
    for (const [u, d] of [[-11.11, 0], [18.17, -14.46], [21.73, -0.04], [0, -15.62], [1.861, 0.56]])
      expect(inside(u, d, 52.15)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('keeps the path to 15 and the whole pavement open around the letterboxes', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let i = 1; i < edge.length; i++) {
      const [u, d] = edge[i - 1], [x, z] = edge[i];
      for (let j = 0; j <= 100; j++)
        expect(grid.positionOpen(front(u + (x - u) * j / 100, d + (z - d) * j / 100))).toBe(false);
    }
    for (const u of oliveera.boxes) expect(grid.positionOpen(front(u, 2.887))).toBe(false);
    for (const [u, d] of [[-8.38, 2.77], [0.62, 1.956], [3.611, 0.97], [0.897, -1.804], [10.461, 1.33]])
      expect(grid.positionOpen(front(u, d))).toBe(false);
  }
  const check = (a: ReturnType<typeof front>, b: ReturnType<typeof front>) => {
    expect(clearPath(nav, a, b, 0.021)).toBe(true);
    expect(clearPath(nav, b, a, 0.021)).toBe(true);
  };
  for (let i = 0; i <= 48; i++) {
    const o = 0.025 * i;
    check(front(-14.619, 3.61 + o), front(17.762, 3.61 + o));
    check(front(1.357 + o, 4.917), front(1.357 + o, -1.436));
  }
  const route = [
    front(-21.466, 5.318), front(-16.584, 4.392), front(-12.112, 6.618), front(-8.118, 4.925),
    front(-5.143, 4.141), front(-3.187, 2.313), front(-1.657, 1.836), front(-1.347, 4.632),
    front(0.616, 5.864), front(2.052, 4.446), front(2.031, 1.876), front(2.018, -0.438),
    front(2.244, -1.371), front(2.032, 1.867), front(2.073, 4.625), front(4.684, 4.537),
    front(7.741, 4.691), front(11.781, 5.283), front(15.716, 5.874), front(20.741, 7.873),
    front(16.142, 10.985), front(10.634, 11.345), front(6.142, 10.847), front(1.172, 9.914),
    front(-3.513, 10.449), front(-10.847, 9.384),
  ];
  for (let i = 1; i < route.length; i++) check(route[i - 1], route[i]);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/2_-1.bin.gz')))('grounds the entrance path and setts on the slope', async () => {
  const { scene } = await model();
  scene.updateMatrixWorld(true);
  const ground = terrainMesh();
  const p = front(0, 1);
  const base = ground(p.x, p.z)!;
  expect(base).toBeCloseTo(48.44779, 4);
  for (const [u, d] of [
    [-10.163, 4.928], [-7.023, 4.196], [0.638, 4.062], [-4.287, 3.823],
    [1.856, -1.288], [2.163, 2.13], [2.232, 0.814], [5.93, 2.911],
    [7.912, 4.369], [13.124, 4.563], [16.694, 3.839], [14.68, 6.425],
  ]) {
    const q = front(u, d);
    const [hit] = new Raycaster(new Vector3(u, 1.06, d), new Vector3(0, -1, 0))
      .intersectObject(scene.getObjectByName('Oliveera_Forecourt')!);
    const rise = hit.point.y + base - ground(q.x, q.z)!;
    expect(rise).toBeGreaterThan(0.022);
    expect(rise).toBeLessThan(0.048);
  }
});
