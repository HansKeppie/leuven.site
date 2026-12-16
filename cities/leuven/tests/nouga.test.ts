import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { fittedFrontFixtures, frontPoint, nouga as site } from '../../../shared/fittedFronts.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer, '');
const p = (u: number, d = 0) => frontPoint(site, u, d);

const line = (i: number, t: number, offset = 0) => {
  const [u, d] = site.edges[i],
    [a, b] = site.edges[i + 1];
  const length = Math.hypot(a - u, b - d);
  return p(u + t * (a - u) + (offset * (d - b)) / length, d + t * (b - d) + (offset * (a - u)) / length);
};

it('links the two street windows at GRB building 2902724 and reserves the angled entrance', async () => {
  const corners = [
    [0, 1508.515, -579.076],
    [2, 1495.053, -579.34],
    [3, 1493.381, -577.284],
    [4, 1494.642, -571.601],
  ];
  for (const [j, x, z] of corners) {
    const [u, d] = site.edges[j];
    const q = p(u, d);
    expect(Math.hypot(q.x - x, q.z - z), String(j)).toBeLessThan(0.002);
  }
  expect(site.edges[2][0] - site.edges[0][0]).toBeCloseTo(13.465, 3);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, , , x, z]) => x === site.x && z === site.z)).toEqual([
      ['Nouga Beauty', 'Jozef Pierrestraat', 'beauty', site.x, site.z, site.yaw, 2.437],
    ]);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j <= 32; j++) {
        const q = line(i, j / 32);
        expect(hasDisplay(q.x, q.z), i + '/' + j).toBe(true);
      }
    for (const q of [p(-10.01, 0), p(4.411, -8.914), p(1, 1.076), p(7.43, -3.88)])
      expect(hasDisplay(q.x, q.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('carries script on both panes, two name plates and an open view between the sidelights', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [17.1947, 9.3099, 8.6102],
    tolerance: 0.005,
    parts: Object.fromEntries(
      'Brick Courses Diagonal Dormers Eaves FineStone Frames Garage Glass Plates Screen Script Street Studio Tile'
        .split(' ')
        .map((name) => [site.file + '_' + name, 1]),
    ),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const ray = (point: Vector3, direction: Vector3) => new Raycaster(point, direction).intersectObject(scene)[0];
  for (const [u, y, name, z] of [
    [-8.452, 1.34, 'Garage', -0.069],
    [-7.222, 2.733, 'Garage', 0.077],
    [-3.815, 1.888, 'Glass', -0.128],
    [-3.815, 2.312, 'Frames', 0.094],
    [-2.115, 0.298, 'FineStone', 0.021],
    [-0.715, 1.221, 'Glass', -0.169],
    [1.435, 1.617, 'Street', 0.477],
    [2.666, 1.412, 'Screen', -0.114],
    [2.181, 1.822, 'Script', -0.098],
    [3.716, 3.535, 'Brick', 0.166],
    [4.542, 3.316, 'Plates', 0.218],
    [4.264, 1.418, 'Plates', 0.158],
    [4.273, 4.556, 'Frames', 0.073],
    [4.512, 5.531, 'Courses', 0.187],
    [4.643, 6.664, 'Eaves', 0.583],
  ] as const) {
    const first = ray(new Vector3(u, y, 4), new Vector3(0, 0, -1));
    expect(first.object.name, u + ',' + y).toBe('Nouga_' + name);
    expect(first.point.z).toBeCloseTo(z, 2);
  }
  for (const [d, y, name, u] of [
    [-4.213, 1.701, 'Script', 5.472],
    [-5.471, 1.507, 'Screen', 5.15],
    [-7.101, 1.457, 'Frames', 4.392],
    [-2.628, 4.772, 'Glass', 5.917],
    [-2.184, 3.37, 'Plates', 6.267],
  ] as const) {
    const first = ray(new Vector3(10, y, d), new Vector3(-1, 0, 0));
    expect(first.object.name, d + ',' + y).toBe('Nouga_' + name);
    expect(first.point.x).toBeCloseTo(u, 2);
  }
  const normal = new Vector3(2.089, 0, 1.631).normalize();
  for (const [y, name, d] of [
    [0.191, 'FineStone', 0],
    [1.37, 'Studio', -6.398],
    [2.821, 'Frames', -0.082],
    [3.273, 'Diagonal', 0.765],
    [4.768, 'Glass', 0.596],
  ] as const) {
    const first = ray(new Vector3(5.2735, y, -1.0425).addScaledVector(normal, 4), normal.clone().negate());
    expect(first.object.name, String(y)).toBe('Nouga_' + name);
    expect(4 - first.distance).toBeCloseTo(d, 2);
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
    visit.shop.position.y = 25.76;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const f = uRooms.value[old],
      size = uRoomSize.value[old];
    const inside = (u: number, d: number) => {
      const { x, z } = p(u, d);
      const back = (x - f.x) * f.z + (z - f.y) * f.w;
      return Math.abs((x - f.x) * f.w - (z - f.y) * f.z) < size.x && back < 0.44 && back > -size.w;
    };
    expect(size.y).toBeLessThan(21.625);
    expect(size.z).toBeGreaterThan(33.75);
    for (const [u, d] of [
      [-10.08, -4.3],
      [-8.99, -0.01],
      [4.45, -0.03],
      [6.09, -2.12],
      [4.73, -7.78],
      [-7.51, 2.21],
      [5.31, -0.73],
      [3.87, -7.02],
      [-8.95, -4.07],
    ])
      expect(inside(u, d), u + ',' + d).toBe(true);
    for (const [u, d] of [
      [-9.63, -0.81],
      [-12.42, -12.01],
      [-9.35, 0],
      [4.65, -8.01],
      [6.462, -2.021],
    ])
      expect(inside(u, d), u + ',' + d).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('keeps walkers on the pavement around the bicycle, post and corner of the salon', () => {
  const nav = playableGrid(),
    bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let i = 0; i < 4; i++)
      for (let j = 0; j <= 72; j++) expect(grid.positionOpen(line(i, j / 72)), i + '/' + j).toBe(false);
    expect(grid.positionOpen(p(site.pole[0], site.pole[1]))).toBe(false);
    for (const du of [-0.61, 0, 0.61]) expect(grid.positionOpen(p(site.bike[0] + du, site.bike[1]))).toBe(false);
    for (let i = 0; i < 24; i++) {
      const d = 1.154 + i * 0.024;
      const path = [p(-8.99, d), p(4.377, d), line(2, 0.5, d), line(3, 0.117, d), line(3, 0.957, d)];
      for (let j = 1; j < path.length; j++)
        expect(clearPath(grid, path[j - 1], path[j], 0.023), j + ' at ' + d).toBe(true);
      const t = 0.398 + i * 0.0088;
      expect(clearPath(grid, line(2, t, 1.92), line(2, t, 0.528), 0.023), 'entry ' + t).toBe(true);
    }
  }
});
