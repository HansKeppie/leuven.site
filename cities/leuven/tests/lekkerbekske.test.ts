import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { fittedFrontFixtures, frontPoint, lekkerbekske as site } from '../../../shared/fittedFronts.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer, '');
const p = (u: number, d = 0) => frontPoint(site, u, d);

it('covers the courtyard wings of GRB 7015700 and retires the rear display', async () => {
  for (const [i, x, z] of [
    [0, -4765.677, 1357.922],
    [1, -4766.904, 1350.459],
    [2, -4753.933, 1348.228],
    [3, -4751.517, 1361.46],
    [6, -4755.16, 1362.708],
    [7, -4754.022, 1369.261],
    [11, -4756.944, 1370.92],
    [14, -4769.986, 1372.001],
    [16, -4767.911, 1361.044],
  ]) {
    const [u, d] = site.edge[i],
      q = p(u, d);
    expect(Math.hypot(q.x - x, q.z - z), String(i)).toBeLessThan(0.002);
  }
  expect(Math.hypot(4.044 + 3.517, 13.296 - 13.136)).toBeCloseTo(7.563, 3);
  expect(Math.hypot(4.044 - 3.863, 13.136 + 0.025)).toBeCloseTo(13.162, 3);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, , , x, z]) => x === site.x && z === site.z)).toEqual([
      ["'t lekkerbekske", 'Weygenstraat', 'butcher', site.x, site.z, site.yaw, 7.563],
    ]);
    for (let i = 1; i < site.edge.length; i++) {
      const [x, z] = site.edge[i - 1],
        [a, b] = site.edge[i];
      for (let j = 0; j <= 30; j++) {
        const q = p(x + ((a - x) * j) / 30, z + ((b - z) * j) / 30);
        expect(hasDisplay(q.x, q.z), i + ',' + j).toBe(true);
      }
    }
    for (const q of [p(0, 2.573), p(7.2, -4.931), p(8.831, -16.64), p(-18.05, -19.585)])
      expect(hasDisplay(q.x, q.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('faces the shop doors west and north and puts the double-sided board beside the drive', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [34.9698, 12.2615, 32.9069],
    tolerance: 0.005,
    parts: Object.fromEntries(
      'Board Doors FineGravel Footway Joinery Letters Lime Planters Plinth Screen Tile Topiary Tower'
        .split(' ')
        .map((name) => [site.file + '_' + name, 1]),
    ),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const ray = (x: number, y: number, d: number, dx: number, dz: number) =>
    new Raycaster(new Vector3(x, y, d), new Vector3(dx, 0, dz)).intersectObject(scene)[0];
  for (const [x, y, name, z] of [
    [site.west, 2.067, 'Screen', -13.1],
    [2.103, 1.256, 'Doors', -13.237],
    [site.west, 0.287, 'Doors', -14.473],
    [1.731, 0.466, 'Doors', -13.892],
    [0.156, 4.892, 'Joinery', -12.365],
    [0.16, 5.76, 'Tile', -12.152],
    [-2.265, 1.951, 'Joinery', -13.371],
    [-4.245, 4.173, 'Tower', -15.292],
    [-6.147, 9.21, 'Tile', -14.895],
    [3.693, 0.863, 'Topiary', -13.908],
    [site.sign[0], 1.877, 'Board', -20.03],
    [15.272, 2.039, 'Letters', -20.009],
  ] as const) {
    const first = ray(x, y, -24, 0, 1);
    expect(first.object.name, x + ',' + y).toBe(site.file + '_' + name);
    expect(first.point.z).toBeCloseTo(z, 2);
  }
  for (const [d, y, name, x] of [
    [-5.751, 1.105, 'Doors', 4.001],
    [site.north, 2.215, 'Screen', 3.868],
    [-4.162, 0.833, 'Topiary', 4.688],
    [-7.983, 1.21, 'Lime', 3.973],
  ] as const) {
    const first = ray(10, y, d, -1, 0);
    expect(first.object.name).toBe(site.file + '_' + name);
    expect(first.point.x).toBeCloseTo(x, 2);
  }
  expect(ray(-0.784, 1.216, 5, 0, -1).object.name).toBe('Lekkerbekske_Lime');
});

it('masks both old roof ridges after loading without cutting into the house across the lane', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model());
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const visit = fittedDisplay(site.file, openings);
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visit.shop.position.y = 53.657;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const f = uRooms.value[old],
      size = uRoomSize.value[old];
    const inside = (u: number, d: number) => {
      const { x, z } = p(u, d);
      const back = (x - f.x) * f.z + (z - f.y) * f.w;
      return Math.abs((x - f.x) * f.w - (z - f.y) * f.z) < size.x && back < 0.44 && back > -size.w;
    };
    expect(size.y).toBeLessThan(49.5625);
    expect(size.z).toBeGreaterThan(61.5625);
    for (const [u, d] of [
      [3.87, 0.21],
      [4.13, -13.15],
      [0.27, -13.24],
      [-3.84, -0.02],
      [-16.57, -20.12],
      [-17.96, -6.14],
    ])
      expect(inside(u, d)).toBe(true);
    for (const [u, d] of [
      [-13.28, -26.5],
      [-5.007, 11.256],
      [-18.337, -6.141],
      [5.043, -1.167],
    ])
      expect(inside(u, d)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('keeps both approaches and the service lane open beside the steps, sign and trees', () => {
  const nav = playableGrid(),
    bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let i = 0; i < 24; i++) {
      const d = (i - 11.5) * 0.041;
      expect(clearPath(grid, p(6.731 + d, -32.513), p(25.835 + d, -19.039), 0.023), 'street ' + d).toBe(true);
      expect(clearPath(grid, p(18.958 + d, -23.151), p(18.958 + d, 0.845), 0.023), 'lane ' + d).toBe(true);
      expect(clearPath(grid, p(8.884 + d, -25.39), p(8.884 + d, -0.515), 0.023), 'court ' + d).toBe(true);
      expect(clearPath(grid, p(site.west + d, -20.24), p(site.west + d, -14.89), 0.023), 'west ' + d).toBe(true);
      const z = site.north - 0.229 + 0.64 * d;
      expect(clearPath(grid, p(9.593, z), p(5.701, z), 0.023), 'north ' + z).toBe(true);
      expect(clearPath(grid, p(-8.172, 1.571 + d), p(7.133, 1.571 + d), 0.023), 'rear ' + d).toBe(true);
    }
    for (const [u, d] of [
      ...site.edge,
      site.sign,
      [15.481, -9.327],
      [site.west, -14.365],
      [5.122, site.north],
      [6.727, -4.719],
      [4.331, -1.827],
      [4.723, -26.983],
    ])
      expect(grid.positionOpen(p(u, d)), u + ',' + d).toBe(false);
  }
});
