import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { toX, toZ } from '../../../shared/geo.ts';
import { auFlan, fittedFrontFixtures, frontPoint, demoSpel } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const front = (u: number, d: number) => frontPoint(demoSpel, u, d);
const model = (file: string) => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('keeps the Sint-Hubertusstraat pins and reserves the bakery return, the iron fence and all five fronts', async () => {
  // GRB OIDNs 6050600, 2876163, 5534990, 2876161 and 2876160.
  // Last three samples are the kerb at each end and the signal pole.
  for (const [u, d, lon, lat] of [
    [-3.24, 0, 4.68972698, 50.8794273], [3.27, 0.05, 4.68963749, 50.87944203],
    [7.25, -0.04, 4.68958234, 50.87945004], [14.52, -0.01, 4.68948226, 50.87946625],
    [18.91, -0.18, 4.68942118, 50.87947437], [24.35, -0.3, 4.68934584, 50.87948526],
    [29.27, -0.58, 4.68927716, 50.87949363], [29.67, -10.69, 4.68923647, 50.87940646],
    [0.26, -21.97, 4.68960249, 50.87924348], [24.62, -5.04, 4.68932565, 50.87944461],
    [0.18, 3.2, 4.68969107, 50.87946267], [28.77, 1.93, 4.68929274, 50.87951447],
    [26.99, 1.8, 4.68931686, 50.87950943],
  ]) {
    const p = front(u, d);
    expect(Math.hypot(p.x - toX(lon), p.z - toZ(lat))).toBeLessThan(0.015);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Sint-Hubertusstraat')).toEqual([
      ['Demo-Spel', 'Sint-Hubertusstraat', 'toys', demoSpel.x, demoSpel.z, demoSpel.yaw, demoSpel.right - demoSpel.left],
      ['au flan breton', 'Sint-Hubertusstraat', 'bakery', auFlan.x, auFlan.z, auFlan.yaw, auFlan.right - auFlan.left],
    ]);
    for (const { edge } of [demoSpel, auFlan]) {
      for (let i = 1; i < edge.length; i++) {
        const [u, d] = edge[i - 1], [x, z] = edge[i];
        for (let j = 0; j <= 100; j++) {
          const p = front(u + (x - u) * j / 100, d + (z - d) * j / 100);
          expect(hasDisplay(p.x, p.z)).toBe(true);
        }
      }
    }
    for (const p of [front(-5.417, -2.722), front(9.6, 0), front(29.173, -0.192)]) expect(hasDisplay(p.x, p.z)).toBe(true);
    for (const p of [front(-16.14, 0), front(5, 8), front(29.831, -12.56)]) expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('matches the café sign, gold doors, pump, diagonal bakery entrance and the Tervuursestraat glass', async () => {
  const { scene: cafe } = await model(demoSpel.file);
  const { scene: bakery } = await model(auFlan.file);
  checkBlender(cafe, {
    metres: [47.036, 17.536, 13.933],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'BrickSide', 'Doors', 'Fence', 'FineStone', 'Footway', 'Frames', 'Games', 'Glass',
      'Iron', 'Led', 'Lime', 'Roof', 'ShopGlass', 'Sign', 'Slats', 'Transfers', 'Upper',
    ].map(k => ['DemoSpel_' + k, 1])),
  });
  checkBlender(bakery, {
    metres: [17.927, 15.472, 13.224],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Bakery', 'BrickSide', 'Doors', 'FineStone', 'Frames', 'Glass', 'Iron', 'Led',
      'Lime', 'Menu', 'Pattern', 'Pump', 'Roof', 'ShopGlass', 'Sign', 'Signal', 'Upper',
    ].map(k => ['AuFlan_' + k, 1])),
  });
  bakery.position.set(25.022396, 0.514498, -0.026064);
  bakery.rotation.y = auFlan.yaw - demoSpel.yaw;
  bakery.updateMatrixWorld(true);
  const blade = new Box3().setFromObject(cafe.getObjectByName('DemoSpel_Sign')!, true);
  expect(blade.min.y).toBeGreaterThan(4.5);
  expect(blade.max.z).toBeCloseTo(1.395, 3);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  for (const model of [cafe, bakery]) model.traverse((m) => { if (m instanceof Mesh) m.material = both; });
  for (const [u, y, depth, part] of [
    [-3.148, 1.173, -0.148, 'DemoSpel_FineStone'], [-2.556, 1.539, 0.045, 'DemoSpel_Doors'],
    [-2.928, 6.356, 1.388, 'DemoSpel_Sign'], [-2.113, 5.994, -0.142, 'DemoSpel_Glass'],
    [-1.683, 1.57, -0.067, 'DemoSpel_ShopGlass'], [0.969, 1.892, -0.067, 'DemoSpel_ShopGlass'],
    [1.327, 2.664, -0.067, 'DemoSpel_ShopGlass'], [0.11, 0.279, 0.148, 'DemoSpel_Frames'],
    [2.671, 1.518, -0.014, 'DemoSpel_Doors'], [4.12, 2.592, -0.142, 'DemoSpel_Glass'],
    [6.281, 0.937, -0.009, 'DemoSpel_Doors'], [6.166, 4.7, 0.092, 'DemoSpel_Upper'],
    [8.741, 1.957, -0.177, 'DemoSpel_Doors'], [10.822, 1.724, -0.023, 'DemoSpel_Slats'],
    [11.643, 1.425, -0.023, 'DemoSpel_Slats'], [12.862, 4.721, -0.142, 'DemoSpel_Glass'],
    [13.967, 1.621, -0.023, 'DemoSpel_Slats'], [15.783, 1.325, -0.202, 'AuFlan_Glass'],
    [15.434, 4.758, -0.189, 'AuFlan_Glass'], [17.566, 1.657, -0.123, 'AuFlan_Doors'],
    [18.884, 2.171, 2.159, 'AuFlan_Pump'], [19.922, 2.165, -0.194, 'AuFlan_Doors'],
    [21.971, 2.216, -0.434, 'AuFlan_Glass'], [25.526, 3.722, -0.567, 'AuFlan_ShopGlass'],
    [26.369, 2.914, -0.489, 'AuFlan_Frames'], [28.366, 2.783, -1.366, 'AuFlan_ShopGlass'],
    [27.318, 5.773, -0.537, 'AuFlan_Upper'], [29.115, 2.329, -0.465, 'AuFlan_FineStone'],
    [28.47, 3.97, -0.370, 'AuFlan_FineStone'], [27.115, 4.696, -0.286, 'AuFlan_FineStone'],
  ] as const) {
    const ray = new Raycaster(new Vector3(u, y, 3.114), new Vector3(0, 0, -1));
    const [hit] = ray.intersectObjects([cafe, bakery]);
    expect(hit.object.name).toBe(part);
    expect(hit.point.z).toBeCloseTo(depth, 3);
  }
  for (const [d, y, u, part] of [
    [-1.383, 2.221, 28.382, 'AuFlan_ShopGlass'], [-2.991, 2.683, 29.187, 'AuFlan_Frames'],
    [-3.743, 3.049, 29.245, 'AuFlan_FineStone'], [-3.323, 4.354, 29.418, 'AuFlan_Sign'],
    [-4.343, 4.252, 29.276, 'AuFlan_FineStone'], [-6.872, 2.681, 29.017, 'AuFlan_Upper'],
    [-8.724, 6.437, 28.966, 'AuFlan_Upper'],
  ] as const) {
    const ray = new Raycaster(new Vector3(34, y, d), new Vector3(-1, 0, 0));
    const [hit] = ray.intersectObjects([cafe, bakery]);
    expect(hit.object.name).toBe(part);
    expect(hit.point.x).toBeCloseTo(u, 3);
  }
  both.dispose();
});

