import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { toX, toZ } from '../../../shared/geo.ts';
import { blokkenNext, blokkenPavement, fittedFrontFixtures, frontPoint, gielis } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { file, left, right, door, second } = gielis;
const front = (u: number, d: number) => frontPoint(gielis, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('fits the two GRB bearings and the recessed wing without changing the branch on Brusselsestraat', async () => {
  for (const [site, u, d, lon, lat] of [
    [gielis, left, 0.05, 4.66906613, 50.84366624], [gielis, right, -0.28, 4.66900165, 50.8437537],
    [gielis, -9.51, -2.68, 4.66904867, 50.84362985], [gielis, -6.31, -2.69, 4.66903052, 50.84365623],
    [blokkenNext, 0, 0, 4.66899392, 50.84375334], [blokkenNext, blokkenNext.width, 0, 4.66883728, 50.84385408],
  ] as const) {
    const p = frontPoint(site, u, d);
    expect(Math.hypot(p.x - toX(lon), p.z - toZ(lat))).toBeLessThan(0.015);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([name]) => name === 'Bakkerij Gielis')).toEqual([
      ['Bakkerij Gielis', 'Blokkenstraat', 'bakery', gielis.x, gielis.z, gielis.yaw, Math.hypot(right - left, 0.33)],
      ['Bakkerij Gielis', 'Brusselsestraat', 'bakery', -346.34, -80.22, -0.167, 7.14],
    ]);
    const corners = [[-9.65, -9.71], [-9.51, -2.68], [-6.31, -2.69], [left, 0.05], [right, -0.28],
      [4.64, -0.8], [19.28, -6.51], [15.39, -16.14]];
    for (let i = 1; i < corners.length; i++) {
      const [a, b] = corners[i - 1], [c, d] = corners[i];
      for (let j = 0; j <= 100; j++) {
        const p = front(a + (c - a) * j / 100, b + (d - b) * j / 100);
        expect(hasDisplay(p.x, p.z)).toBe(true);
      }
    }
    for (const p of [front(-11.5, -2.671), front(-2.141, 2.163), front(9, -0.103)]) expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('sets the doors behind the boards and raises the lettering in front of the metal screen', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [32.822, 11.408, 38.155],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Boards', 'Bread', 'Brick', 'BrickSide', 'Dormers', 'Entrance', 'Footway', 'Forecourt', 'Garage', 'Logo',
      'NextRoof', 'Perforated', 'Rack', 'Rails', 'Rear', 'Reflection', 'Roof', 'Screen', 'Tile', 'Wing',
    ].map((k) => ['Gielis_' + k, 1])),
  });
  const bounds = (name: string) => new Box3().setFromObject(scene.getObjectByName('Gielis_' + name)!, true);
  expect(bounds('Logo').getSize(new Vector3()).y).toBeCloseTo(2.2, 2);
  expect(bounds('Bread').min.x).toBeGreaterThan(bounds('Logo').max.x);
  expect(bounds('Perforated').min.y).toBeCloseTo(bounds('Boards').max.y + 0.046, 3);
  expect(bounds('NextRoof').max.y).toBeLessThan(bounds('Tile').min.y);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => { if (m instanceof Mesh) m.material = both; });
  const ray = (u: number, y: number) => new Raycaster(new Vector3(u, y, 4.785), new Vector3(0, 0, -1)).intersectObject(scene);
  for (const [u, y, part, projection] of [
    [-5.104, 5.077, 'Logo', 0.162], [-1.117, 4.362, 'Bread', 0.113],
  ] as const) {
    const hits = ray(u, y);
    expect(hits[0].object.name).toBe('Gielis_' + part);
    expect(hits[2].object.name).toBe('Gielis_Perforated');
    expect(hits[0].point.z - hits[2].point.z).toBeCloseTo(projection, 3);
  }
  for (const [u, y, d] of [[-1.674, 1.522, -0.42], [3.308, 1.446, -0.569], [-4.477, 1.87, -0.093]]) {
    const [glass, reflection] = ray(u, y);
    expect(glass.object.name).toBe('Gielis_Screen');
    expect(glass.point.z).toBeCloseTo(d, 3);
    expect(reflection.object.name).toBe('Gielis_Reflection');
  }
  for (const [u, y, part] of [
    [-8, 1.57, 'Wing'], [-2.348, 2.351, 'Entrance'], [0.451, 1.892, 'Boards'], [4.182, 1, 'Rack'],
    [6.541, 1.258, 'Garage'], [15.562, 1.312, 'Garage'], [-0.142, 7.88, 'Tile'],
  ] as const) expect(ray(u, y)[0].object.name).toBe('Gielis_' + part);
  both.dispose();
});

