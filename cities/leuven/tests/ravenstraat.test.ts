import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { toX, toZ } from '../../../shared/geo.ts';
import { deRaaf, fittedFrontFixtures, frontPoint, tokio } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const front = (u: number, d: number) => frontPoint(tokio, u, d);
const model = (file: string) => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('keeps the Ravenstraat pins and reserves both porches, the drive and the intervening houses', async () => {
  // GRB OIDNs 5535314, 2873660, 2870654 and 2870653. The last
  // five coordinates are for 17/19, 21, 23, 25 and the footway joint.
  for (const [u, d, lon, lat] of [
    [-2.84, 0, 4.70837414, 50.87814332], [2.88, -0.01, 4.70843459, 50.87817774],
    [8.23, 0.02, 4.70849138, 50.87820975], [8.28, -7.18, 4.70842353, 50.87825818],
    [10.95, -7.21, 4.70845143, 50.87827439], [16.2, 0, 4.70857546, 50.87825777],
    [22.66, -0.25, 4.70864129, 50.87829823], [0.26, -5.72, 4.70835265, 50.87820015],
    [5.63, -6.85, 4.70839869, 50.87824002], [13.19, -7.12, 4.70847605, 50.87828726],
    [19.27, -6.72, 4.70854407, 50.87832113], [7.46, 1.42, 4.70849654, 50.87819566],
  ]) {
    const p = front(u, d);
    expect(Math.hypot(p.x - toX(lon), p.z - toZ(lat))).toBeLessThan(0.015);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Ravenstraat')).toEqual([
      ['Copy De Raaf', 'Ravenstraat', 'copyshop', deRaaf.x, deRaaf.z, deRaaf.yaw, deRaaf.right - deRaaf.left],
      ['Tokio Sushi Bar', 'Ravenstraat', 'restaurant', tokio.x, tokio.z, tokio.yaw, tokio.right - tokio.left],
    ]);
    for (const site of [tokio, deRaaf]) {
      const { edge } = site;
      for (let i = 1; i < edge.length; i++) {
        const [u, d] = edge[i - 1], [x, z] = edge[i];
        for (let j = 0; j <= 100; j++) {
          const p = frontPoint(site, u + (x - u) * j / 100, d + (z - d) * j / 100);
          expect(hasDisplay(p.x, p.z)).toBe(true);
        }
      }
    }
    for (const p of [front(0, 0), front(9.6, 0), front(19.45, -0.132)]) expect(hasDisplay(p.x, p.z)).toBe(true);
    for (const p of [front(-4.83, 0), front(4.434, 7.116), front(24.557, -0.141)])
      expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('matches the angled menus, centre post, overhead lintel, copy shop glass and projecting raven', async () => {
  const { scene: takeaway } = await model(tokio.file);
  const { scene: printer } = await model(deRaaf.file);
  checkBlender(takeaway, {
    metres: [25.513, 13.752, 16.325],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Diagonal', 'Doors', 'Footway', 'Glass', 'Iron', 'Menu', 'Passage', 'Piers', 'Roof', 'ShopGlass', 'Sign', 'Upper',
    ].map(k => ['Tokio_' + k, 1])),
  });
  checkBlender(printer, {
    metres: [6.506, 15.115, 11.263],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Diagonal', 'Doors', 'Glass', 'Iron', 'Printers', 'Roof', 'ShopGlass', 'Sign', 'Upper',
    ].map(k => ['DeRaaf_' + k, 1])),
  });
  printer.position.set(19.41699, -0.299588, -0.122406);
  printer.rotation.y = deRaaf.yaw - tokio.yaw;
  printer.updateMatrixWorld(true);
  const sign = new Box3().setFromObject(printer.getObjectByName('DeRaaf_Sign')!, true);
  expect(sign.min.x).toBeCloseTo(19.368, 3);
  expect(sign.max.x).toBeCloseTo(19.519, 3);
  expect(sign.min.y).toBeCloseTo(2.92, 3);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  for (const model of [takeaway, printer]) model.traverse((m) => { if (m instanceof Mesh) m.material = both; });
  for (const [u, y, depth, part] of [
    [-2.552, 1.34, 0.024, 'Tokio_Piers'], [-2.331, 1.867, 0.007, 'Tokio_Doors'],
    [-1.754, 1.387, -1.028, 'Tokio_Menu'], [-1.149, 1.522, -1.683, 'Tokio_Doors'],
    [-0.452, 1.911, -0.052, 'Tokio_Iron'], [0.417, 1.277, -2.441, 'Tokio_ShopGlass'],
    [1.822, 1.224, -1.227, 'Tokio_Menu'], [2.671, 1.518, 0.024, 'Tokio_Piers'],
    [0.154, 2.788, 0.175, 'Tokio_Sign'], [0.769, 4.7, -0.142, 'Tokio_Glass'],
    [1.97, 6.189, 0.014, 'Tokio_Upper'], [-1.583, 7.01, -0.142, 'Tokio_Glass'],
    [3.937, 0.831, -0.149, 'Tokio_Doors'], [6.62, 1.344, -0.142, 'Tokio_Glass'],
    [6.71, 4.182, -0.142, 'Tokio_Glass'], [9.451, 0.418, -7.415, 'Tokio_Passage'],
    [9.451, 1.069, -7.781, 'Tokio_Passage'], [9.611, 2.643, 0.038, 'Tokio_Passage'],
    [9.774, 4.211, -0.142, 'Tokio_Glass'], [11.995, 0.731, -0.149, 'Tokio_Doors'],
    [14.684, 1.021, -0.071, 'Tokio_Doors'], [16.343, 1.438, 0.052, 'DeRaaf_Doors'],
    [17.683, 0.437, -0.188, 'DeRaaf_Doors'], [17.433, 1.237, -0.264, 'DeRaaf_ShopGlass'],
    [19.293, 1.035, -0.331, 'DeRaaf_ShopGlass'], [19.413, 3.257, 0.606, 'DeRaaf_Sign'],
    [21.228, 1.279, -0.409, 'DeRaaf_ShopGlass'], [21.173, 5.436, -0.332, 'DeRaaf_Glass'],
    [17.52, 8.122, -0.192, 'DeRaaf_Glass'],
  ] as const) {
    const ray = new Raycaster(new Vector3(u, y, 2.114), new Vector3(0, 0, -1));
    const [hit] = ray.intersectObjects([takeaway, printer]);
    expect(hit.object.name).toBe(part);
    expect(hit.point.z).toBeCloseTo(depth, 3);
  }
  both.dispose();
});

