import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { toX, toZ } from '../../../shared/geo.ts';
import { fittedFrontFixtures, frontPoint, nobelberg, nobelbergPavement } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { file, left, right, door, notice } = nobelberg;
const front = (u: number, d: number) => frontPoint(nobelberg, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('follows the GRB steps at number 4, suppresses overlapping shopfronts and keeps the original marker', async () => {
  for (const [u, d, lon, lat] of [
    [-13.54, 4.01, 4.75827660, 50.92011505], [-5.87, 4.08, 4.75823638, 50.92017909],
    [-5.87, 0.52, 4.75818959, 50.92016704], [left, 0.01, 4.75816460, 50.92019359],
    [right, -0.01, 4.75813805, 50.92023431], [2.92, 0.59, 4.75814328, 50.92024044],
    [2.91, -3.52, 4.75808938, 50.92022640], [6.51, -3.53, 4.75806986, 50.92025632],
    [6.49, -9.47, 4.75799191, 50.92023601], [11.21, -9.40, 4.75796742, 50.92027555],
  ]) {
    const p = front(u, d);
    expect(Math.hypot(p.x - toX(lon), p.z - toZ(lat))).toBeLessThan(0.012);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([name]) => name === 'Frituur J&S')).toEqual([
      ['Frituur J&S', 'Nobelberg', 'fast_food', nobelberg.x, nobelberg.z, nobelberg.yaw, right - left],
    ]);
    const corners = [[-13.54, 4.01], [-5.87, 4.08], [-5.87, 0.52], [left, 0.61], [left, 0.01], [right, -0.01],
      [right, 0.59], [2.92, 0.59], [2.91, -3.52], [6.51, -3.53], [6.49, -9.47], [11.21, -9.4], [11.22, -13.47]];
    for (let i = 1; i < corners.length; i++) {
      const [a, b] = corners[i - 1], [c, d] = corners[i];
      for (let j = 0; j <= 100; j++) {
        const p = front(a + (c - a) * j / 100, b + (d - b) * j / 100);
        expect(hasDisplay(p.x, p.z)).toBe(true);
      }
    }
    for (const p of [front(-14.67, 4), front(8.028, -5.42), front(0, 2.163)]) expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('gives both shops the same entrance, with a separate office door and a recessed window on the return', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [29.84, 9.683, 28.373],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Blade', 'Brick', 'Coolers', 'Door', 'Flowers', 'Forecourt', 'Frames', 'Front', 'Hall',
      'Night', 'Notice', 'Office', 'Racks', 'Return', 'Roof', 'Screen', 'Stone', 'Tile',
    ].map((k) => ['Nobelberg_' + k, 1])),
  });
  const bounds = (name: string) => new Box3().setFromObject(scene.getObjectByName('Nobelberg_' + name)!, true);
  expect(bounds('Front').max.x).toBeCloseTo(2.92, 3);
  expect(bounds('Notice').max.x).toBeLessThan(right);
  expect(bounds('Notice').min.x).toBeGreaterThan(left);
  expect(bounds('Return').max.x).toBeGreaterThan(6.5);
  expect(bounds('Blade').max.z).toBeCloseTo(1.932, 3);
  expect(bounds('Tile').max.y).toBeGreaterThan(bounds('Front').max.y);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => { if (m instanceof Mesh) m.material = both; });
  const ray = (u: number, y: number) => new Raycaster(new Vector3(u, y, 11.925), new Vector3(0, 0, -1)).intersectObject(scene);
  for (const [u, y, part] of [
    [-1.2, 1.128, 'Door'], [-0.594, 3.151, 'Notice'], [-1.884, 3.197, 'Notice'], [-0.321, 4.899, 'Screen'],
    [notice, 1.481, 'Notice'], [1.547, 2.916, 'Front'], [1.113, 4.574, 'Screen'], [-4.773, 1.329, 'Screen'],
    [-4.873, 3.147, 'Night'], [-4.958, 3.856, 'Coolers'], [-9.442, 3.312, 'Office'], [2.791, 3.78, 'Blade'],
  ] as const) expect(ray(u, y)[0].object.name).toBe('Nobelberg_' + part);
  const glass = ray(-0.722, 1.56);
  expect(glass[0].object.name).toBe('Nobelberg_Screen');
  expect(glass[1].object.name).toBe('Nobelberg_Hall');
  expect(glass[0].point.z - glass[1].point.z).toBeGreaterThan(1.4);
  const side = (u: number, y: number, d: number) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(-1, 0, 0)).intersectObject(scene)[0];
  expect(side(-3.2, 1.23, 2.663).object.name).toBe('Nobelberg_Screen');
  expect(side(-3.2, 4.44, 1.551).object.name).toBe('Nobelberg_Screen');
  expect(side(12, 4.744, -2.046).object.name).toBe('Nobelberg_Screen');
  expect(side(12, 3.43, -4.702).object.name).toBe('Nobelberg_Return');
  expect(side(12, 1.1, -6.897).point.x).toBeCloseTo(5.72, 2);
  both.dispose();
});

