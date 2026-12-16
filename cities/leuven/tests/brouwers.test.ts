import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { toX, toZ } from '../../../shared/geo.ts';
import { fittedFrontFixtures, frontPoint, brouwers } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { file, edge } = brouwers;
const front = (u: number, d: number) => frontPoint(brouwers, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('locates both gates on Brouwersstraat without a second shop over the party wall', async () => {
  for (const [u, d, lon, lat] of [
    [-12.48, 0.02, 4.69617881, 50.88252603], [-8.95, 0.09, 4.69613132, 50.88253629],
    [0.68, -0.06, 4.69600044, 50.88256144], [10.43, -0.21, 4.69586783, 50.88258692],
    [10.78, -0.22, 4.6958631, 50.88258783], [15.03, -0.28, 4.69580523, 50.88259895],
  ]) {
    const p = front(u, d);
    expect(Math.hypot(p.x - toX(lon), p.z - toZ(lat))).toBeLessThan(0.015);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Brouwersstraat')).toEqual([
      ['Brouwersstraat', 'Brouwersstraat', 'residential', brouwers.x, brouwers.z, brouwers.yaw, brouwers.join - brouwers.left],
    ]);
    for (let i = 0; i <= 320; i++) {
      const u = -16.647 + (15.03 + 16.647) * i / 320;
      for (const p of [front(u, 0), front(u, 0.09 - (u + 8.95) * 0.01543)]) expect(hasDisplay(p.x, p.z)).toBe(true);
    }
    for (const p of [front(-17.841, 0), front(16.338, 0), front(-11.023, -1.02), front(0.141, 0.921)])
      expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('fits the open passage, mailboxes, stone guards, gate fittings and distinct tiled roofs', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [31.773, 16.814, 14.868],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Brick', 'Cornice', 'Cycles', 'Footway', 'Gates', 'Joinery', 'Letters', 'Lime',
      'Plinth', 'Rails', 'Render', 'Screen', 'Tile', 'Tunnel',
    ].map((k) => ['Brouwers_' + k, 1])),
  });
  const bounds = (name: string) => new Box3().setFromObject(scene.getObjectByName('Brouwers_' + name)!, true);
  expect(bounds('Tile').max.y).toBeCloseTo(14.278, 3);
  expect(bounds('Cycles').max.z).toBeCloseTo(-2.379, 3);
  expect(bounds('Cycles').min.z).toBeCloseTo(-4.79, 3);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => { if (m instanceof Mesh) m.material = both; });
  // Sight lines through the open gate and onto the joinery at both houses.
  for (const [u, y, depth, part] of [
    [-15.35, 1.51, -0.217, 'Gates'], [-14.844, 4.889, -0.061, 'Brick'], [-11.235, 0.741, -0.183, 'Gates'],
    [-10.279, 3.951, -8.349, 'Tunnel'], [-9.887, 0.622, -8.269, 'Tunnel'], [-8.597, 1.598, 0.143, 'Letters'],
    [-8.582, 1.36, 0.161, 'Letters'], [-8.343, 3.166, 0.210, 'Letters'], [-7.491, 0.897, 0.281, 'Letters'],
    [-7.262, 1.14, 0.283, 'Letters'], [-7.471, 2.476, -0.079, 'Screen'], [-10.412, 6.45, 0.026, 'Joinery'],
    [-7.43, 5.51, 0.088, 'Screen'], [-0.944, 3.813, -0.004, 'Lime'], [-1.077, 0.488, -0.011, 'Plinth'],
    [-0.734, 10.328, 0.218, 'Cornice'], [0.445, 11.316, -1.231, 'Tile'], [-5.864, 12.118, -2.523, 'Tile'],
    [2.116, 0.456, -0.031, 'Plinth'], [2.001, 2.336, -0.225, 'Screen'], [2.278, 6.318, -0.229, 'Screen'],
    [4.231, 8.729, -0.259, 'Screen'], [8.628, 5.251, -0.327, 'Screen'], [10.824, 0.366, 0.129, 'Plinth'],
    [11.184, 2.347, -0.377, 'Gates'], [12.547, 1.097, -0.247, 'Gates'], [12.423, 3.61, -0.200, 'Gates'],
    [14.311, 5.641, -0.415, 'Screen'], [14.092, 8.647, -0.308, 'Joinery'], [6.342, 11.608, -2.589, 'Tile'],
    [10.551, 1.541, -0.178, 'Gates'], [11.251, 1.692, -0.309, 'Gates'], [8.842, 0.295, -0.123, 'Plinth'],
  ] as const) {
    const ray = new Raycaster(new Vector3(u, y, 1.399), new Vector3(0, 0, -1));
    const [hit] = ray.intersectObject(scene);
    expect(hit.object.name).toBe('Brouwers_' + part);
    expect(hit.point.z).toBeCloseTo(depth, 3);
  }
  both.dispose();
});

