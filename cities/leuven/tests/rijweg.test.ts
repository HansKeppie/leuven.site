import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { toX, toZ } from '../../../shared/geo.ts';
import { barFit, fittedFrontFixtures, frontPoint, fremozia, rijwegBeds } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const front = (u: number, d: number) => frontPoint(fremozia, u, d);
const model = (file: string) => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('keeps both Rijweg pins and reserves the bays across their shared footprint', async () => {
  // GRB OIDN 2458880. The centre is the shared street address, the
  // next six points pick up the kerb, drive returns and overhead line.
  for (const [u, d, lon, lat] of [
    [-7.23, -0.01, 4.67140236, 50.89939972], [17.78, -0.01, 4.67175751, 50.89939155],
    [17.75, -29.98, 4.6717727, 50.89966077], [-7.19, -29.97, 4.67141852, 50.89966891],
    [5.27, -15, 4.67158774, 50.89953027], [20.45, 9.64, 4.6717905, 50.89930395],
    [2.91, 9.64, 4.67154135, 50.89930978], [-2.63, 6.51, 4.67146431, 50.89933972],
    [17.46, 6.44, 4.67174967, 50.89933368], [7.61, 6.47, 4.67160971, 50.89933672],
    [11.75, 6.21, 4.67166863, 50.89933762],
  ]) {
    const p = front(u, d);
    expect(Math.hypot(p.x - toX(lon), p.z - toZ(lat))).toBeLessThan(0.015);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Rijweg')).toEqual([
      ['Bar Fit', 'Rijweg', 'cafe', barFit.x, barFit.z, barFit.yaw, barFit.right - barFit.left],
      ['Fremozia', 'Rijweg', 'flooring', fremozia.x, fremozia.z, fremozia.yaw, fremozia.right - fremozia.left],
    ]);
    for (const { edge } of [fremozia, barFit]) {
      for (let i = 1; i < edge.length; i++) {
        const [u, d] = edge[i - 1], [x, z] = edge[i];
        for (let j = 0; j <= 100; j++) {
          const p = front(u + (x - u) * j / 100, d + (z - d) * j / 100);
          expect(hasDisplay(p.x, p.z)).toBe(true);
        }
      }
    }
    for (const p of [front(-4.417, 0), front(9.6, 0), front(15.113, 0)]) expect(hasDisplay(p.x, p.z)).toBe(true);
    for (const p of [front(-10.14, 0), front(5, 8), front(20, 0)]) expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('matches both recesses, the three paired windows, their decals and the upper ribbon', async () => {
  const { scene: showroom } = await model(fremozia.file);
  const { scene: cafe } = await model(barFit.file);
  checkBlender(showroom, {
    metres: [31.631, 9.396, 39.628],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Doors', 'Fence', 'FineGravel', 'FlatRoof', 'Flowers', 'Footway', 'Frames', 'Glass',
      'Led', 'Metal', 'Parquet', 'Post', 'Shell', 'ShopGlass', 'Sign', 'Stair',
    ].map(k => ['Fremozia_' + k, 1])),
  });
  checkBlender(cafe, {
    // Includes the overhead span to the next pole on each side.
    metres: [70.312, 11.048, 38.76],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Cafe', 'Cycle', 'Doors', 'Fence', 'FlatRoof', 'Flowers', 'Frames', 'Glass', 'Led', 'Metal',
      'Plants', 'Post', 'Privet', 'Shell', 'ShopGlass', 'Sign', 'Stair', 'Topiary', 'Trunk',
    ].map(k => ['BarFit_' + k, 1])),
  });
  cafe.position.set(10.456907, -0.042042, -0.001593);
  cafe.updateMatrixWorld(true);
  const left = new Box3().setFromObject(showroom.getObjectByName('Fremozia_FlatRoof')!, true);
  const right = new Box3().setFromObject(cafe.getObjectByName('BarFit_FlatRoof')!, true);
  expect(left.max.x).toBeCloseTo(right.min.x, 4);
  expect(left.max.y).toBeCloseTo(right.max.y, 4);
  expect(left.max.z).toBeCloseTo(right.max.z, 4);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  for (const model of [showroom, cafe]) model.traverse((m) => { if (m instanceof Mesh) m.material = both; });
  for (const [u, y, depth, part] of [
    [-8.551, 1.173, 0.101, 'Fremozia_Fence'], [-6.871, 1.539, 0.022, 'Fremozia_Sign'],
    [-5.288, 1.876, -2.503, 'Fremozia_Doors'], [-4.145, 3.588, 0.007, 'Fremozia_Metal'],
    [-4.221, 5.189, -1.203, 'Fremozia_Glass'], [-1.683, 1.57, -0.146, 'Fremozia_ShopGlass'],
    [0.969, 1.892, -0.146, 'Fremozia_ShopGlass'], [1.327, 2.664, -0.061, 'Fremozia_Sign'],
    [2.671, 1.518, 0.022, 'Fremozia_Sign'], [4.12, 2.592, -0.146, 'Fremozia_ShopGlass'],
    [6.79, 0.537, -0.066, 'Fremozia_Sign'], [6.666, 4.7, -0.142, 'Fremozia_Glass'],
    [8.741, 1.957, -0.065, 'BarFit_Sign'], [10.822, 1.724, -0.146, 'BarFit_ShopGlass'],
    [11.643, 1.425, -0.083, 'BarFit_Sign'], [10.862, 4.721, -0.142, 'BarFit_Glass'],
    [13.967, 1.621, -2.572, 'BarFit_Glass'], [15.783, 1.325, -2.572, 'BarFit_Glass'],
    [15.434, 4.758, -1.339, 'BarFit_Sign'], [16.555, 0.657, -2.572, 'BarFit_Glass'],
    [16.884, 0.714, -0.776, 'BarFit_Cycle'], [17.545, 2.165, 0.028, 'BarFit_Frames'],
    [19.111, 0.516, 0.074, 'BarFit_Fence'], [13.51, 6.122, -0.023, 'BarFit_Metal'],
    [2.117, 6.616, 0.043, 'Fremozia_FlatRoof'],
  ] as const) {
    const ray = new Raycaster(new Vector3(u, y, 2.114), new Vector3(0, 0, -1));
    const [hit] = ray.intersectObjects([showroom, cafe]);
    expect(hit.object.name).toBe(part);
    expect(hit.point.z).toBeCloseTo(depth, 3);
  }
  both.dispose();
});

