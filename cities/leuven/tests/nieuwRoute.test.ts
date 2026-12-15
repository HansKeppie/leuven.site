import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { toX, toZ } from '../../../shared/geo.ts';
import { fittedFrontFixtures, frontPoint, nieuwRoute, nijvelseCorner, nijvelsePavement } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { file, wall, corner, door, garage, shopLeft, shopRight, end } = nieuwRoute;
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');
const front = (u: number, d: number) => frontPoint(wall, u, d);

it('fits two GRB fronts and keeps the shop, garage and separate corner entrance free of generated overlays', async () => {
  for (const [point, lon, lat] of [
    [frontPoint(nijvelseCorner, -nijvelseCorner.width, 0), 4.64025982, 50.84231431],
    [front(corner, 0), 4.64030134, 50.84230938],
    [front(0, 0), 4.64039758, 50.84236801],
    [front(end, 0), 4.64047267, 50.84241376],
  ] as const) {
    expect(Math.hypot(point.x - toX(lon), point.z - toZ(lat))).toBeLessThan(0.012);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Nijvelsebaan')).toEqual([[
      'Frituur De Nieuw Route', 'Nijvelsebaan', 'fast_food',
      nieuwRoute.x, nieuwRoute.z, nieuwRoute.yaw, shopRight - shopLeft,
    ]]);
    for (const [site, a, b, d] of [
      [wall, corner, end, 0.11], [nijvelseCorner, -nijvelseCorner.width, 0, 0.06],
      [nieuwRoute, -15.06, -3.72, 1.25], [nieuwRoute, -3.71, 4.46, 0],
    ] as const) {
      for (let u = a; u < b; u += 0.098) {
        const p = frontPoint(site, u, d);
        expect(hasDisplay(p.x, p.z)).toBe(true);
      }
    }
    for (const p of [front(-13, -2.467), front(9.876, -0.07), front(-2.20, 2.63)])
      expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

// Undo the marker transform to inspect the model on the physical wall line.
function align(scene: import('three').Object3D) {
  const a = wall.yaw - nieuwRoute.yaw;
  scene.rotation.y = -a;
  scene.position.set(3.71 * Math.cos(a) - 0.03 * Math.sin(a), 0, 3.71 * Math.sin(a) + 0.03 * Math.cos(a));
  scene.updateMatrixWorld(true);
}

it('keeps the letters inside the panel, the round sign over the door and both upper bays above the glass', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [26.461, 9.923, 20.209],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Blade', 'Brick', 'BrickGable', 'Corner', 'Diagonal', 'DiagonalEnd', 'Door', 'Frames', 'Garage',
      'Garden', 'Glass', 'Pole', 'Print', 'Privet', 'Roof', 'Room', 'Screen', 'SideFrames', 'Sign', 'Steps', 'Tile', 'Wall',
    ].map((k) => ['NieuwRoute_' + k, 1])),
  });
  align(scene);
  const bounds = (name: string) => new Box3().setFromObject(scene.getObjectByName('NieuwRoute_' + name)!, true);
  expect(bounds('Wall').min.x).toBeCloseTo(corner, 3);
  expect(bounds('Wall').max.x).toBeCloseTo(end, 3);
  expect(bounds('Steps').getCenter(new Vector3()).x).toBeCloseTo(door, 3);
  expect(bounds('Sign').min.x).toBeCloseTo(nieuwRoute.sign - 1.564, 3);
  expect(bounds('Sign').max.x).toBeCloseTo(nieuwRoute.sign + 1.564, 3);
  expect(bounds('Blade').max.z).toBeCloseTo(1.224, 2);
  expect(bounds('Blade').min.y).toBeGreaterThan(3.2);
  expect(bounds('Blade').min.x).toBeGreaterThan(door - 0.57);
  expect(bounds('Blade').max.x).toBeLessThan(door + 0.57);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = both;
  });
  const ray = (u: number, y: number) => new Raycaster(new Vector3(u, y, 3), new Vector3(0, 0, -1)).intersectObject(scene);
  for (const [u, y, part] of [
    [door, 1.149, 'Screen'], [door, 1.732, 'Print'], [-3.319, 1.573, 'Door'], [garage, 1.44, 'Garage'],
    [door, 4.728, 'Glass'], [1.312, 4.381, 'Glass'], [-7.421, 1.38, 'Glass'], [7.529, 1.352, 'Pole'],
    [-4.432, 3.709, 'Blade'], [-0.317, 3.386, 'Sign'], [-2.708, 1.839, 'Screen'], [2.127, 1.481, 'Screen'],
  ] as const) expect(ray(u, y)[0].object.name).toBe('NieuwRoute_' + part);
  for (const u of [-1.472, 1.833]) {
    const hits = ray(u, 2.583);
    expect(hits[0].object.name).toBe('NieuwRoute_Screen');
    expect(hits[1].object.name).toBe('NieuwRoute_Room');
    expect(hits[0].point.z - hits[1].point.z).toBeGreaterThan(2.4);
  }
  both.dispose();
});

