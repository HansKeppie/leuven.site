import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { marketWalls } from '../../../shared/groteMarkt.ts';
import { toX, toZ } from '../../../shared/geo.ts';
import { fittedFrontFixtures, frontPoint, hermansLocal, joker, pureHair } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const front = (u: number, d: number) => frontPoint(joker, u, d);
const model = (file: string) => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('fits both Boekhandelstraat addresses and reserves the adjoining screen as far as the bend', async () => {
  // GRB OIDNs 6050854, 6926927 and 7483496. Include both address
  // points and the two changes in direction of gutter WGO 2716670.
  for (const [u, d, lon, lat] of [
    [-4.18, 0.03, 4.70172161, 50.87873657], [4.07, -0.02, 4.70166747, 50.87867083],
    [7.88, 0, 4.70164196, 50.87864064], [18.1, -0.07, 4.70157494, 50.87855907],
    [0.2, -9.52, 4.70181254, 50.87866166], [5.88, -4.72, 4.7017146, 50.87863668],
    [-1.73, 0.72, 4.70169674, 50.87872004], [-0.85, 0.63, 4.70169191, 50.87871265],
  ]) {
    const p = front(u, d);
    expect(Math.hypot(p.x - toX(lon), p.z - toZ(lat))).toBeLessThan(0.015);
  }
  const corner = frontPoint(marketWalls.Hoekhuis, 4.975, 0);
  const tie = front(joker.left, 0);
  expect(Math.hypot(corner.x - tie.x, corner.z - tie.z)).toBeLessThan(0.005);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Boekhandelstraat')).toEqual([
      ['Joker', 'Boekhandelstraat', 'travel_agency', joker.x, joker.z, joker.yaw, joker.right - joker.left],
      ['Pure Hair', 'Boekhandelstraat', 'hairdresser', pureHair.x, pureHair.z, pureHair.yaw, pureHair.right - pureHair.left],
    ]);
    for (const { edge } of [joker, pureHair]) {
      for (let i = 1; i < edge.length; i++) {
        const [u, d] = edge[i - 1], [x, z] = edge[i];
        for (let j = 0; j <= 100; j++) {
          const p = front(u + (x - u) * j / 100, d + (z - d) * j / 100);
          expect(hasDisplay(p.x, p.z)).toBe(true);
        }
      }
    }
    for (const p of [front(-6.3, 0), front(5, 5), front(21.3, -1.02)])
      expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('matches three travel agency windows, a deep entrance and three unequal arches beside the setback', async () => {
  const { scene: shop } = await model(joker.file);
  const { scene: house } = await model(pureHair.file);
  checkBlender(shop, {
    metres: [31.584, 17.347, 15.331],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Brick', 'BrickSide', 'Doors', 'FineStone', 'Footway', 'Frames', 'Glass',
      'Inside', 'Iron', 'Led', 'Roof', 'ShopGlass', 'Sign', 'Upper',
    ].map(k => ['Joker_' + k, 1])),
  });
  checkBlender(house, {
    metres: [14.191, 17.001, 13.281],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Arch', 'Brick', 'BrickSide', 'Doors', 'FineStone', 'Frames', 'Glass', 'Holes', 'Inside',
      'Iron', 'Led', 'Lime', 'Roof', 'Screen', 'ShopGlass', 'Stone', 'Upper',
    ].map(k => ['PureHair_' + k, 1])),
  });
  const { u, v } = hermansLocal(joker)(pureHair.x, pureHair.z);
  house.position.set(u, 0.227626, v);
  house.rotation.y = pureHair.yaw - joker.yaw;
  house.updateMatrixWorld(true);
  const blade = new Box3().setFromObject(shop.getObjectByName('Joker_Sign')!, true);
  expect(blade.min.y).toBeCloseTo(3.967, 3);
  expect(blade.max.z).toBeCloseTo(1.0365, 3);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  for (const model of [shop, house]) model.traverse((m) => { if (m instanceof Mesh) m.material = both; });
  for (const [u, y, depth, part] of [
    [-3.127, 1.919, -0.162, 'Joker_ShopGlass'], [-2.871, 1.516, -0.037, 'Joker_Frames'],
    [-1.935, 4.981, 1.0365, 'Joker_Sign'], [-0.483, 1.57, -0.162, 'Joker_ShopGlass'],
    [0.957, 1.671, -0.037, 'Joker_Frames'], [1.327, 2.664, -0.162, 'Joker_ShopGlass'],
    [-0.51, 0.479, 0.036, 'Joker_FineStone'], [2.671, 1.518, -1.215, 'Joker_ShopGlass'],
    [2.143, 1.773, 0.06, 'Joker_FineStone'], [3.823, 1.381, 0.2165, 'Joker_Doors'],
    [4.127, 2.165, 0.064, 'PureHair_FineStone'], [5.616, 4.7, -0.0655, 'PureHair_Upper'],
    [4.938, 2.216, -0.12, 'PureHair_ShopGlass'], [5.975, 3.722, 0.094, 'PureHair_Arch'],
    [5.925, 2.527, -0.12, 'PureHair_ShopGlass'], [5.981, 1.566, 0.162, 'PureHair_Doors'],
    [5.913, 0.321, 0.238, 'PureHair_FineStone'], [5.99, 6.17, 0.0895, 'PureHair_Stone'],
    [6.966, 1.796, -0.12, 'PureHair_ShopGlass'], [6.822, 4.684, -0.15, 'PureHair_Glass'],
    [7.643, 1.425, 0.064, 'PureHair_FineStone'], [10.822, 1.724, -0.87452, 'PureHair_Inside'],
    [14.311, 2.336, -0.985, 'PureHair_Inside'], [16.121, 2.734, -0.872, 'PureHair_Glass'],
    [17.885, 2.171, -0.157, 'PureHair_Glass'],
  ] as const) {
    const ray = new Raycaster(new Vector3(u, y, 5.114), new Vector3(0, 0, -1));
    const [hit] = ray.intersectObjects([shop, house]);
    expect(hit.object.name).toBe(part);
    expect(hit.point.z).toBeCloseTo(depth, 3);
  }
  both.dispose();
});

