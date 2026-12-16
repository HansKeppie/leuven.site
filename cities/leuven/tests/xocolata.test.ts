import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { toX, toZ } from '../../../shared/geo.ts';
import { fittedFrontFixtures, frontPoint, xocolata } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { file, edge } = xocolata;
const front = (u: number, d: number) => frontPoint(xocolata, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('spans both new plots and keeps one tenant clear of the former counter at 25', async () => {
  // GRB 7333069, 7333068, 5755025, address 30212558 and WGO 661995.
  for (const [u, d, lon, lat] of [
    [-3.95, -9.37, 4.63420676, 50.87051475], [-3.97, 0.04, 4.63433914, 50.87050244],
    [4.23, 0.06, 4.63435609, 50.8705754], [4.23, -9.41, 4.63422295, 50.87058756],
    [12.48, 0.08, 4.63437312, 50.87064871], [12.23, -9.44, 4.6342388, 50.87065875],
    [27.54, 0.04, 4.63440331, 50.87078277], [25.78, -9.39, 4.63426704, 50.87077928],
    [2.49, -2.18, 4.6343211, 50.87056276], [-3.32, 5.11, 4.63441168, 50.87050169],
    [2.37, 5.74, 4.63443218, 50.8705515], [12.31, 6.39, 4.63446161, 50.87063913],
  ]) {
    const p = front(u, d);
    expect(Math.hypot(p.x - toX(lon), p.z - toZ(lat))).toBeLessThan(0.015);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([name]) => name === 'Xocolata')).toEqual([
      ['Xocolata', 'Weygenstraat', 'chocolate', xocolata.x, xocolata.z, xocolata.yaw, xocolata.right - xocolata.left],
    ]);
    for (let i = 1; i < edge.length; i++) {
      const [u, d] = edge[i - 1], [x, z] = edge[i];
      for (let j = 0; j <= 100; j++) {
        const a = u + (x - u) * j / 100;
        const p = front(a, d + (z - d) * j / 100);
        expect(hasDisplay(p.x, p.z)).toBe(true);
      }
    }
    for (const p of [front(-6.191, 0), front(28.551, 0), front(4.274, -2.332), front(3.094, 1.172)])
      expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('fits the return, glass entrance, shade, guarded windows and stepped solar field', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [37.481, 10.287, 17.148],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Benches', 'Brick', 'Doors', 'Footway', 'Forecourt', 'Garden', 'Interior', 'Letters', 'Pole',
      'Roof', 'Screen', 'Solar', 'Upper',
    ].map(k => ['Xocolata_' + k, 1])),
  });
  const bounds = (name: string) => new Box3().setFromObject(scene.getObjectByName('Xocolata_' + name)!, true);
  expect(bounds('Letters').max.z).toBeCloseTo(3.994, 3);
  expect(bounds('Letters').max.y).toBeCloseTo(2.241, 3);
  expect(bounds('Benches').max.x).toBeCloseTo(6.197, 3);
  expect(bounds('Solar').min.y).toBeCloseTo(6.386, 3);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => { if (m instanceof Mesh) m.material = both; });
  // From the drive the little attic opening must show through the brick gable.
  const gable = new Raycaster(new Vector3(-6, 7.21, -4.67), new Vector3(1, 0, 0));
  expect(gable.intersectObject(scene)[0].object.name).toBe('Xocolata_Screen');
  for (const [u, y, depth, part] of [
    [-3.18, 1.173, -0.085, 'Doors'], [-0.172, 1.11, -0.064, 'Screen'], [-0.253, 3.456, 0.085, 'Upper'],
    [0.2, 4.145, -0.057, 'Screen'], [2.927, 1.156, 0.057, 'Brick'], [6.891, 1.411, -0.047, 'Screen'],
    [7.407, 1.108, 0.151, 'Doors'], [8.744, 1.532, -0.042, 'Screen'], [8.693, 2.658, 0.302, 'Doors'],
    [11.634, 1.389, -0.049, 'Doors'], [12.35, 3.729, 0.22, 'Doors'], [13.991, 1.28, 0.009, 'Doors'],
    [18.272, 3.364, -0.042, 'Screen'], [21.392, 2.126, -0.01, 'Doors'],
  ] as const) {
    const ray = new Raycaster(new Vector3(u, y, 1.399), new Vector3(0, 0, -1));
    const [hit] = ray.intersectObject(scene);
    expect(hit.object.name).toBe('Xocolata_' + part);
    expect(hit.point.z).toBeCloseTo(depth, 3);
  }
  both.dispose();
});

