import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { fittedFrontFixtures, frontPoint, superClean } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'SuperClean.glb')).buffer, '');
const front = (u: number, d: number) => frontPoint(superClean, u, d);

it('reserves the three fitted houses and gives the laundry just the signed part of number 16', async () => {
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, , , x, z]) => x === superClean.x && z === superClean.z)).toEqual([
      [
        'Super Clean', 'Andreas Vesaliusstraat', 'laundry', superClean.x, superClean.z, superClean.yaw,
        superClean.right - superClean.signLeft,
      ],
    ]);
    for (let u = superClean.south; u < superClean.north; u += 0.083) {
      const p = front(u, 0.14);
      expect(hasDisplay(p.x, p.z)).toBe(true);
    }
    for (const p of [front(-9.127, 0.04), front(9.512, 0.03), front(0, 1.248)])
      expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('fits two separate doors, four boxes, a glazed view of the machines and the high sign between both joins', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [16.53, 14.378, 5.627],
    tolerance: 0.005,
    parts: Object.fromEntries(
      [
        'Artwork', 'Blade', 'Boxes', 'Bands', 'Door', 'Glass', 'Led', 'Lobby', 'Machines',
        'Paired', 'Rails', 'Room', 'Screen', 'Sign', 'Steps', 'Stonework',
      ].map((k) => ['SuperClean_' + k, 1]),
    ),
  });
  const bounds = (part: string) => new Box3().setFromObject(scene.getObjectByName('SuperClean_' + part)!);
  const { south, left, signLeft, door, lobby, right, north } = superClean;
  for (const [part, a, b] of [
    ['Paired', south, left],
    ['Steps', signLeft, right],
    ['Bands', right, north],
  ] as const) {
    expect(bounds(part).min.x).toBeCloseTo(a, 3);
    expect(bounds(part).max.x).toBeCloseTo(b, 3);
  }
  expect(bounds('Sign').min.x).toBeCloseTo(signLeft - 0.016, 2);
  expect(bounds('Sign').max.x).toBeCloseTo(right + 0.016, 2);
  expect(bounds('Door').getCenter(new Vector3()).x).toBeCloseTo(door, 3);
  expect(bounds('Blade').min.y).toBeGreaterThan(4.4);
  expect(bounds('Blade').max.z).toBeCloseTo(1.228, 2);
  expect(bounds('Paired').max.y).toBeCloseTo(bounds('Stonework').max.y, 1);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = both;
  });
  const ray = (u: number, y: number) =>
    new Raycaster(new Vector3(u, y, 2), new Vector3(0, 0, -1)).intersectObject(scene);
  const first = (u: number, y: number) => ray(u, y)[0];
  expect(first(lobby, 1.48).object.name).toBe('SuperClean_Lobby');
  expect(first(lobby, 1.48).point.z).toBeLessThan(-0.2);
  expect(first(door, 1.25).object.name).toBe('SuperClean_Door');
  expect(first(door, 1.25).point.z).toBeLessThan(-0.29);
  for (const x of [-0.932, -0.49])
    for (const y of [1.124, 1.434]) {
      const box = first(x, y);
      expect(box.object.name).toBe('SuperClean_Boxes');
      expect(box.point.z).toBeGreaterThan(0.31);
    }
  const [glass, machine] = ray(door, 1.83);
  expect(glass.object.name).toBe('SuperClean_Screen');
  expect(machine.object.name).toBe('SuperClean_Machines');
  expect(glass.point.z - machine.point.z).toBeGreaterThan(3.1);
  expect(first(2.198, 0.455).object.name).toBe('SuperClean_Artwork');
  expect(first(2.233, 5.169).object.name).toBe('SuperClean_Blade');
  expect(first(1.107, 5.403).object.name).toBe('SuperClean_Rails');
  for (const u of [-1.761, 1.29])
    for (const y of [5.76, 9.779]) expect(first(u, y).object.name).toBe('SuperClean_Glass');
  both.dispose();
});

