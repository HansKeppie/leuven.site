import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { fittedFrontFixtures, frontPoint, rudi as site } from '../../../shared/fittedFronts.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer, '');
const p = (u: number, d = 0) => frontPoint(site, u, d);

it('locates both party walls at GRB building 2902695 and reserves the full width of number 62', async () => {
  for (const [u, d, x, z] of [
    [site.left, 0.044, 1508.776, -726.047],
    [site.right, 0.035, 1508.069, -720.528],
  ]) {
    const q = p(u, d);
    expect(Math.hypot(q.x - x, q.z - z), String(u)).toBeLessThan(0.002);
  }
  const width = site.right - site.left;
  expect(width).toBeCloseTo(5.564, 3);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, , , x, z]) => x === site.x && z === site.z)).toEqual([
      ['Haarkapper Rudi Smets', 'Kerkstraat', 'hairdresser', site.x, site.z, site.yaw, width],
    ]);
    for (let j = 0; j <= 32; j++) {
      const q = p(site.left + (width * j) / 32, 0.042);
      expect(hasDisplay(q.x, q.z), String(j)).toBe(true);
    }
    for (const q of [p(-3.71, 0), p(3.71, 0), p(1, 1.076)]) expect(hasDisplay(q.x, q.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('frames the tall chevron panel and glazed display beside a stepped door with a fanlight', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [5.698, 10.278, 14.867],
    tolerance: 0.005,
    parts: Object.fromEntries(
      'Brick Courses Display Door Eaves FineStone Frames Gate Glass Grasses Screen Stonework Tile'
        .split(' ')
        .map((name) => [site.file + '_' + name, 1]),
    ),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const ray = (u: number, y: number) =>
    new Raycaster(new Vector3(u, y, 4), new Vector3(0, 0, -1)).intersectObject(scene);
  for (const [u, y, name, z] of [
    [-2.299, 2.526, 'Stonework', 0.067],
    [-2.006, 1.267, 'Gate', -0.214],
    [-1.553, 2.567, 'Gate', -0.082],
    [-1.547, 3.434, 'Glass', -0.302],
    [-0.103, 1.669, 'Screen', -0.129],
    [0.399, 3.123, 'Gate', -0.068],
    [0.956, 1.231, 'Courses', 0.042],
    [site.door, 0.103, 'Stonework', 0.301],
    [site.door - 0.404, 1.496, 'Door', -0.059],
    [site.door, 1.081, 'Door', -0.093],
    [site.door, 3.012, 'Glass', 0.004],
    [site.door, 3.795, 'Stonework', 0.162],
    [2.526, 1.642, 'Door', 0.09],
    [0.219, 5.534, 'Glass', -0.19],
    [-1.071, 7.805, 'Eaves', -0.199],
    [0.111, 9.403, 'Tile', -3.809],
  ] as const) {
    const first = ray(u, y)[0];
    expect(first.object.name, u + ',' + y).toBe('Rudi_' + name);
    expect(first.point.z).toBeCloseTo(z, 2);
  }
  for (const [u, y, name] of [
    [-0.514, 0.879, 'Grasses'],
    [-0.545, 1.835, 'Display'],
  ] as const) {
    expect(
      ray(u, y)
        .slice(0, 2)
        .map((h) => h.object.name),
    ).toEqual(['Rudi_Screen', 'Rudi_' + name]);
  }
});
it('replaces the full depth of the old roof after loading but keeps both neighbours', async () => {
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
    visit.shop.position.y = 26.466;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const f = uRooms.value[old],
      size = uRoomSize.value[old];
    const inside = (u: number, d: number) => {
      const { x, z } = p(u, d);
      const back = (x - f.x) * f.z + (z - f.y) * f.w;
      return Math.abs((x - f.x) * f.w - (z - f.y) * f.z) < size.x && back < 0.44 && back > -size.w;
    };
    expect(size.y).toBeLessThan(22.5);
    expect(size.z).toBeGreaterThan(34.375);
    for (const [u, d] of [
      [-2.75, 0],
      [2.79, -0.02],
      [-2.73, -14.37],
      [2.75, -14.39],
      [0.04, -14.42],
    ])
      expect(inside(u, d), u + ',' + d).toBe(true);
    for (const [u, d] of [
      [-2.85, 0],
      [-2.85, -14.13],
      [2.86, -9.41],
      [2.85, 0],
      [0, -14.51],
    ])
      expect(inside(u, d), u + ',' + d).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('keeps the path open across the boards, window and step without letting walkers through them', () => {
  const nav = playableGrid(),
    bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let i = 0; i <= 128; i++) {
      const t = i / 128;
      expect(grid.positionOpen(p(site.left + t * (site.right - site.left), 0.043)), String(i)).toBe(false);
      expect(grid.positionOpen(p(site.door - 0.621 + t * 1.242, 0.427)), String(i)).toBe(false);
    }
    for (let i = 0; i < 24; i++) {
      const d = 0.757 + i * 0.043;
      expect(clearPath(grid, p(-2.436, d), p(2.485, d), 0.024), 'pavement ' + d).toBe(true);
      const u = site.door - 0.37 + i * 0.032;
      expect(clearPath(grid, p(u, 3.96), p(u, 0.667), 0.023), 'entry ' + u).toBe(true);
    }
    for (const [a, b] of [
      [p(8.746, 4.952), p(0, 5.79)],
      [p(-8.957, 5.181), p(0, 5.79)],
      [p(-7.226, 2.465), p(7.741, 2.215)],
    ])
      expect(clearPath(grid, a, b, 0.023)).toBe(true);
  }
});
