import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { toX, toZ } from '../../../shared/geo.ts';
import { fittedFrontFixtures, frontPoint, halveShelter, tenHalve } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { file, left, right, garage, board } = tenHalve;
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');
const front = (u: number, d: number) => frontPoint(tenHalve, u, d);
const hut = (u: number, d: number) => frontPoint(halveShelter, u, d);

it('fits two distinct GRB footprints and keeps automatic doors away from the farm and vending bays', async () => {
  const { width, depth } = halveShelter;
  for (const [point, lon, lat] of [
    [front(left, 0.39), 4.68380614, 50.91724285],
    [front(right, 0.34), 4.68378624, 50.91732722],
    [hut(-width / 2, -depth), 4.68387944, 50.9171491],
    [hut(-width / 2, 0), 4.68392119, 50.91715357],
    [hut(width / 2, 0), 4.68390661, 50.91720804],
    [hut(width / 2, -depth), 4.68386485, 50.91720357],
  ] as const) {
    expect(Math.hypot(point.x - toX(lon), point.z - toZ(lat))).toBeLessThan(0.015);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Karrestraat')).toEqual([[
      'Hoeveslagerij Ten Halve', 'Karrestraat', 'farm', tenHalve.x, tenHalve.z, tenHalve.yaw, 2.566,
    ]]);
    for (let u = -5.98; u <= 4.43; u += 0.086) {
      for (const d of [0, 0.38]) {
        const p = front(u, d);
        expect(hasDisplay(p.x, p.z)).toBe(true);
      }
    }
    for (let d = -15.95; d < 0; d += 0.082) {
      for (const u of [-5.98, left, right, 4.434]) {
        const p = front(u, d);
        expect(hasDisplay(p.x, p.z)).toBe(true);
      }
    }
    for (let u = -width / 2; u < width / 2; u += 0.1) {
      const p = hut(u, 0);
      expect(hasDisplay(p.x, p.z)).toBe(true);
    }
    for (const p of [front(-7.108, -2.467), front(5.378, -2.84), front(0, 2.63), hut(0, 1.14)])
      expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('centres the sign on the garage and puts the machines under their own separate canopy', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [25.862, 8.513, 35.253],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Brick', 'Canopy', 'Footway', 'Forecourt', 'Frames', 'Freezer', 'Garage', 'House', 'Mail',
      'Notice', 'Potatoes', 'Privet', 'Produce', 'Roof', 'Screen', 'Side', 'Sign', 'Tile',
    ].map((k) => ['TenHalve_' + k, 1])),
  });
  const bounds = (name: string) => new Box3().setFromObject(scene.getObjectByName('TenHalve_' + name)!, true);
  expect(bounds('House').min.x).toBeCloseTo(left, 2);
  expect(bounds('House').max.x).toBeCloseTo(right, 2);
  expect(bounds('House').max.y).toBeCloseTo(bounds('Tile').min.y, 3);
  expect(bounds('Sign').getCenter(new Vector3()).x).toBeCloseTo(garage, 2);
  expect(bounds('Sign').min.y).toBeGreaterThan(2.43);
  expect(bounds('Sign').max.y).toBeLessThan(bounds('Tile').min.y);
  expect(bounds('Canopy').max.x).toBeLessThan(bounds('House').min.x - 4.76);
  expect(bounds('Notice').getCenter(new Vector3()).x).toBeCloseTo(board.u, 2);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = both;
  });
  const ray = (u: number, y: number) => new Raycaster(new Vector3(u, y, 11.925), new Vector3(0, 0, -1)).intersectObject(scene);
  for (const [u, y, part] of [
    [garage, 1.56, 'Garage'], [garage, 3.613, 'Sign'], [0.102, 4.213, 'Screen'], [2.127, 1.481, 'Screen'],
    [-14.418, 1.1, 'Freezer'], [-13.025, 1.158, 'Produce'], [-10.865, 1.139, 'Potatoes'],
    [-11.417, 2.38, 'Canopy'], [board.u, 1.21, 'Notice'], [-1.561, 0.717, 'Mail'],
  ] as const) expect(ray(u, y)[0].object.name).toBe('TenHalve_' + part);
  expect(ray(-14.418, 2.38)[0].point.z - ray(-14.418, 1.1)[0].point.z).toBeGreaterThan(2);
  both.dispose();
});

