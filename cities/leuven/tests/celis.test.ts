import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { celis as site, celisLocal, fittedFrontFixtures, frontPoint } from '../../../shared/fittedFronts.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer, '');
const p = (u: number, d = 0) => frontPoint(site, u, d);
const { door, left, right, wing, end } = site;

it('fits the L at number 45, including the gable that used to span the courtyard', async () => {
  for (const [u, d, x, z] of [
    [left, 0, 196.5, -1856.875],
    [right, 0, 186.3125, -1858.875],
    [4.61, wing, 187.5, -1864.3125],
    [end, 5.52, 181.3125, -1865.5],
  ]) {
    const corner = p(u, d);
    expect(Math.hypot(corner.x - x, corner.z - z)).toBeLessThan(0.026);
    expect(celisLocal(x, z).u).toBeCloseTo(u, 1);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Pastoor Legrandstraat')).toEqual([
      ['Fietsen Celis', 'Pastoor Legrandstraat', 'bicycle', site.x, site.z, site.yaw, 8.8],
    ]);
    for (const [u, d] of [
      [left, 0],
      [door, 0],
      [right, 0],
      [right, 2.4],
      [right, wing],
      [end, 5.52],
      [2.65, 4.35],
      [-4.46, 4.48],
    ]) {
      const { x, z } = p(u, d);
      expect(hasDisplay(x, z)).toBe(true);
    }
    for (const [u, d] of [
      [left - 1, 0],
      [end + 1, wing],
      [door, 7.88],
    ]) {
      const { x, z } = p(u, d);
      expect(hasDisplay(x, z)).toBe(false);
    }
  } finally {
    vi.unstubAllGlobals();
  }
});

it('keeps three paired openings, the blue sign, the arched door and the deep side gate', async () => {
  const { scene } = await model();
  const parts = [
    'Arcade',
    'Brick',
    'Cycles',
    'Door',
    'Frames',
    'Glass',
    'Lace',
    'Led',
    'Letters',
    'Paving',
    'Planting',
    'Roof',
    'Screen',
    'Showroom',
    'Tile',
  ];
  checkBlender(scene, {
    metres: [16.582, 9.543, 14.317],
    tolerance: 0.011,
    parts: Object.fromEntries(parts.map((k) => [site.file + '_' + k, 1])),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const ray = (u: number, y: number, d = 0.454) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(0, 0, -1)).intersectObject(scene);
  const front = (u: number, y: number) => ray(u, y)[0];
  const printed = (x: number, y: number) =>
    Array.from({ length: 80 }, (_, i) => front(x + 0.004 * (i - 40), y).object.name).filter(
      (n) => n === 'Celis_Letters',
    ).length;
  expect(printed(-1.087, 2.109)).toBeGreaterThan(12);
  expect(printed(0.077, 2.249)).toBeGreaterThan(13);
  expect(printed(1.344, 1.76)).toBeGreaterThan(3);
  expect(front(door, 0.681).object.name).toBe('Celis_Door');
  expect(front(door, 1.744).object.name).toBe('Celis_Screen');
  expect(front(door + 0.076, 2.624).object.name).toBe('Celis_Screen');
  expect(front(door, 2.935).object.name).toBe('Celis_Door');
  for (const u of [-2.371, 0.077, 4.034]) {
    expect(front(u, 1.778).object.name).toBe('Celis_Screen');
    expect(front(u, 1.778).point.z).toBeLessThan(-0.06);
    expect(front(u, 1.023).object.name).toBe('Celis_Frames');
    expect(front(u - 0.253, 4.345).object.name).toBe('Celis_Glass');
    expect(front(u, 4.728).object.name).toBe('Celis_Lace');
    expect(front(u, 5.65).object.name).toBe('Celis_Brick');
  }
  const gate = new Raycaster(new Vector3(3.622, 2.094, 1.726), new Vector3(1, 0, 0)).intersectObject(scene)[0];
  expect(gate.object.name).toBe('Celis_Frames');
  expect(gate.point.x - right).toBeGreaterThan(0.38);
});

it('leaves 1.2 m past the bed and 1.5 m from the pavement between the parked bikes to the doorstep', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    expect(clearPath(grid, { x: 191.72, z: -1861.89 }, p(door, 0.803), 0.023)).toBe(true);
    for (let i = 0; i <= 24; i++) {
      const d = i * 0.05;
      expect(clearPath(grid, p(-5.7, 6.415 + d), p(3.2, 7.144 + d), 0.025)).toBe(true);
      expect(clearPath(grid, p(3.2, 7.144 + d), p(9.767, 8.083 + d), 0.025)).toBe(true);
    }
    for (let i = 0; i <= 30; i++) {
      const u = 0.826 + i * 0.05;
      expect(clearPath(grid, p(u, 7.6), p(u, 0.77), 0.022)).toBe(true);
    }
    expect(clearPath(grid, p(-4.206, 1.219), p(door, 1.218), 0.025)).toBe(true);
    for (const [u, d] of [
      [door, 0.38],
      [0.077, 0],
      [right, 1.63],
      [8.938, wing],
      [4.83, 6.322],
      [-1.662, 2.955],
      [-1.308, 3.78],
      [-0.742, 5.234],
      [3.092, 1.497],
      [4.219, 3.514],
    ]) {
      expect(grid.positionOpen(p(u, d)), [u, d].join(',')).toBe(false);
    }
  }
});

it('opens both generated roof ends after loading the replacement and preserves the rear building', async () => {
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
    visit.shop.position.y = 22.838;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const frame = uRooms.value[old],
      size = uRoomSize.value[old];
    const inside = (u: number, d: number) => {
      const { x, z } = p(u, d);
      const depth = (x - frame.x) * frame.z + (z - frame.y) * frame.w;
      return Math.abs((x - frame.x) * frame.w - (z - frame.y) * frame.z) < size.x && depth < 0.44 && depth > -size.w;
    };
    for (const [u, d] of [
      [left, 0],
      [end, 5.52],
      [4.61, wing],
      [2.65, 4.35],
      [-4.46, 4.48],
      [9.7, 4.23],
    ])
      expect(inside(u, d)).toBe(true);
    for (const [u, d] of [
      [-7.06, 4.55],
      [10.95, 8.63],
      [0.23, -9.76],
    ])
      expect(inside(u, d)).toBe(false);
    expect(size.z).toBeGreaterThan(29.5);
    expect(size.z).toBeLessThan(29.6);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});