it('clips the old tile under each loaded replacement without cutting the opposite wall or the corner', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValueOnce(await model(joker.file))
    .mockResolvedValueOnce(await model(pureHair.file));
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const visits = [joker, pureHair].map(({ file }) => fittedDisplay(file, openings));
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visits[0].shop.position.y = 28.926231;
    visits[1].shop.position.y = 29.153856;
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
      [-4.18, 0.03], [-0.76, 0.05], [2.87, -1.21], [4.15, -0.02],
      [5.975, -0.2], [7.88, 0], [15.573, -1.09], [18.1, -0.07],
    ]) {
      expect(inside(u, d, 29.138)).toBe(true);
      expect(inside(u, d, 43.563)).toBe(true);
    }
    for (const [u, d] of [[-4.25, 0.01], [1.01, 4.78], [7.51, 3.91], [18.23, -0.1], [6.06, -9.34]])
      expect(inside(u, d, 29.638)).toBe(false);
  } finally {
    for (const visit of visits) visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('clears the lane and both thresholds while stopping at the recessed glass and the screen', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (const [u, d, x, z] of [
      [-4.18, 0.03, 2.19, 0], [2.19, 0, 2.19, -1.164], [2.19, -1.164, 3.55, -1.164],
      [3.55, -1.164, 3.55, 0], [3.55, 0, 7.88, 0], [7.88, 0, 7.88, -0.739],
      [7.88, -0.739, 15.573, -1.094], [15.573, -1.094, 18.1, -0.07],
    ]) {
      for (let j = 0; j <= 100; j++)
        expect(grid.positionOpen(front(u + (x - u) * j / 100, d + (z - d) * j / 100))).toBe(false);
    }
    for (const [u, d] of [[2.87, -0.66], [5.962, 0.765], [11.4, -0.29]])
      expect(grid.positionOpen(front(u, d))).toBe(true);
    for (const [u, d] of [[5.95, 0.206], [7.979, 0.107], [3.824, 0.185]])
      expect(grid.positionOpen(front(u, d))).toBe(false);
  }
  const check = (a: ReturnType<typeof front>, b: ReturnType<typeof front>) => {
    expect(clearPath(nav, a, b, 0.019)).toBe(true);
    expect(clearPath(nav, b, a, 0.019)).toBe(true);
  };
  for (let i = 0; i <= 30; i++) {
    const t = i / 30;
    check(front(-4.116, 0.89 + t * 2.38), front(18.065, 0.89 + t * 2.38));
    check(front(2.637 + t * 0.48, 1.81), front(2.637 + t * 0.48, -0.661));
    check(front(5.472 + t, 2.62), front(5.472 + t, 0.762));
    check(front(10.937 + t * 1.96, 2.62), front(10.937 + t * 1.96, -0.311));
  }
  const route = [
    front(-11.103, 3.287), front(-7.529, 2.891), front(-5.372, 2.251), front(-2.662, 1.752),
    front(-0.783, 1.888), front(1.359, 1.82), front(2.943, 1.831), front(3.684, 2.562),
    front(4.879, 1.65), front(5.944, 1.954), front(7.451, 2.208), front(9.741, 2.632),
    front(12.789, 3.056), front(17.363, 3.437), front(12.126, 3.561), front(8.168, 3.172),
    front(6.042, 3.214), front(4.216, 3.196), front(2.317, 3.153), front(-0.216, 3.237),
    front(-3.238, 3.617), front(-6.731, 3.779),
  ];
  for (let i = 1; i < route.length; i++) check(route[i - 1], route[i]);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/0_-1.bin.gz')))('grounds the cobbles along the slope and the two independent model anchors', async () => {
  const { scene } = await model(joker.file);
  scene.updateMatrixWorld(true);
  const ground = terrainMesh();
  const p = front(0, 1), f = frontPoint(pureHair, 0, 1);
  const base = ground(p.x, p.z)!;
  expect(base).toBeCloseTo(28.926231, 5);
  expect(ground(f.x, f.z)! - base).toBeCloseTo(0.227626, 5);
  const down = new Vector3(0, -1, 0);
  const court = scene.getObjectByName('Joker_Footway')!;
  for (const [u, d] of [
    [-4.127, 1.032], [-2.615, 0.782], [-1.417, 0.675], [1.233, 0.683],
    [3.541, 0.488], [5.137, 0.263], [6.981, 0.837], [9.617, 0.891],
    [12.714, 1.001], [16.419, 1.062], [2.613, 3.644],
  ]) {
    const q = front(u, d);
    const [hit] = new Raycaster(new Vector3(u, 1.878, d), down).intersectObject(court);
    expect(hit, `Ground under ${u}, ${d}`).toBeDefined();
    const rise = hit.point.y + base - ground(q.x, q.z)!;
    expect(rise).toBeGreaterThan(0.018);
    expect(rise).toBeLessThan(0.042);
  }
});