it('removes both generated roofs while keeping the rear production hall', async () => {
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
    visit.shop.position.y = 46.741;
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

    for (const [u, d] of [[-9.54, -2.68], [-6.27, 0.01], [4.48, -0.28], [-9.63, -7.264]])
      expect(inside(u, d, 50.3125)).toBe(true);
    for (const [u, d] of [[4.62, -0.82], [19.24, -6.51], [6.68, -21.91], [15.35, -16.14]])
      expect(inside(u, d, 53.375)).toBe(true);
    for (const [u, d] of [[-9.65, -9.85], [3.88, -18.391], [-10.49, -4.43], [19.55, -6.7]])
      expect(inside(u, d, 50.3125)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('keeps both approaches and both entrances clear of posts and wheel stands', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let u = left; u < right; u += 0.047) expect(grid.positionOpen(front(u, -0.035 - (u - left) * 0.031))).toBe(false);
    for (const [u, d] of [[4.181, 0.358], [4.177, 3.416], [-6.696, 0.199], [-0.608, 0.349], [0.9, 0.32], [-8, -2.68]])
      expect(grid.positionOpen(front(u, d))).toBe(false);
    for (let u = 0; u < blokkenNext.width; u += 0.13) expect(grid.positionOpen(frontPoint(blokkenNext, u, 0))).toBe(false);
  }
  const recovered = (u: number, d: number) => {
    const p = front(u, d);
    return blokkenPavement(p.x, p.z);
  };
  for (const u of [door, second]) expect(recovered(u, 0.761)).toBe(true);
  for (const [u, d] of [[door, 0.607], [door, 2.87], [-6.1, 1.93], [0.6, 0.331], [4.36, 1.636]])
    expect(recovered(u, d)).toBe(false);
  const drive = (d: number, u: number) => front(u, d);
  for (const [at, a, b, start] of [
    [front, -5.783, 3.957, 1.239], [drive, 0.72, 3.669, door - 0.6], [drive, 0.72, 3.25, second - 0.6],
  ] as const) {
    for (let i = 0; i <= 48; i++) {
      const d = start + i * 0.025;
      expect(clearPath(nav, at(a, d), at(b, d), 0.021)).toBe(true);
      expect(clearPath(nav, at(b, d), at(a, d), 0.021)).toBe(true);
    }
  }
  const route = [
    front(-16.326, 16.383), front(-10.754, 10.245), front(-8.957, 4.791), front(-5.628, 3.425),
    front(-4.294, 6.996), front(-1.019, 8.836), front(0.319, 5.534), front(-1.726, 2.812),
    front(-1.792, 0.879), front(-1.726, 2.812), front(0.809, 2.915), front(2.694, 2.214),
    front(4.749, 2.772), front(7.451, 1.487), front(10.211, -0.048), front(13.875, -1.292),
    front(17.869, -3.135), front(12.384, 0.398), front(6.961, 3.547), front(5.214, 4.477),
    front(3.018, 4.447), front(2.821, 3.116), front(-1.765, 2.924),
  ];
  for (let i = 1; i < route.length; i++) expect(clearPath(nav, route[i - 1], route[i], 0.024)).toBe(true);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/-3_-5.bin.gz')))('grounds the sloping threshold and curved pavement', async () => {
  const { scene } = await model();
  scene.updateMatrixWorld(true);
  const ground = terrainMesh();
  const p = front(0, 1);
  const base = ground(p.x, p.z)!;
  expect(base).toBeCloseTo(46.74105, 4);
  for (const offset of [-0.477, 0, 0.477]) {
    for (const [name, u, d, rise] of [
      ['Forecourt', -6.521, 3.334, 0.026], ['Forecourt', -1.237, 3.254, 0.026],
      ['Forecourt', 3.255, 1.77, 0.026], ['Forecourt', 7.552, 0.24, 0.026],
      ['Entrance', door, -0.056, 0.089 + offset * 0.017],
      ['Entrance', second, -0.208, 0.107 + offset * 0.017],
    ] as const) {
      const q = front(u + offset, d);
      const hit = new Raycaster(new Vector3(u + offset, 1.06, d), new Vector3(0, -1, 0))
        .intersectObject(scene.getObjectByName('Gielis_' + name)!)[0];
      expect(hit.point.y + base - ground(q.x, q.z)!).toBeCloseTo(rise, 2);
    }
  }
});