it('masks the complete tile roof including the diagonal party wall only when both cuts fit', async () => {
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
    visit.shop.position.y = 28.2466;
    const reveal = () => { for (const update of openings) update(); };
    uRoomCount.value = uRooms.value.length - 1;
    reveal();
    expect(uRoomCount.value).toBe(uRooms.value.length - 1);
    uRoomCount.value = old;
    reveal();
    expect(uRoomCount.value).toBe(old + 2);
    const inside = (u: number, d: number, y: number) => {
      const p = front(u, d);
      return [old, old + 1].some((i) => {
        const f = uRooms.value[i], dims = uRoomSize.value[i];
        const dx = p.x - f.x, dz = p.z - f.y, depth = dx * f.z + dz * f.w;
        return y > dims.y && y < dims.z && depth > -dims.w && depth < 0.44 && Math.abs(dx * f.w - dz * f.z) < dims.x;
      });
    };
    for (const [u, d] of [[-13.55, 4], [-13.37, -5.04], [-5.87, 4.03], [-5.85, 0.52], [2.44, 0.53],
      [2.95, -3.51], [6.48, -3.56], [11.22, -9.39], [11.19, -13.45], [0.65, -13.43], [-4.47, -4.85]])
      expect(inside(u, d, 36.4375)).toBe(true);
    for (const [u, d] of [[-13.693, 3.9], [-13.497, -5.04], [3.217, -13.55], [11.593, -9.34]])
      expect(inside(u, d, 31.731)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('keeps the cycle path, office, rack and shared entrance accessible around the concrete posts', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let u = left; u < right; u += 0.047) expect(grid.positionOpen(front(u, 0.023))).toBe(false);
    for (const [u, d] of [...nobelberg.bollards, [-2.135, 0.487], [1.152, 0.396], [2.543, 0.459], [6.543, -4.782]])
      expect(grid.positionOpen(front(u, d))).toBe(false);
  }
  const recovered = (u: number, d: number) => {
    const p = front(u, d);
    return nobelbergPavement(p.x, p.z);
  };
  expect(recovered(door, 0.761)).toBe(true);
  for (const [u, d] of [[door, 0.607], [door, 2.78], [-5.92, 1.93], [1.356, 0.831], [3.442, 1.636]])
    expect(recovered(u, d)).toBe(false);
  const drive = (d: number, u: number) => front(u, d);
  const cycle = (u: number, offset: number) => front(u, 5.912 + offset * Math.hypot(1, 0.471) - 0.471 * u);
  for (const [at, a, b, start] of [
    [cycle, -14.861, -1.59, 0],
    [front, -12.753, -6.361, 6.248], [front, -5.052, 2.369, 1.387],
    [drive, 0.697, 3.612, -1.459], [drive, -7.914, 3.733, 9.338],
  ] as const) {
    for (let i = 0; i <= 48; i++) {
      const d = start + i * 0.025;
      expect(clearPath(nav, at(a, d), at(b, d), 0.021)).toBe(true);
      expect(clearPath(nav, at(b, d), at(a, d), 0.021)).toBe(true);
    }
  }
  const route = [
    front(-16.176, 12.64), front(-10.842, 10.317), front(-6.901, 8.126), front(-2.914, 9.237),
    front(0.467, 7.226), front(0.389, 3.925), front(-0.818, 2.728), front(-1.084, 1.968),
    front(-0.91, 0.867), front(-1.084, 1.968), front(-0.818, 2.728), front(-3.184, 3.421),
    front(0.097, 3.396), front(2.81, 3.539), front(5.916, 1.874), front(6.984, -0.018),
    front(10.215, -3.225), front(10.027, -6.919), front(14.381, -6.541), front(12.776, -1.262),
    front(8.524, 2.936), front(4.63, 2.826), front(0.689, 2.792), front(-1.11, 1.866),
  ];
  for (let i = 1; i < route.length; i++) expect(clearPath(nav, route[i - 1], route[i], 0.024)).toBe(true);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/4_4.bin.gz')))('grounds the sloping threshold and curved pavement', async () => {
  const { scene } = await model();
  scene.updateMatrixWorld(true);
  const ground = terrainMesh();
  const p = front(0, 1);
  const base = ground(p.x, p.z)!;
  expect(base).toBeCloseTo(28.24658, 4);
  for (const offset of [-0.477, 0, 0.477]) {
    for (const [name, u, d, rise] of [
      ['Forecourt', -2.821, 3.083, 0.032], ['Forecourt', -9.332, 7.752, 0.032],
      ['Forecourt', 9.876, -6.815, 0.032], ['Forecourt', 0.212, 6.897, 0.041],
      ['Door', door, 0.146, 0.097 + offset * 0.038],
    ] as const) {
      const q = front(u + offset, d);
      const hit = new Raycaster(new Vector3(u + offset, 1.06, d), new Vector3(0, -1, 0))
        .intersectObject(scene.getObjectByName('Nobelberg_' + name)!)[0];
      expect(hit.point.y + base - ground(q.x, q.z)!).toBeCloseTo(rise, 2);
    }
  }
});
