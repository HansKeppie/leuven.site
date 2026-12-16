import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { fittedFrontFixtures, frontPoint, pypen as site, pypenFarm } from '../../../shared/fittedFronts.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer, '');
const p = (u: number, d = 0) => frontPoint(pypenFarm, u, d);
const { left, right, wall, doors, board, gable } = pypenFarm;
it('keeps the original marker and fits the July 2021 shed, doors and loading bay to the GRB outline', async () => {
  for (const [q, x, z] of [
    [p(left, gable), -3498.5561, -4079.0282],
    [p(wall, gable), -3494.6966, -4090.4899],
    [p(wall, doors), -3503.0716, -4093.33],
    [p(4.534, doors), -3500.5063, -4100.8146],
    [p(4.534, 0.422), -3498.4203, -4100.1116],
    [p(11.914, 0.422), -3496.0661, -4107.0967],
    [p(right, 0.422), -3491.0981, -4121.6265],
  ] as const)
    expect(Math.hypot(q.x - x, q.z - z)).toBeLessThan(0.03);
  expect(wall - left).toBeCloseTo(12.09, 2);
  expect(gable - doors).toBeCloseTo(8.86, 2);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, , , x, z]) => x === site.x && z === site.z)).toEqual([
      ['Hoeve Pypen', 'Sint Benedictusstraat', 'farm', site.x, site.z, site.yaw, 4.534 - wall],
    ]);
    for (const { x, z } of [
      p(left, gable),
      p(wall, gable),
      p(wall, board),
      p(0, doors),
      p(4.534, -1),
      p(9.71, 0.42),
      p(16, 0.42),
      p(right, 0.42),
      p(right, -15.71),
      p(-14.04, -8.32),
    ])
      expect(hasDisplay(x, z)).toBe(true);
    for (const { x, z } of [p(0, 1.22), p(11.2, 3.682), p(-6.34, 8.517)]) expect(hasDisplay(x, z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('puts the board on the return, with a loft to the south and solar panels above the hall', async () => {
  const { scene } = await model();
  const names =
    'Board Brick Crates Doors Fence Forecourt Fruit Letters Lime Loft Metal Panels Privet Roof Store Tile Timber Trim'.split(
      ' ',
    );
  checkBlender(scene, {
    metres: [43.733, 8.925, 26.355],
    tolerance: 0.005,
    parts: Object.fromEntries(names.map((k) => [site.file + '_' + k, 1])),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const ray = (x: number, y: number, d = 10, a = 0) => {
    const origin = new Vector3(x, y, d).applyAxisAngle(new Vector3(0, 1, 0), pypenFarm.yaw - site.yaw);
    const angle = a + pypenFarm.yaw - site.yaw;
    return new Raycaster(origin, new Vector3(-Math.sin(angle), 0, -Math.cos(angle))).intersectObject(scene);
  };
  const hit = (...args: Parameters<typeof ray>) => ray(...args)[0];
  expect(hit(-9.24, 4.05).object.name).toBe('Pypen_Loft');
  expect(hit(-9.24, 4.05).distance).toBeGreaterThan(3.55);
  expect(hit(-4.33, 1.11).object.name).toBe('Pypen_Timber');
  expect(ray(-5.644, 0.607).some((q) => q.object.name === 'Pypen_Fruit')).toBe(true);
  for (const z of [3.173, board, 5.547]) {
    const q = hit(0, 1.322, z, Math.PI / 2);
    expect(q.object.name).toBe('Pypen_Board');
    expect(q.distance).toBeCloseTo(-wall, 1);
  }
  expect(
    Array.from({ length: 94 }, (_, i) => hit(0, 1.886, 3.24 + i * 0.0249, Math.PI / 2).object.name).filter(
      (s) => s === 'Pypen_Letters',
    ).length,
  ).toBeGreaterThan(9);
  for (const x of [-1.52, 1.853]) {
    const q = hit(x, 1.945);
    expect(q.object.name).toBe('Pypen_Doors');
    expect(q.distance).toBeCloseTo(10 - doors + 0.051, 1);
  }
  expect(hit(4.093, 1.34, -0.786, -Math.PI / 2).object.name).toBe('Pypen_Doors');
  expect(hit(6.711, 1.77).object.name).toBe('Pypen_Trim');
  expect(hit(9.79, 1.34).object.name).toBe('Pypen_Doors');
  expect(hit(14.029, 2.799).object.name).toBe('Pypen_Store');
  expect(hit(13.167, 0.859).object.name).toBe('Pypen_Crates');
  expect(hit(18.784, 0.511).object.name).toBe('Pypen_Fence');
  expect(hit(19.81, 1.811).object.name).toBe('Pypen_Privet');
  for (const x of [-6.4, 0.42, 7.218, 14.01]) expect(hit(x, 5.633).object.name).toBe('Pypen_Panels');
});

it('recovers the walk along the gable, into the forecourt and around the loading bay', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    expect(clearPath(grid, p(-15.114, -18.291), p(27.915, -18.291), 0.023)).toBe(true);
    expect(clearPath(grid, { x: -3496.54, z: -4094.6 }, p(0.15, -0.937), 0.023)).toBe(true);
    for (let i = 0; i < 25; i++) {
      const d = 7.771 + i * 0.031;
      expect(clearPath(grid, p(-16.755, d), p(17.814, d), 0.023), 'pavement ' + d).toBe(true);
      const u = -1.613 + i * 0.144;
      expect(clearPath(grid, p(u, 8.205), p(u, -1.146), 0.023), 'yard ' + u).toBe(true);
      const z = 2.315 + i * 0.137;
      expect(clearPath(grid, p(wall + 0.609, z), p(18.136, z), 0.023), 'across ' + z).toBe(true);
      const r = 12.865 + i * 0.139;
      expect(clearPath(grid, p(r, 8.613), p(r, 1.03), 0.023), 'store ' + r).toBe(true);
    }
    for (const q of [
      p(0, doors),
      p(wall, board),
      p(left, gable),
      p(-5.319, gable),
      p(4.534, -0.777),
      p(9.77, 0.422),
      p(14.282, 0.422),
      p(18.784, 7.414),
      p(19.13, 3.941),
      p(23.641, 7.146),
      p(-9.468, -17.416),
      p(0, -17.416),
      p(17.157, -17.078),
    ])
      expect(grid.positionOpen(q)).toBe(false);
  }
});

it('replaces only the old city block once the model has loaded', async () => {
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
    visit.shop.position.y = 21.776;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const frame = uRooms.value[old],
      size = uRoomSize.value[old];
    const inside = (u: number, d: number) => {
      const { x, z } = frontPoint(site, u, d);
      const back = (x - frame.x) * frame.z + (z - frame.y) * frame.w;
      return Math.abs((x - frame.x) * frame.w - (z - frame.y) * frame.z) < size.x && back < 0.44 && back > -size.w;
    };

    for (const [u, d] of [
      [-16.68, 8.18],
      [-16.68, -15.29],
      [27.02, -15.32],
      [27.02, 8.14],
      [0, 0],
    ])
      expect(inside(u, d)).toBe(true);
    for (const [u, d] of [
      [-16.884, 5],
      [0, -15.6],
      [27.291, 3],
      [0, 8.792],
    ])
      expect(inside(u, d)).toBe(false);
    expect(size.z).toBeGreaterThan(30.875);
    expect(size.z).toBeLessThan(31.03);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});
