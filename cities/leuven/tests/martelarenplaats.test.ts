import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { toX, toZ } from '../../../shared/geo.ts';
import { fittedFrontFixtures, frietverslinder, frontPoint, nuu } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const front = (u: number, d: number) => frontPoint(nuu, u, d);
const model = (file: string) => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('locates the two recesses, chip shop and house at 5 on the matching GRB frontages', async () => {
  // GBG 3999353, 3999351, 3999350, overhang GBA 306279, the
  // address points for 3 and 4, path WGO 3689062 and pole 1389839.
  for (const [u, d, lon, lat] of [
    [-7.41, -0.81, 4.76809301, 50.89557346], [-3.52, -1.96, 4.76811739, 50.89554042],
    [-3.15, -0.86, 4.76810268, 50.89553573], [-0.15, -0.90, 4.76810953, 50.8955091],
    [-0.36, -1.63, 4.76811936, 50.89551191], [4.09, -2.91, 4.76814657, 50.89547399],
    [4.58, -1, 4.76812075, 50.89546719], [5.57, -1, 4.76812289, 50.89545832],
    [9.7, -1.85, 4.76814338, 50.89542277], [13.95, -2.75, 4.76816489, 50.89538615],
    [-3.01, -8.63, 4.76821215, 50.8955447], [6.01, -8.93, 4.76823521, 50.89546488],
    [11.24, 4.69, 4.76805465, 50.89540039], [8.29, 6.64, 4.7680212, 50.89542402],
    [1.2, 4.9, 4.76803082, 50.8954894], [-5.65, 10.94, 4.76793164, 50.89554231],
  ]) {
    const p = front(u, d);
    expect(Math.hypot(p.x - toX(lon), p.z - toZ(lat))).toBeLessThan(0.015);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    const { x, z, width } = frietverslinder;
    expect(shops.filter(([, street]) => street === 'Martelarenplaats')).toEqual([
      ['De Frietverslinder', 'Martelarenplaats', 'fast_food', x, z, nuu.yaw, width],
      ['Nuu.', 'Martelarenplaats', 'ice_cream', nuu.x, nuu.z, nuu.yaw, nuu.right - nuu.left],
    ]);
    expect({ x, z }).toEqual(front(7.635, -1.425));
    expect(width).toBeCloseTo(4.217, 3);
    for (const edge of [nuu.edge, frietverslinder.edge]) {
      for (let i = 1; i < edge.length; i++) {
        const [u, d] = edge[i - 1], [x, z] = edge[i];
        for (let j = 0; j <= 100; j++) {
          const p = front(u + (x - u) * j / 100, d + (z - d) * j / 100);
          expect(hasDisplay(p.x, p.z)).toBe(true);
        }
      }
    }
    expect(hasDisplay(4760.89, -1736.18)).toBe(true); // Old automated display anchor on 5.
    for (const p of [front(-10.641, -0.664), front(-2.154, 1.335), front(15.537, -3.125)])
      expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('fits two glazed recesses and dormers at 3 and keeps the cone over 4 only', async () => {
  const { scene: cafe } = await model(nuu.file);
  const { scene: fries } = await model(frietverslinder.file);
  checkBlender(cafe, {
    metres: [25.153, 10.976, 24.259],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Brick', 'Cafe', 'Doors', 'Drain', 'FineStone', 'Forecourt', 'Glass', 'Iron', 'Led', 'Roof',
      'ShopGlass', 'Sign', 'Terrace', 'Topiary', 'Upper',
    ].map(k => ['Nuu_' + k, 1])),
  });
  checkBlender(fries, {
    metres: [10.393, 10.18, 10.808],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Brick', 'Counter', 'Doors', 'FineStone', 'Glass', 'Iron', 'Led', 'Lime', 'Roof', 'ShopGlass', 'Sign', 'Upper',
    ].map(k => ['Frietverslinder_' + k, 1])),
  });
  fries.position.set(7.635, -0.159815, -1.425);
  fries.updateMatrixWorld(true);
  // The game label is on a menu inside the left sidelight.
  const menu = new Box3().setFromObject(cafe.getObjectByName('Nuu_Sign')!, true);
  expect(menu.max.y).toBeCloseTo(1.609, 3);
  expect(menu.max.z).toBeCloseTo(-1.775, 3);
  expect(menu.max.x).toBeLessThan(0.14);
  const sign = new Box3().setFromObject(fries.getObjectByName('Frietverslinder_Sign')!, true);
  expect(sign.min.x).toBeCloseTo(5.849, 3);
  expect(sign.max.x).toBeCloseTo(9.291, 3);
  expect(sign.max.y).toBeCloseTo(3.368, 3);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  for (const model of [cafe, fries]) model.traverse((m) => { if (m instanceof Mesh) m.material = both; });
  for (const [u, y, depth, part] of [
    [-7.335, 1.767, -0.833, 'Nuu_Brick'], [-6.423, 1.375, -1.201, 'Nuu_ShopGlass'],
    [-5.673, 1.147, -1.422, 'Nuu_ShopGlass'], [-5.821, 3.825, -0.614, 'Nuu_Upper'],
    [-5.478, 4.257, -0.817, 'Nuu_Glass'], [-5.132, 7.263, -0.996, 'Nuu_Glass'],
    [0.485, 1.411, -1.971, 'Nuu_ShopGlass'], [0.771, 1.338, -2.053, 'Nuu_ShopGlass'],
    [2.43, 1.318, -2.382, 'Nuu_Doors'], [3.471, 1.243, -2.83, 'Nuu_ShopGlass'],
    [2.151, 2.875, -0.851, 'Nuu_FineStone'], [1.913, 3.776, -0.851, 'Nuu_Iron'],
    [2.101, 4.898, -2.814, 'Nuu_Glass'], [1.985, 7.249, -2.786, 'Nuu_Glass'],
    [5.87, 1.237, -0.829, 'Frietverslinder_Doors'], [6.522, 1.419, -1.292, 'Frietverslinder_ShopGlass'],
    [7.358, 2.798, -1.191, 'Frietverslinder_Sign'], [8.415, 1.479, -1.682, 'Frietverslinder_ShopGlass'],
    [8.882, 2.823, -1.505, 'Frietverslinder_Sign'], [7.943, 4.456, -1.606, 'Frietverslinder_Glass'],
    [10.913, 1.43, -2.261, 'Frietverslinder_Glass'], [12.984, 1.74, -2.638, 'Frietverslinder_Doors'],
    [13.016, 0.138, -2.255, 'Frietverslinder_Doors'], [11.3, 4.311, -2.342, 'Frietverslinder_Glass'],
  ] as const) {
    const ray = new Raycaster(new Vector3(u, y, 2.114), new Vector3(0, 0, -1));
    const [hit] = ray.intersectObjects([cafe, fries]);
    expect(hit.object.name).toBe(part);
    expect(hit.point.z).toBeCloseTo(depth, 3);
  }
  // Read the full card through the sidelight on the approach.
  const eye = new Vector3(0.682, 1.65, -0.587);
  const a = Math.atan2(1.28, 4.45);
  for (const x of [0.159, 0.312, 0.465]) {
    const target = new Vector3(-0.36 + x * Math.cos(a) - 0.119 * Math.sin(a), 1.468,
      -1.63 - x * Math.sin(a) - 0.119 * Math.cos(a));
    const hits = new Raycaster(eye, target.sub(eye).normalize()).intersectObject(cafe);
    expect(hits.slice(0, 2).map(h => h.object.name)).toEqual(['Nuu_ShopGlass', 'Nuu_Sign']);
  }
  both.dispose();
});

