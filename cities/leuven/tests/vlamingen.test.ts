import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { toX, toZ } from '../../../shared/geo.ts';
import { fittedFrontFixtures, frontPoint, printingShop } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const front = (u: number, d: number) => frontPoint(printingShop, u, d);
const model = (file: string) => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('locates number 2, both returns and the missing wing at Tiensestraat 96', async () => {
  // GRB OIDNs 2872928, 2872927. The last three points come from
  // WGO 4263282 / 4263279 / 4261475 along the outside of the bend.
  for (const [u, d, lon, lat] of [
    [-10.26, -8.35, 4.70629227, 50.8761808], [-7.9, -4.41, 4.70635739, 50.87617821],
    [-3.24, 0, 4.70644645, 50.87619042], [3.28, 0, 4.70649881, 50.87623875],
    [16.42, 0, 4.7066044, 50.87633622], [17.29, -4.88, 4.70655421, 50.87636745],
    [17.99, -10.75, 4.70649102, 50.87640248], [-3.14, -5.54, 4.70638237, 50.87621934],
    [7.81, -6.66, 4.70645717, 50.87630623], [-9.4, -4.57, 4.70634342, 50.87616795],
    [1.86, 9.38, 4.70659748, 50.87618057], [18.42, 6.17, 4.70669275, 50.87631967],
  ]) {
    const p = front(u, d);
    expect(Math.hypot(p.x - toX(lon), p.z - toZ(lat))).toBeLessThan(0.015);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    const copies = shops.filter(([name]) => name === 'Printing Shop');
    expect(copies).toHaveLength(3);
    const { x, z, yaw, right, left, edge } = printingShop;
    expect(copies.find(([, street]) => street === 'Vlamingenstraat')).toEqual(
      ['Printing Shop', 'Vlamingenstraat', 'copyshop', x, z, yaw, right - left],
    );
    expect(right - left).toBeCloseTo(6.52, 4);
    for (let i = 1; i < edge.length; i++) {
      const [u, d] = edge[i - 1], [a, b] = edge[i];
      for (let j = 0; j <= 100; j++) {
        const p = front(u + (a - u) * j / 100, d + (b - d) * j / 100);
        expect(hasDisplay(p.x, p.z)).toBe(true);
      }
    }
    for (const p of [front(-12.6, -12.1), front(1.7, 5.26), front(14.98, 6.31)])
      expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('fits the glazed door, two displays, projecting sign and change of roof', async () => {
  const { scene } = await model(printingShop.file);
  checkBlender(scene, {
    metres: [32.198, 9.644, 25.415],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Blade', 'Doors', 'Footway', 'Frames', 'Glass', 'Inside', 'Lime', 'Roof', 'Screen',
      'ShopGlass', 'Shutters', 'Sign', 'Stone', 'Terrace', 'Topiary', 'Tree',
    ].map(k => ['PrintingShop_' + k, 1])),
  });
  const blade = new Box3().setFromObject(scene.getObjectByName('PrintingShop_Blade')!, true);
  expect(blade.min.y).toBeCloseTo(4.0055, 3);
  expect(blade.max.y).toBeCloseTo(6.2835, 3);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse(o => { if (o instanceof Mesh) o.material = both; });
  for (const [u, y, part, depth] of [
    [-2.561, 0.47, 'Lime', 0], [-1.987, 0.91, 'Sign', -0.035],
    [-1.877, 1.63, 'ShopGlass', -0.055], [2.127, 1.543, 'ShopGlass', -0.055],
    [-0.283, 1.146, 'Doors', 0.096], [0.153, 1.811, 'Sign', -0.0925],
    [0.497, 1.417, 'ShopGlass', -0.109], [-0.451, 0.519, 'Doors', -0.1065],
    [-0.648, 0.139, 'Stone', 0.393], [-1.207, 3.535, 'Sign', 0.225],
    [-0.25, 3.25, 'Sign', 0.204], [-2.721, 4.562, 'Glass', -0.156],
    [-0.542, 4.622, 'Glass', -0.156], [3.204, 1.77, 'Lime', 0],
    [5.182, 1.793, 'Screen', 3.598], [6.006, 2.093, 'Terrace', 3.62],
    [4.677, 4.557, 'Glass', -0.125], [8.614, 4.681, 'Glass', -0.125],
    [11.177, 4.249, 'Glass', -0.125], [15.117, 4.676, 'Glass', -0.125],
  ] as const) {
    const ray = new Raycaster(new Vector3(u, y, y > 4 ? 1.99 : 4.541), new Vector3(0, 0, -1));
    const [hit] = ray.intersectObject(scene);
    expect(hit.object.name).toBe('PrintingShop_' + part);
    expect(hit.point.z).toBeCloseTo(depth, 3);
  }
  // Check that the slate and red tiled runs meet along the party line.
  const roof = scene.getObjectByName('PrintingShop_Roof')!;
  for (const x of [3.19, 3.26, 3.34, 3.47, 3.55, 3.64]) {
    const [hit] = new Raycaster(new Vector3(x, 12, -1.533), new Vector3(0, -1, 0)).intersectObject(roof);
    expect(hit.point.y).toBeGreaterThan(7.7);
    expect(hit.point.y).toBeLessThan(7.83);
  }
  // Shoot square to the angled wall. Only two of the three
  // lower panes carry a dropped roller shutter.
  const a = Math.atan2(4.41, 4.66);
  for (const [x, finish] of [[1.502, 'Shutters'], [3.59, 'Shutters'], [5.458, 'Glass']] as const) {
    const origin = new Vector3(-7.9 + x * Math.cos(a) - Math.sin(a), 2.337, -4.41 + x * Math.sin(a) + Math.cos(a));
    const [hit] = new Raycaster(origin, new Vector3(Math.sin(a), 0, -Math.cos(a))).intersectObject(scene);
    expect(hit.object.name).toBe('PrintingShop_' + finish);
  }
  both.dispose();
});

it('masks the old return and detached terrace block together without cutting the neighbours', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValueOnce(await model(printingShop.file));
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const visit = fittedDisplay(printingShop.file, openings);
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visit.shop.position.y = 38.6798;
    const reveal = () => { for (const update of openings) update(); };
    uRoomCount.value = uRooms.value.length - 1;
    reveal();
    expect(uRoomCount.value).toBe(uRooms.value.length - 1);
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
      [-10.28, -8.37], [-7.92, -4.38], [-6.34, -2.96], [-3.25, 0], [3.27, 0],
      [4.31, 1.86], [4.62, 4.53], [14.66, 0.6], [15.03, 3.23],
    ]) {
      expect(inside(u, d, 38.816)).toBe(true);
      expect(inside(u, d, 46.32)).toBe(true);
    }
    for (const [u, d] of [[-10.54, -8.78], [-13.97, -1.63], [-9.09, 5.51], [0.18, -13.79], [15.44, -10.99]])
      expect(inside(u, d, 39.638)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('keeps the bend and windbreak passable and stops at the walls, terrace, tree and step', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  const { edge } = printingShop;
  for (const grid of [nav, bare]) {
    for (let i = 1; i < edge.length; i++) {
      const [u, d] = edge[i - 1], [x, z] = edge[i];
      for (let j = 0; j <= 100; j++)
        expect(grid.positionOpen(front(u + (x - u) * j / 100, d + (z - d) * j / 100))).toBe(false);
    }
    for (const [u, d] of [[0, 0.793], [-1.988, 0.78], [1.93, 0.849], [5.85, 2.078], [10.394, 2.839]])
      expect(grid.positionOpen(front(u, d))).toBe(true);
    for (const [u, d] of [[0, 0.3], [0.74, 5.29], [3.42, 1.733], [5.311, 3.59], [8.04, 3.68], [8.79, 0.43], [16.23, 3.11]])
      expect(grid.positionOpen(front(u, d))).toBe(false);
  }
  const check = (a: ReturnType<typeof front>, b: ReturnType<typeof front>) => {
    expect(clearPath(nav, a, b, 0.019)).toBe(true);
    expect(clearPath(nav, b, a, 0.019)).toBe(true);
  };
  for (let i = 0; i <= 30; i++) {
    const t = i / 30;
    const offset = 0.845 + t * 1.045;
    check(front(-10.31 - offset, -8.002), front(-8.023 - offset, -4.302));
    check(front(-8.023 - offset, -4.302), front(-3.338 - offset, 0.259));
    check(front(17.777 + offset, -4.171), front(17.031 + offset, 1.566));
    check(front(-3.01, 1.06 + t * 2.99), front(2.934, 1.06 + t * 2.99));
    check(front(-2.532, 5.95 + t * 0.756), front(16.062, 5.95 + t * 0.756));
    check(front(-0.49 + t * 0.98, 4.066), front(-0.49 + t * 0.98, 0.755));
  }
  const route = [
    front(-16.84, -10.35), front(-13.31, -5.534), front(-10.716, -2.932), front(-8.493, 0.184),
    front(-6.596, 2.772), front(-3.015, 5.534), front(-2.145, 3.437), front(-0.185, 3.666),
    front(-0.148, 1.364), front(1.776, 3.134), front(1.503, 5.918), front(4.317, 6.131),
    front(8.552, 6.036), front(14.947, 6.201), front(11.562, 8.836), front(5.593, 9.469),
    front(-0.576, 8.582), front(-4.629, 5.492), front(-6.31, 1.903), front(-9.831, -2.75),
    front(-13.239, -7.971),
  ];
  for (let i = 1; i < route.length; i++) check(route[i - 1], route[i]);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/0_-1.bin.gz')))('grounds the drain, gutter and tree grate on the curved slope', async () => {
  const { scene } = await model(printingShop.file);
  scene.updateMatrixWorld(true);
  const ground = terrainMesh();
  const p = front(0, 1);
  const base = ground(p.x, p.z)!;
  expect(base).toBeCloseTo(38.6798, 5);
  const down = new Vector3(0, -1, 0);
  const court = scene.getObjectByName('PrintingShop_Footway')!;
  const both = new MeshBasicMaterial({ side: DoubleSide });
  (court as Mesh).material = both;
  for (const [u, d] of [
    [-12.49, -9.1], [-9.4, -4.57], [-2.509, 0.434], [-1.38, 7.18],
    [-0.68, 7.91], [0.05, 8.59], [0.89, 9.12], [1.86, 9.38],
    [5.94, 9.97], [10.78, 10.67], [18.86, 2.67], [0.937, 5.37],
  ]) {
    const q = front(u, d);
    const [hit] = new Raycaster(new Vector3(u, 1.878, d), down).intersectObject(court);
    expect(hit, `Ground under ${u}, ${d}`).toBeDefined();
    const rise = hit.point.y + base - ground(q.x, q.z)!;
    expect(rise).toBeGreaterThan(0.01);
    expect(rise).toBeLessThan(0.052);
  }
  both.dispose();
});