it('clears the room only after loading, keeping both adjoining houses and the upper wall', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model());
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  try {
    const visit = fittedDisplay(superClean.file, openings);
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visit.shop.position.y = 37.879;
    for (const open of openings) open();
    expect(uRoomCount.value).toBe(old + 1);
    const inside = (u: number, d: number, y: number) => {
      const p = front(u, d);
      const f = uRooms.value[old],
        size = uRoomSize.value[old],
        dx = p.x - f.x,
        dz = p.z - f.y,
        depth = dx * f.z + dz * f.w;
      return y > size.y && y < size.z && depth > -size.w && depth < 0.44 && Math.abs(dx * f.w - dz * f.z) < size.x;
    };
    for (const u of [superClean.door, superClean.lobby, -1.285, 2.538]) {
      expect(inside(u, 0.037, 39.33)).toBe(true);
      expect(inside(u, -4.223, 38.13)).toBe(true);
      expect(inside(u, 0, 41.55)).toBe(false);
      expect(inside(u, -4.494, 39.41)).toBe(false);
    }
    for (const u of [superClean.left, superClean.right, -4.66, 3.68]) expect(inside(u, 0, 39.33)).toBe(false);
    visit.dispose();
    expect(openings.size).toBe(0);
  } finally {
    load.mockRestore();
    uRoomCount.value = old;
  }
});

it('blocks the doors, steps and post boxes while keeping both pavement approaches and all stops clear', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [bare, nav]) {
    for (let u = superClean.left; u < superClean.right; u += 0.08)
      expect(grid.positionOpen(front(u, 0.118))).toBe(false);
    for (const u of [-0.932, -0.49]) expect(grid.positionOpen(front(u, 0.344))).toBe(false);
    for (const u of [-0.16, superClean.door, 1.58]) expect(grid.positionOpen(front(u, 0.264))).toBe(false);
  }
  for (const d of [1.4, 1.476, 1.878, 2.118]) {
    const a = front(-13.163, d),
      b = front(11.152, d);
    expect(clearPath(nav, a, b, 0.025)).toBe(true);
    expect(clearPath(nav, b, a, 0.025)).toBe(true);
  }
  expect(clearPath(nav, front(-2.81, 1), front(2.77, 1), 0.015)).toBe(true);
  for (const centre of [superClean.door, superClean.lobby]) {
    for (let i = -20; i <= 20; i++) {
      const u = centre + i * 0.027;
      const a = front(u, 4.236),
        b = front(u, 0.72);
      expect(clearPath(nav, a, b, 0.025)).toBe(true);
      expect(clearPath(nav, b, a, 0.025)).toBe(true);
    }
  }
  const route = [
    front(-13.163, 2.611),
    front(-5.964, 3.737),
    front(-0.179, 7.726),
    front(-0.129, 4.236),
    front(superClean.lobby, 2.214),
    front(-0.672, 1.94),
    front(superClean.door, 2.352),
    front(1.037, 1.492),
    front(2.435, 1.995),
    front(5.526, 2.767),
    front(11.152, 2.362),
    front(4.043, 1.822),
    front(-4.806, 1.853),
    front(-11.336, 2.442),
  ];
  for (let i = 1; i < route.length; i++) expect(clearPath(nav, route[i - 1], route[i])).toBe(true);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/0_-1.bin.gz')))(
  'rests the two steps, tiled floor and separate lobby sill above the paving',
  async () => {
    const { scene } = await model();
    scene.updateMatrixWorld(true);
    const floor = terrainMesh();
    const level = (u: number, d: number) => {
      const p = front(u, d);
      return floor(p.x, p.z)!;
    };
    const base = level(0, 1);
    expect(base).toBeCloseTo(37.879, 3);
    const rise = (name: string, u: number, d: number) =>
      new Raycaster(new Vector3(u, 0.47, d), new Vector3(0, -1, 0)).intersectObject(
        scene.getObjectByName('SuperClean_' + name)!,
      )[0].point.y +
      base -
      level(u, d);
    for (const u of [superClean.door - 0.56, superClean.door, superClean.door + 0.56]) {
      expect(rise('Steps', u, 0.096)).toBeCloseTo(0.14, 2);
      expect(rise('Steps', u, -0.129)).toBeCloseTo(0.264, 2);
    }
    for (const u of [superClean.lobby - 0.32, superClean.lobby, superClean.lobby + 0.32])
      expect(rise('Lobby', u, 0.127)).toBeCloseTo(0.204, 2);
    for (const [u, d] of [[-0.188, -0.56], [0.81, -3.974], [2.585, -2.841]])
      expect(rise('Room', u, d)).toBeGreaterThan(0.25);
  },
);