it('masks both tile roof ridges only after the two replacement roofs arrive', async () => {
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
    visit.shop.position.y = 42.869;
    const reveal = () => { for (const update of openings) update(); };
    uRoomCount.value = uRooms.value.length - 1;
    reveal();
    expect(uRoomCount.value).toBe(uRooms.value.length - 1);
    uRoomCount.value = old;
    reveal();
    expect(uRoomCount.value).toBe(old + 2);
    const inside = (u: number, d: number, y: number) => {
      const p = frontPoint(nieuwRoute, u, d);
      return [old, old + 1].some((i) => {
        const f = uRooms.value[i], dims = uRoomSize.value[i];
        const dx = p.x - f.x, dz = p.z - f.y, depth = dx * f.z + dz * f.w;
        return y > dims.y && y < dims.z && depth > -dims.w && depth < 0.44 && Math.abs(dx * f.w - dz * f.z) < dims.x;
      });
    };
    for (const [u, d, y] of [[-15.07, 1.26, 43.18], [-3.71, 1.25, 48.125], [-9.39, -18.48, 50.813],
      [-9.38, 1.3, 50.813], [4.464, 0, 48.563], [0.35, -13.8, 51.563], [0.39, -3.12, 51.563]])
      expect(inside(u, d, y)).toBe(true);
    for (const [u, d] of [[-15.14, 0], [4.55, -6.94], [0, -17.03], [-9, -18.62]])
      expect(inside(u, d, 48.125)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('recovers just the paved strip and leaves the garage, steps, garden and pole solid', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let u = corner; u <= end; u += 0.04) expect(grid.positionOpen(front(u, 0.109))).toBe(false);
    for (let u = -nijvelseCorner.width; u <= 0; u += 0.06)
      expect(grid.positionOpen(frontPoint(nijvelseCorner, u, 0.07))).toBe(false);
    for (const p of [front(door, 0.307), front(7.529, 1.845), front(10.2, 0.06), front(7.136, 0.291)])
      expect(grid.positionOpen(p)).toBe(false);
  }
  const recovered = (u: number, d: number) => {
    const p = front(u, d);
    return nijvelsePavement(p.x, p.z);
  };
  expect(recovered(door, 0.72)).toBe(true);
  for (const [u, d] of [[door, 0.66], [door, 2.39], [7.36, 1.077], [-9.44, 1.88], [garage, -0.46]])
    expect(recovered(u, d)).toBe(false);
  for (const [a, b, start] of [[-13.163, 12.673, 2.42], [-9.339, 6.916, 0.725]]) {
    for (let i = 0; i <= 48; i++) {
      const d = start + i * 0.025;
      expect(clearPath(nav, front(a, d), front(b, d), 0.021)).toBe(true);
      expect(clearPath(nav, front(b, d), front(a, d), 0.021)).toBe(true);
    }
  }
  for (let i = -20; i <= 20; i++) {
    const u = door + 0.027 * i;
    expect(clearPath(nav, front(u, 3.734), front(u, 0.72), 0.024)).toBe(true);
  }
  const route = [front(-16.314, 3.885), front(-11.823, 3.623), front(-8.413, 3.489), front(-1.523, 9.137),
    front(-1.482, 5.693), front(door, 2.933), front(-3.331, 2.387), front(-1.732, 2.21), front(-0.35, 3.462),
    front(1.742, 3.112), front(5.198, 3.348), front(12.673, 3.958), front(9.825, 5.193), front(2.056, 2.952),
    front(1.335, 1.174), front(door, 0.971), front(-7.176, 2.985), front(-13.163, 3.272)];
  for (let i = 1; i < route.length; i++) expect(clearPath(nav, route[i - 1], route[i], 0.024)).toBe(true);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/-5_-5.bin.gz')))('grounds the full width of both treads on Nijvelsebaan', async () => {
  const { scene } = await model();
  align(scene);
  const ground = terrainMesh();
  const p = frontPoint(nieuwRoute, 0, 1);
  const base = ground(p.x, p.z)!;
  expect(base).toBeCloseTo(42.869, 3);
  for (const offset of [-0.477, 0, 0.477]) {
    for (const [name, u, d, rise] of [
      ['Steps', door, 0.226, 0.134], ['Steps', door, 0.032, 0.274], ['Garage', garage, 0.112, 0.047],
    ] as const) {
      const q = front(u + offset, d);
      const hit = new Raycaster(new Vector3(u + offset, 0.547, d), new Vector3(0, -1, 0))
        .intersectObject(scene.getObjectByName('NieuwRoute_' + name)!)[0];
      expect(hit.point.y + base - ground(q.x, q.z)!).toBeCloseTo(rise, 2);
    }
  }
});