it('clips the old tile under each loaded replacement without cutting the next house on either street', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValueOnce(await model(demoSpel.file))
    .mockResolvedValueOnce(await model(auFlan.file));
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const visits = [demoSpel, auFlan].map(({ file }) => fittedDisplay(file, openings));
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visits[0].shop.position.y = 24.426113;
    visits[1].shop.position.y = 24.940611;
    const reveal = () => { for (const update of openings) update(); };
    uRoomCount.value = uRooms.value.length;
    reveal();
    expect(uRoomCount.value).toBe(uRooms.value.length);
    uRoomCount.value = old;
    reveal();
    expect(uRoomCount.value).toBe(old + 3);
    const inside = (u: number, d: number, y: number) => [old, old + 1, old + 2].some(i => {
      const f = uRooms.value[i], dims = uRoomSize.value[i];
      const p = front(u, d);
      const dx = p.x - f.x, dz = p.z - f.y, depth = dx * f.z + dz * f.w;
      return y > dims.y && y < dims.z && depth > -dims.w && depth < 0.44 && Math.abs(dx * f.w - dz * f.z) < dims.x;
    });
    for (const [u, d] of [
      [-14.268, -2.926], [-3.19, -2.69], [-3.24, 0.02], [3.27, 0.05], [7.27, 0.02],
      [14.55, -0.01], [18.93, -0.02], [24.28, -0.01], [29.49, -0.04], [29.64, -10.71],
    ]) {
      expect(inside(u, d, 24.691)).toBe(true);
      expect(inside(u, d, 38.421)).toBe(true);
    }
    for (const [u, d] of [[-14.591, -2.103], [29.91, -11.71], [20.39, 2.92], [32, -1]])
      expect(inside(u, d, 29.638)).toBe(false);
  } finally {
    for (const visit of visits) visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('checks both approaches, both arches and the path between the pump and the doorsteps', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (const { edge } of [demoSpel, auFlan]) {
      for (let i = 1; i < edge.length; i++) {
        const [u, d] = edge[i - 1], [x, z] = edge[i];
        for (let j = 0; j <= 100; j++)
          expect(grid.positionOpen(front(u + (x - u) * j / 100, d + (z - d) * j / 100))).toBe(false);
      }
    }
    for (const [u, d] of [auFlan.pier, auFlan.pump, ...auFlan.signals, [-7.8, -0.29], [25.331, -0.071], [29.97, -3.423]])
      expect(grid.positionOpen(front(u, d))).toBe(false);
  }
  const check = (a: ReturnType<typeof front>, b: ReturnType<typeof front>) => {
    expect(clearPath(nav, a, b, 0.021)).toBe(true);
    expect(clearPath(nav, b, a, 0.021)).toBe(true);
  };
  for (let i = 0; i <= 30; i++) {
    const t = i / 30;
    check(front(-3.113, 0.85 + t * 1.72), front(17.741, 0.85 + t * 1.72));
    check(front(17.081, 0.58 + t * 0.68), front(24.312, 0.58 + t * 0.68));
    check(front(20.331, 0.45 + t * 1.8), front(26.491, 0.45 + t * 1.8));
    check(front(26.172, 0.012 + t * 1.34), front(29.737, 0.012 + t * 1.34));
    check(front(30.53 + 1.02 * t, -0.78), front(30.53 + 1.02 * t, -10.415));
    check(front(28.21 + 0.45 * t, 1.079), front(28.21 + 0.45 * t, -0.526));
  }
  const route = [
    front(-8.118, 3.331), front(-5.663, 2.271), front(-3.338, 2.032), front(-1.536, 1.761),
    front(0.527, 1.924), front(2.664, 1.951), front(5.413, 2.543), front(9.905, 2.107),
    front(14.634, 2.317), front(16.412, 2.087), front(17.611, 3.778), front(21.782, 3.496),
    front(23.195, 1.781), front(25.085, 1.581), front(26.091, 1.185), front(28.121, 1.177),
    front(28.314, -0.62), front(28.121, 1.177), front(29.964, 0.729), front(31.479, -1.731),
    front(31.326, -4.08), front(30.974, -8.134), front(34.388, -8.334), front(36.163, -4.917),
    front(34.394, 0.254), front(32.841, 4.798), front(30.318, 7.706), front(24.972, 8.056),
    front(19.721, 7.643), front(13.779, 7.783), front(6.414, 7.799), front(0.642, 7.581),
    front(-5.215, 8.019),
  ];
  for (let i = 1; i < route.length; i++) check(route[i - 1], route[i]);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/-1_-1.bin.gz')))('grounds the sloping pavement and its return onto Tervuursestraat', async () => {
  const { scene } = await model(demoSpel.file);
  scene.updateMatrixWorld(true);
  const ground = terrainMesh();
  const p = front(0, 1), f = frontPoint(auFlan, 0, 1);
  const base = ground(p.x, p.z)!;
  expect(base).toBeCloseTo(24.426113, 5);
  expect(ground(f.x, f.z)! - base).toBeCloseTo(0.514498, 5);
  const down = new Vector3(0, -1, 0);
  const court = scene.getObjectByName('DemoSpel_Footway')!;
  for (const [u, d] of [
    [-1.417, 1.473], [1.233, 2.783], [3.541, 1.758], [5.137, 0.234], [7.887, 1.137],
    [9.641, 2.633], [12.714, 1.799], [16.419, 1.598], [18.887, 0.724], [19.882, 1.723],
    [23.43, 2.052], [26.339, 0.527], [28.629, 0.328], [30.917, -2.14], [31.343, -7.212],
  ]) {
    const q = front(u, d);
    const [hit] = new Raycaster(new Vector3(u, 1.878, d), down).intersectObject(court);
    expect(hit, `Ground under ${u}, ${d}`).toBeDefined();
    const rise = hit.point.y + base - ground(q.x, q.z)!;
    expect(rise).toBeGreaterThan(0.018);
    expect(rise).toBeLessThan(0.042);
  }
});