it('replaces the broad generated roof only after the farm loads and keeps the rear extension', async () => {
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
    visit.shop.position.y = 21.53;
    for (const update of openings) update();
    expect(uRoomCount.value).toBe(old + 1);
    const inside = (u: number, d: number, y: number) => {
      const p = front(u, d);
      const f = uRooms.value[old], dims = uRoomSize.value[old];
      const dx = p.x - f.x, dz = p.z - f.y, depth = dx * f.z + dz * f.w;
      return y > dims.y && y < dims.z && depth > -dims.w && depth < 0.44 && Math.abs(dx * f.w - dz * f.z) < dims.x;
    };
    for (const [u, d, y] of [[-5.98, -0.03, 21.53], [-6.01, -16.01, 25.438], [4.43, 0.02, 25.438], [-0.74, -7, 26.875]])
      expect(inside(u, d, y)).toBe(true);
    for (const [u, d] of [[-6.1, 0], [4.55, -6.94], [0, -16.11], [-13, 6.95]])
      expect(inside(u, d, 25.438)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('keeps the garage and machines solid with clear paths along the pavement, driveway and left aisle', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let u = left; u < right; u += 0.04) expect(grid.positionOpen(front(u, 0.338))).toBe(false);
    for (const p of [front(board.u, board.d), front(-1.561, 10.557), hut(-1.41, -2.048), hut(-2.31, -1.371),
      hut(-0.1, 0.02), hut(0.356, -1.814), hut(1.236, 0.046), hut(2.051, -0.448)])
      expect(grid.positionOpen(p)).toBe(false);
  }
  // Offset the second edge by the perpendicular width of the diagonal pavement.
  const street = (u: number, offset: number) => front(u, 11.26 + offset * Math.hypot(1, 0.511) - 0.511 * u);
  const drive = (d: number, u: number) => front(u, d);
  for (const [at, a, b, start] of [
    [street, -16.256, 17.356, 0], [front, -5.09, 4.382, 1.91],
    [hut, -3.015, 3.015, 0.59], [drive, -5, 9.53, -9.478],
  ] as const) {
    for (let i = 0; i <= 48; i++) {
      const d = start + i * 0.025;
      expect(clearPath(nav, at(a, d), at(b, d), 0.021)).toBe(true);
      expect(clearPath(nav, at(b, d), at(a, d), 0.021)).toBe(true);
    }
  }
  for (let i = -20; i <= 20; i++) {
    const u = -1.33 + 0.027 * i;
    expect(clearPath(nav, hut(u, 1.89), hut(u, -1.38), 0.024)).toBe(true);
  }
  const route = [
    front(-16.256, 20.371), front(-10.476, 16.939), front(-12.672, 11.838), front(-14.022, 8.845),
    hut(-1.33, -0.856), front(-14.022, 8.845),
    front(-11.336, 8.976), front(-8.147, 10.186), front(-7.594, 5.442), front(-7.429, 0.821),
    front(-4.047, 4.397), front(-1.123, 6.811), front(1.957, 4.239), front(-2.861, 6.336),
    front(-3.072, 11.662), front(1.830, 10.783), front(6.162, 8.776), front(12.304, 5.492),
    front(17.356, 3.356), front(6.172, 8.894), front(-3.186, 13.732), front(-14.175, 19.469),
  ];
  for (let i = 1; i < route.length; i++) expect(clearPath(nav, route[i - 1], route[i], 0.024)).toBe(true);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/-2_4.bin.gz')))('grounds the garage sill, vending platform and sloping drive', async () => {
  const { scene } = await model();
  scene.updateMatrixWorld(true);
  const ground = terrainMesh();
  const p = front(0, 1);
  const base = ground(p.x, p.z)!;
  expect(base).toBeCloseTo(21.53045, 4);
  for (const offset of [-0.477, 0, 0.477]) {
    for (const [name, u, d, rise] of [
      ['Footway', -11.115, 7.88, 0.032], ['Footway', -14.212, 6.31, 0.029], ['Footway', -11.173, 6.513, 0.042],
      ['Garage', garage, 0.44, 0.07], ['Forecourt', -7.879, -10.07, 0.021], ['Forecourt', -11.126, 12.338, 0.021],
    ] as const) {
      const q = front(u + offset, d);
      const hit = new Raycaster(new Vector3(u + offset, 0.547, d), new Vector3(0, -1, 0))
        .intersectObject(scene.getObjectByName('TenHalve_' + name)!)[0];
      expect(hit.point.y + base - ground(q.x, q.z)!).toBeCloseTo(rise, 2);
    }
  }
});