it('clips the old tile under each loaded replacement while retaining 2 and 6', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValueOnce(await model(nuu.file))
    .mockResolvedValueOnce(await model(frietverslinder.file));
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const visits = [nuu, frietverslinder].map(({ file }) => fittedDisplay(file, openings));
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visits[0].shop.position.y = 38.017022;
    visits[1].shop.position.y = 37.857207;
    const reveal = () => { for (const update of openings) update(); };
    uRoomCount.value = uRooms.value.length;
    reveal();
    expect(uRoomCount.value).toBe(uRooms.value.length);
    uRoomCount.value = old;
    reveal();
    expect(uRoomCount.value).toBe(old + 2);
    const inside = (u: number, d: number, y: number) => [old, old + 1].some(i => {
      const f = uRooms.value[i], dims = uRoomSize.value[i];
      const p = front(u, d);
      const dx = p.x - f.x, dz = p.z - f.y, depth = dx * f.z + dz * f.w;
      return y > dims.y && y < dims.z && depth > -dims.w && depth < 0.44 && Math.abs(dx * f.w - dz * f.z) < dims.x;
    });
    for (const [u, d] of [
      [-7.29, 0.03], [-10.6, -11.71], [1.19, -11.98], [4.46, 0], [2.15, -9.06],
      [9.52, -1.27], [7.21, -10.39], [13.47, -2.32], [11.15, -11.39],
    ]) {
      expect(inside(u, d, 37.793)).toBe(true);
      expect(inside(u, d, 46.438)).toBe(true);
    }
    for (const [u, d] of [[-9.21, -0.7], [-14.07, -7.11], [15.83, -2.92], [18.25, -3.51], [2, 6]])
      expect(inside(u, d, 41.411)).toBe(false);
  } finally {
    for (const visit of visits) visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('keeps the footway, both public thresholds and private entrances clear from either approach', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (const edge of [nuu.edge, frietverslinder.edge]) {
      for (let i = 1; i < edge.length; i++) {
        const [u, d] = edge[i - 1], [x, z] = edge[i];
        for (let j = 0; j <= 100; j++)
          expect(grid.positionOpen(front(u + (x - u) * j / 100, d + (z - d) * j / 100))).toBe(false);
      }
    }
    for (const u of nuu.terrace) expect(grid.positionOpen(front(u, 0.328))).toBe(false);
    expect(grid.positionOpen(front(13.01, -2.35))).toBe(false);
    expect(grid.positionOpen(front(-5.65, 10.94))).toBe(false);
  }
  const check = (a: ReturnType<typeof front>, b: ReturnType<typeof front>) => {
    expect(clearPath(nav, a, b, 0.021)).toBe(true);
    expect(clearPath(nav, b, a, 0.021)).toBe(true);
  };
  for (let i = 0; i <= 48; i++) {
    const o = 0.025 * i;
    check(front(-8.118, 1.234 + o), front(14.773, 1.234 + o));
    check(front(0.31 + o * 0.64, 2.427), front(0.31 + o * 0.64, -1.331));
    check(front(2.864 + o * 0.64, 3.271), front(2.864 + o * 0.64, -1.782));
    check(front(8.042 + o * 0.64, 3.12), front(8.042 + o * 0.64, -0.763));
    check(front(12.666 + o * 0.64, 2.121), front(12.666 + o * 0.64, -1.537));
  }
  const route = [
    front(-13.252, 3.292), front(-10.221, 2.854), front(-7.119, 2.858), front(-5.329, 2.981),
    front(-2.611, 3.119), front(0.772, 3.161), front(0.682, -0.587), front(0.772, 3.161),
    front(2.332, 2.311), front(4.668, 2.117), front(6.322, 1.947), front(7.547, 2.293),
    front(8.588, 1.987), front(8.315, -0.542), front(8.588, 1.987), front(10.73, 1.401),
    front(13.097, 0.482), front(15.877, 0.764), front(12.311, 3.123), front(9.492, 4.798),
    front(6.267, 4.615), front(2.122, 4.245), front(-1.677, 4.021), front(-5.421, 4.992),
  ];
  for (let i = 1; i < route.length; i++) check(route[i - 1], route[i]);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/4_1.bin.gz')))('grounds the café, chip shop and continuous paved approach', async () => {
  const { scene } = await model(nuu.file);
  scene.updateMatrixWorld(true);
  const ground = terrainMesh();
  const p = front(0, 1), f = front(7.635, -0.425);
  const base = ground(p.x, p.z)!;
  expect(base).toBeCloseTo(38.017022, 5);
  expect(ground(f.x, f.z)! - base).toBeCloseTo(-0.159815, 5);
  const court = scene.getObjectByName('Nuu_Forecourt')!;
  for (const [u, d] of [
    [-8.151, 0.321], [-4.831, 1.284], [-2.867, 2.106], [-0.037, 1.506], [0.333, -0.811],
    [1.232, -1.242], [3.115, -1.421], [4.564, 1.718], [5.134, 3.631], [6.326, 2.121],
    [6.861, 0.162], [7.332, 3.596], [9.853, 4.641], [11.523, 1.341], [12.723, 2.483], [13.551, -1.461],
  ]) {
    const q = front(u, d);
    const [hit] = new Raycaster(new Vector3(u, 1.283, d), new Vector3(0, -1, 0)).intersectObject(court);
    expect(hit, `Ground under ${u}, ${d}`).toBeDefined();
    const rise = hit.point.y + base - ground(q.x, q.z)!;
    expect(rise).toBeGreaterThan(0.029);
    expect(rise).toBeLessThan(0.059);
  }
});
