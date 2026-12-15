import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import {
  fittedFrontFixtures,
  fittedFrontSteps,
  frontPoint,
  lembrechts as site,
  lembrechtsLocal,
} from '../../../shared/fittedFronts.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer, '');
const p = (u: number, d = 0) => frontPoint(site, u, d);
const { door, house, depth, left, right } = site;

it('fits number 24 to the six-metre brick bay and the tree to the original trunk', async () => {
  for (const [u, x, z] of [
    [left, 1310.125, -763.4375],
    [right, 1311.8125, -757.625],
  ]) {
    const end = p(u);
    expect(Math.hypot(end.x - x, end.z - z)).toBeLessThan(0.06);
    expect(lembrechtsLocal(x, z).u).toBeCloseTo(u, 1);
  }
  const trunk = p(-0.04, 2.82);
  expect(Math.hypot(trunk.x - 1308.25, trunk.z + 759.75)).toBeLessThan(0.005);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Eénmeilaan')).toEqual([
      ['Bakker Lembrechts', 'Eénmeilaan', 'bakery', site.x, site.z, site.yaw, 5.84],
    ]);
    for (const u of [left, door, 0.535, house, right]) {
      const { x, z } = p(u);
      expect(hasDisplay(x, z)).toBe(true);
    }
    for (const u of [left - 1, right + 1]) {
      const { x, z } = p(u);
      expect(hasDisplay(x, z)).toBe(false);
    }
  } finally {
    vi.unstubAllGlobals();
  }
});

it('has a recessed shop door, a curved pastry display and a separate entrance under the awning', async () => {
  const { scene } = await model();
  const parts = [
    'Brick',
    'Canvas',
    'Counter',
    'Cycle',
    'Door',
    'Frames',
    'Glass',
    'Led',
    'Letters',
    'Pastries',
    'Planting',
    'Platform',
    'Screen',
    'Steps',
  ];
  checkBlender(scene, {
    metres: [6.083, 9.512, 8.641],
    tolerance: 0.011,
    parts: Object.fromEntries(parts.map((k) => [site.file + '_' + k, 1])),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const ray = (u: number, y: number, d = 2.1) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(0, 0, -1)).intersectObject(scene);
  const front = (u: number, y: number) => ray(u, y)[0];
  const number = Array.from({ length: 35 }, (_, i) => front(-2.912 + i * 0.0046, 1.699).object.name);
  expect(number.filter((n) => n === 'Lembrechts_Letters').length).toBeGreaterThan(6);
  expect(front(-1.541, 1.534).object.name).toBe('Lembrechts_Door');
  expect(front(door, 1.778).object.name).toBe('Lembrechts_Screen');
  expect(front(door, 1.778).point.z).toBeCloseTo(-0.679, 2);
  expect(front(house, 1.795).point.z).toBeLessThan(-depth + 0.129);
  for (const u of [-0.168, 0.535, 1.207]) {
    expect(front(u, 1.593).object.name).toBe('Lembrechts_Screen');
    expect(front(u, 0.819).object.name).toBe('Lembrechts_Platform');
    expect(front(u, 2.735).object.name).toBe('Lembrechts_Canvas');
  }
  expect(front(0.535, 1.593).point.z).toBeCloseTo(0.075, 2);
  expect(front(1.207, 1.593).point.z).toBeLessThan(-0.2);
  expect(ray(0.531, 1.36)[1].object.name).toBe('Lembrechts_Counter'); // Price card.
  const stack = ray(0.362, 1.36);
  expect(stack.slice(0, 2).map((h) => h.object.name)).toEqual(['Lembrechts_Screen', 'Lembrechts_Pastries']);
  for (const [x, y] of [
    [-1.971, 3.54],
    [-0.031, 3.531],
    [1.897, 3.54],
  ]) {
    const painted = Array.from({ length: 90 }, (_, i) => front(x + (i - 45) * 0.012, y).object.name);
    expect(painted.filter((n) => n === 'Lembrechts_Letters').length).toBeGreaterThan(10);
  }
  for (const x of [-1.745, -0.934, -0.243, 1.206, 1.66]) {
    expect(front(x, 4.994).object.name).toBe('Lembrechts_Glass');
    expect(front(x, 5.62).object.name).toBe('Lembrechts_Frames');
  }
  for (const x of [-1.746, -0.782, 0.531, 1.495]) expect(front(x, 7.867).object.name).toBe('Lembrechts_Glass');
});

it('leaves a 1.2 m strip past the tree and keeps both approaches open to the closed doors', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    expect(grid.positionOpen({ x: 1307.13, z: -759.39 })).toBe(true);
    for (let i = 0; i <= 24; i++) {
      const d = 0.728 + i * 0.05;
      expect(clearPath(grid, p(-3.13, d), p(3.13, d), 0.03)).toBe(true);
    }
    for (let i = -3; i <= 3; i++) {
      expect(clearPath(grid, p(door + i * 0.1, 1.76), p(door + i * 0.1, -0.19), 0.022)).toBe(true);
      expect(clearPath(grid, p(house + i * 0.05, 1.76), p(house + i * 0.05, -2.015), 0.022)).toBe(true);
    }
    for (const [u, d] of [
      [door, -0.654],
      [0.535, 0.075],
      [1.339, 0.116],
      [house, -depth],
      [2.43, -1.132],
      [-1.668, 2.799],
      [-0.04, 2.82],
      [-2.688, 0.118],
      [2.665, 0.116],
    ]) {
      expect(grid.positionOpen(p(u, d)), [u, d].join(',')).toBe(false);
    }
  }
  for (const u of [door, house]) {
    const level = (d: number) => {
      const a = p(u, d);
      return fittedFrontSteps(a.x, a.z);
    };
    expect(level(0.69)).toBeUndefined();
    expect(level(0.307)).toBeCloseTo(site.base + 0.196, 2);
    expect(level(0.043)).toBeCloseTo(site.base + 0.334, 2);
  }
  const rear = p(house, -1.728);
  expect(fittedFrontSteps(rear.x, rear.z)).toBeCloseTo(site.base + 0.334, 2);
});

it('opens only the ground-floor bay after loading the mesh, including the inner door and counter', async () => {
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
    visit.shop.position.y = site.base;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const frame = uRooms.value[old],
      size = uRoomSize.value[old];
    expect(frame.x).toBeCloseTo(site.x, 3);
    expect(frame.y).toBeCloseTo(site.z, 3);
    expect(size.x).toBeGreaterThan(house + 0.48);
    expect(size.x).toBeLessThan(right);
    expect(size.z - site.base).toBeGreaterThan(3.1);
    expect(size.z - site.base).toBeLessThan(3.6);
    expect(size.w).toBeGreaterThan(4.21);
    expect(size.w).toBeLessThan(4.6);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});