it('clips the old tile under each loaded replacement while retaining 15 and the next building beyond 25', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValueOnce(await model(tokio.file))
    .mockResolvedValueOnce(await model(deRaaf.file));
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const visits = [tokio, deRaaf].map(({ file }) => fittedDisplay(file, openings));
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visits[0].shop.position.y = 36.956207;
    visits[1].shop.position.y = 36.656619;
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
      [-2.84, 0.02], [2.87, 0.02], [8.27, 0], [8.28, -7.21], [10.98, -7.23], [16.23, 0.02],
      [19.32, -0.15], [22.68, -0.24], [16.25, -3.75], [22.26, -6.41],
    ]) {
      expect(inside(u, d, 36.692)).toBe(true);
      expect(inside(u, d, 51.938)).toBe(true);
    }
    for (const [u, d] of [[-2.95, -0.12], [8.65, -8.13], [23.61, -1], [2, 6]])
      expect(inside(u, d, 41.411)).toBe(false);
  } finally {
    for (const visit of visits) visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('allows the approach in both directions, including each threshold and the covered part of the private drive', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (const { edge, ...site } of [tokio, deRaaf]) {
      for (let i = 1; i < edge.length; i++) {
        const [u, d] = edge[i - 1], [x, z] = edge[i];
        for (let j = 0; j <= 100; j++)
          expect(grid.positionOpen(frontPoint(site, u + (x - u) * j / 100, d + (z - d) * j / 100))).toBe(false);
      }
    }
    expect(grid.positionOpen(front(-0.452, -0.124))).toBe(false);
  }
  const check = (a: ReturnType<typeof front>, b: ReturnType<typeof front>) => {
    expect(clearPath(nav, a, b, 0.021)).toBe(true);
    expect(clearPath(nav, b, a, 0.021)).toBe(true);
  };
  for (let i = 0; i <= 30; i++) {
    const o = 0.02 * i;
    check(front(-2.744, 0.55 + o), front(22.573, 0.55 + o));
    check(front(0.128 + o, 1.958), front(0.128 + o, -1.782));
    check(front(9.341 + o * 0.65, 1.217), front(9.341 + o * 0.65, -6.531));
    check(front(19.114 + o, 1.812), front(19.114 + o, 0.339));
  }
  const route = [
    front(-6.161, 2.657), front(-3.331, 1.736), front(-1.315, 1.458), front(0.647, 1.542),
    front(0.621, -1.286), front(0.647, 1.542), front(2.359, 1.591), front(4.278, 1.684),
    front(7.633, 1.911), front(9.692, 1.483), front(9.604, -2.339), front(9.692, 1.483),
    front(12.672, 1.572), front(15.396, 1.598), front(17.763, 1.784), front(19.463, 1.757),
    front(19.501, 0.424), front(19.463, 1.757), front(21.316, 1.396), front(23.683, 1.658),
    front(25.812, 3.722), front(22.588, 4.322), front(19.425, 4.719), front(15.862, 4.715),
    front(11.733, 4.593), front(6.137, 4.299), front(0.122, 4.751), front(-4.688, 4.538),
  ];
  for (let i = 1; i < route.length; i++) check(route[i - 1], route[i]);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/0_-1.bin.gz')))('grounds the porch, drive, pavement and pigeon perch', async () => {
  const { scene } = await model(tokio.file);
  scene.updateMatrixWorld(true);
  const ground = terrainMesh();
  const p = front(0, 1), f = frontPoint(deRaaf, 0, 1);
  const base = ground(p.x, p.z)!;
  expect(base).toBeCloseTo(36.956207, 5);
  expect(ground(f.x, f.z)! - base).toBeCloseTo(-0.299588, 5);
  const roof = scene.getObjectByName('Tokio_Roof')!;
  const down = new Vector3(0, -1, 0);
  for (const u of [11.801, 12.251, 12.701]) {
    const [perch] = new Raycaster(new Vector3(u, 8, 0.012), down).intersectObject(roof);
    expect(perch.point.y + base).toBeCloseTo(44.13, 3);
  }
  const court = ['Tokio_Footway', 'Tokio_Passage'].map(name => scene.getObjectByName(name)!);
  for (const [u, d] of [
    [-2.283, 0.447], [-0.513, -1.252], [0.182, -2.146], [0.523, 1.087], [2.562, 1.31],
    [5.982, 0.675], [7.432, 1.392], [9.711, -1.131], [9.731, -5.859], [12.245, 0.439],
    [14.178, 0.748], [17.246, 0.578], [19.749, 0.213], [22.329, 0.843],
  ]) {
    const q = front(u, d);
    const [hit] = new Raycaster(new Vector3(u, 1.283, d), down).intersectObjects(court);
    expect(hit, `Ground under ${u}, ${d}`).toBeDefined();
    const rise = hit.point.y + base - ground(q.x, q.z)!;
    expect(rise).toBeGreaterThan(0.012);
    expect(rise).toBeLessThan(0.042);
  }
});