it('clips the old roofs only after loading the complete row', async () => {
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
    visit.shop.position.y = 50.124973;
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
      [-4.1, 0.01], [0, -0.01], [4.11, 0.02], [8.22, -2.59], [12.32, -0.03],
      [12.29, -9.37], [17.39, -10.36], [24.65, -10.34], [27.54, -0.02],
    ]) {
      expect(inside(u, d, 50.002)).toBe(true);
      expect(inside(u, d, 59)).toBe(true);
    }
    for (const [u, d] of [[-4.302, 0.1], [4.13, -10.742], [27.792, -0.01], [-3.45, -19.47]])
      expect(inside(u, d, 52.076)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('keeps the pavement and all three door approaches clear of flags, hedges and benches', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let i = 1; i < edge.length; i++) {
      const [u, d] = edge[i - 1], [x, z] = edge[i];
      for (let j = 0; j <= 100; j++)
        expect(grid.positionOpen(front(u + (x - u) * j / 100, d + (z - d) * j / 100))).toBe(false);
    }
    for (const [u, d] of [
      ...xocolata.flags, [-9.6, 2.48], [-4.455, -8.44], [-4.455, -6.152], [-0.213, 2.441],
      [0.342, 2.025], [1.088, 0.641], [2.927, 0.562], [4.15, 0.631], [5.346, 0.558], [12.348, 3.998],
    ]) expect(grid.positionOpen(front(u, d))).toBe(false);
  }
  const check = (a: ReturnType<typeof front>, b: ReturnType<typeof front>) => {
    expect(clearPath(nav, a, b, 0.021)).toBe(true);
    expect(clearPath(nav, b, a, 0.021)).toBe(true);
  };
  for (let i = 0; i <= 48; i++) {
    const o = 0.025 * i;
    check(front(-8.118, 2.67 + o), front(-1.15, 3.61 + o));
    check(front(-1.15, 3.61 + o), front(12.56, 4.606 + o));
    check(front(12.56, 4.606 + o), front(20.981, 4.762 + o));
    check(front(6.546 + o * 0.75, 5.271), front(6.546 + o * 0.75, 0.723));
    check(front(-3.42 + o / 2, 4.229), front(-3.42 + o / 2, 0.794));
    check(front(11.203 + o * 0.45, 5.311), front(11.203 + o * 0.45, 0.825));
    check(front(-6.753 + o * 0.7, 3.531), front(-6.753 + o * 0.7, -8.932));
  }
  const route = [
    front(-14.18, 3.974), front(-10.411, 2.273), front(-7.594, 0.225), front(-6.793, -3.943),
    front(-7.791, -0.124), front(-8.345, 3.541), front(-4.913, 3.869), front(-3.016, 3.982),
    front(-0.49, 4.261), front(2.252, 4.694), front(5.842, 4.803), front(7.351, 2.792),
    front(7.06, 1.003), front(7.351, 2.792), front(9.262, 2.563), front(11.624, 2.025),
    front(11.717, 4.723), front(13.461, 4.878), front(18.007, 5.161), front(16.415, 10.232),
    front(12.267, 9.592), front(7.824, 11.614), front(3.393, 10.574), front(0.881, 8.13),
    front(-3.184, 9.662), front(-7.114, 9.831),
  ];
  for (let i = 1; i < route.length; i++) check(route[i - 1], route[i]);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/-5_-2.bin.gz')))('grounds the drive, terrace and footway', async () => {
  const { scene } = await model();
  scene.updateMatrixWorld(true);
  const ground = terrainMesh();
  const p = front(0, 1);
  const base = ground(p.x, p.z)!;
  expect(base).toBeCloseTo(50.124973, 4);
  for (const [u, d] of [
    [-8.151, 2.987], [-4.831, 3.832], [-2.867, 4.106], [0.333, 4.058], [2.053, 4.886],
    [6.326, 5.121], [12.128, 5.862], [17.954, 5.843], [23.654, 5.863],
    [-6.211, -5.621], [-5.641, 0.194], [-3.243, 0.583], [2.991, 2.646], [6.908, 0.801],
    [10.363, 2.621], [11.823, 0.522], [15.871, 1.608], [24.559, 2.315],
  ]) {
    const q = front(u, d);
    const [hit] = new Raycaster(new Vector3(u, 1.09, d), new Vector3(0, -1, 0))
      .intersectObjects(['Xocolata_Footway', 'Xocolata_Forecourt'].map(name => scene.getObjectByName(name)!));
    expect(hit, `Ground under ${u}, ${d}`).toBeDefined();
    const rise = hit.point.y + base - ground(q.x, q.z)!;
    expect(rise).toBeGreaterThan(0.039);
    expect(rise).toBeLessThan(0.051);
  }
});