it('removes the low salon and both taller ends while retaining the next buildings', async () => {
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
    visit.shop.position.y = 19.972602;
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
      [-15.04, -0.22], [-12.06, -0.12], [-9.04, -0.11], [-6.05, -0.02], [5.11, 0.01],
      [8.34, 0.03], [11.48, 0.01], [14.64, 0.05], [4.6, -8.94],
    ]) {
      expect(inside(u, d, 19.84)).toBe(true);
      expect(inside(u, d, 35.9375)).toBe(true);
    }
    for (const [u, d] of [[-16.79, -1.76], [-18.09, -0.29], [17.78, 0.02], [4.38, -11.89], [-6.68, -12.22]])
      expect(inside(u, d, 24.62)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('keeps the sill line clear and leaves room to approach the bicycles through the open leaf', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let i = 1; i < edge.length; i++) {
      const [u, d] = edge[i - 1], [x, z] = edge[i];
      for (let j = 0; j <= 100; j++)
        expect(grid.positionOpen(front(u + (x - u) * j / 100, d + (z - d) * j / 100))).toBe(false);
    }
    for (const [u, d] of [[-7.567, 0.25], [-9.873, -2.482], [10.841, -0.028], [14.004, -0.079]])
      expect(grid.positionOpen(front(u, d))).toBe(false);
  }
  const check = (a: ReturnType<typeof front>, b: ReturnType<typeof front>) => {
    expect(clearPath(nav, a, b, 0.021)).toBe(true);
    expect(clearPath(nav, b, a, 0.021)).toBe(true);
  };
  for (let i = 0; i <= 48; i++) {
    const o = 0.025 * i;
    check(front(-16.334, 0.758 + o), front(14.638, 0.758 + o));
    check(front(11.451 + o, 2.376), front(11.451 + o, 0.838));
    check(front(-10.167 + o / 2, 2.141), front(-10.167 + o / 2, -1.833));
  }
  const route = [
    front(-21.464, 2.137), front(-16.813, 2.179), front(-14.297, 1.887), front(-11.096, 2.142),
    front(-8.888, 1.886), front(-9.752, 0.946), front(-9.807, -0.865), front(-9.961, -1.705),
    front(-9.765, 1.895), front(-7.496, 1.26), front(-6.832, 2.125), front(-3.693, 1.941),
    front(-0.641, 1.933), front(1.882, 1.766), front(5.713, 1.981), front(8.674, 2.073),
    front(12.512, 1.896), front(16.913, 1.926), front(17.602, 6.283), front(12.075, 10.384),
    front(8.373, 11.087), front(4.215, 8.326), front(0.462, 10.772), front(-2.415, 11.131),
    front(-5.892, 10.604), front(-6.112, 6.421), front(-10.212, 5.493), front(-12.356, 9.241),
    front(-16.762, 10.968),
  ];
  for (let i = 1; i < route.length; i++) check(route[i - 1], route[i]);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/-1_0.bin.gz')))('grounds the slabs, cycle strip and passage', async () => {
  const { scene } = await model();
  scene.updateMatrixWorld(true);
  const ground = terrainMesh();
  const p = front(0, 1);
  const base = ground(p.x, p.z)!;
  expect(base).toBeCloseTo(19.972602, 4);
  for (const [u, d] of [
    [-16.261, 1.262], [-13.441, 1.826], [-11.842, 0.758], [-11.486, 1.371],
    [-9.662, -1.859], [-9.716, -0.583], [-7.613, 0.945], [-3.263, 1.528],
    [0.659, 2.133], [2.582, 1.016], [5.386, 1.185], [7.221, 1.922],
    [10.231, 2.358], [12.43, 0.123], [12.415, 1.331], [14.769, 1.391],
  ]) {
    const q = front(u, d);
    const [hit] = new Raycaster(new Vector3(u, 1.06, d), new Vector3(0, -1, 0))
      .intersectObject(scene.getObjectByName('Brouwers_Footway')!);
    expect(hit, `Ground under ${u}, ${d}`).toBeDefined();
    const rise = hit.point.y + base - ground(q.x, q.z)!;
    expect(rise).toBeGreaterThan(0.022);
    expect(rise).toBeLessThan(0.046);
  }
});