it('clips the old tile under each loaded replacement while retaining the forecourt and upper ribbon', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValueOnce(await model(fremozia.file))
    .mockResolvedValueOnce(await model(barFit.file));
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const visits = [fremozia, barFit].map(({ file }) => fittedDisplay(file, openings));
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visits[0].shop.position.y = 43.055805;
    visits[1].shop.position.y = 43.013763;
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
      [-7.25, 0.01], [-7.22, -29.95], [17.77, -0.03], [17.74, -29.98], [7.77, -10],
    ]) {
      expect(inside(u, d, 42.37)).toBe(true);
      expect(inside(u, d, 46.75)).toBe(true);
      expect(inside(u, d, 47.41)).toBe(false);
    }
    for (const [u, d] of [[-10.43, -1], [18.12, -3], [5, 9], [9, -30.4]])
      expect(inside(u, d, 43.59)).toBe(false);
  } finally {
    for (const visit of visits) visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('keeps both entrances accessible behind the beds and closes off the stairs, bikes and plantings', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (const { edge } of [fremozia, barFit]) {
      for (let i = 1; i < edge.length; i++) {
        const [u, d] = edge[i - 1], [x, z] = edge[i];
        for (let j = 0; j <= 100; j++)
          expect(grid.positionOpen(front(u + (x - u) * j / 100, d + (z - d) * j / 100))).toBe(false);
      }
    }
    for (const [a, b, d, e] of rijwegBeds) {
      expect(grid.positionOpen(front((a + b) / 2, e))).toBe(false);
      expect(grid.positionOpen(front(a, (d + e) / 2))).toBe(false);
    }
    for (const [u, d] of [[-8.532, 0], [19.25, 0], [11.75, 6.21], [9.45, 3.74], [16.521, -1.337]])
      expect(grid.positionOpen(front(u, d))).toBe(false);
  }
  const check = (a: ReturnType<typeof front>, b: ReturnType<typeof front>) => {
    expect(clearPath(nav, a, b, 0.021)).toBe(true);
    expect(clearPath(nav, b, a, 0.021)).toBe(true);
  };
  for (let i = 0; i <= 30; i++) {
    const t = i / 30;
    check(front(-12.744, 6.92 + t * 2.36), front(22.573, 6.92 + t * 2.36));
    check(front(-6.25 + 2 * t, 8.555), front(-6.25 + 2 * t, -1.977));
    check(front(-0.37 + 2.77 * t, 7.414), front(-0.37 + 2.77 * t, 0.782));
    check(front(13.51 + 2.39 * t, 8.14), front(13.51 + 2.39 * t, -1.531));
    check(front(-5.112, 0.68 + 0.67 * t), front(15.713, 0.68 + 0.67 * t));
  }
  const route = [
    front(-16.553, 6.869), front(-12.692, 4.415), front(-9.813, 5.938), front(-5.116, 5.488),
    front(-4.527, 1.601), front(-4.027, -1.085), front(-4.527, 1.601), front(-4.879, 7.676),
    front(0.477, 7.926), front(1.326, 4.312), front(1.832, 1.684), front(4.567, 2.676),
    front(6.228, 5.641), front(5.938, 8.407), front(10.211, 7.98), front(15.142, 7.648),
    front(15.529, 4.003), front(15.375, 2.051), front(15.111, -0.78), front(15.375, 2.051),
    front(11.171, 0.805), front(15.375, 2.051), front(15.679, 7.715), front(20.609, 8.104),
    front(22.882, 4.034), front(25.274, 8.604), front(21.893, 11.862), front(15.167, 12.856),
    front(5.312, 13.432), front(-4.817, 12.148),
  ];
  for (let i = 1; i < route.length; i++) check(route[i - 1], route[i]);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/-3_2.bin.gz')))('grounds the two recessed thresholds, parking apron and footway', async () => {
  const { scene } = await model(fremozia.file);
  scene.updateMatrixWorld(true);
  const ground = terrainMesh();
  const p = front(0, 1), f = frontPoint(barFit, 0, 1);
  const base = ground(p.x, p.z)!;
  expect(base).toBeCloseTo(43.055805, 5);
  expect(ground(f.x, f.z)! - base).toBeCloseTo(-0.042042, 5);
  const down = new Vector3(0, -1, 0);
  const court = ['Fremozia_Footway', 'Fremozia_FineGravel'].map(name => scene.getObjectByName(name)!);
  for (const [u, d] of [
    [-8.341, 3.122], [-5.142, -1.897], [-3.457, -0.713], [-1.477, 1.291], [0.928, 5.021],
    [2.827, 7.912], [4.981, 9.561], [6.834, 3.585], [9.416, 1.173], [12.511, 5.615],
    [14.663, -1.49], [15.627, 0.931], [18.017, 7.267], [20.219, 8.675],
  ]) {
    const q = front(u, d);
    const [hit] = new Raycaster(new Vector3(u, 1.283, d), down).intersectObjects(court);
    expect(hit, `Ground under ${u}, ${d}`).toBeDefined();
    const rise = hit.point.y + base - ground(q.x, q.z)!;
    expect(rise).toBeGreaterThan(0.018);
    expect(rise).toBeLessThan(0.042);
  }
});
