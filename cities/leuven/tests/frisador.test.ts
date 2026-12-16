import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { toX, toZ } from '../../../shared/geo.ts';
import { fittedFrontFixtures, frontPoint, frisador } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { file } = frisador;
const front = (u: number, d: number) => frontPoint(frisador, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('locates the salon at 28 and covers both sides and the recessed house at 26', async () => {
  // GRB 7713173 and 7713175, address 696909, WGO 5463123 and WPI 230906.
  for (const [u, d, lon, lat] of [
    [-3.47, -8.77, 4.6295919, 50.8612397], [-3.13, 0.52, 4.62971432, 50.86127112],
    [-3.11, 1.12, 4.62972213, 50.86127313], [5.86, 0.86, 4.62967504, 50.8613481],
    [5.63, -8.45, 4.62955187, 50.86131751], [1.18, -3.14, 4.62964439, 50.86129628],
    [8.17, -8.69, 4.62953635, 50.86133822], [15.41, -8.76, 4.62950023, 50.86139918],
    [-3.67, 2.11, 4.62973806, 50.86127146], [1.57, 3.22, 4.62972742, 50.8613191],
    [6.55, 4.33, 4.62971803, 50.86136457], [-9.01, 6.64, 4.62982459, 50.86124031],
  ]) {
    const p = front(u, d);
    expect(Math.hypot(p.x - toX(lon), p.z - toZ(lat))).toBeLessThan(0.015);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([name]) => name === 'Frisador')).toEqual([
      ['Frisador', 'Kerkstraat', 'hairdresser', frisador.x, frisador.z, frisador.yaw, Math.hypot(8.97, 0.26)],
    ]);
    for (const edge of [frisador.edge, frisador.next]) {
      for (let i = 1; i < edge.length; i++) {
        const [u, d] = edge[i - 1], [x, z] = edge[i];
        for (let j = 0; j <= 100; j++) {
          const p = front(u + (x - u) * j / 100, d + (z - d) * j / 100);
          expect(hasDisplay(p.x, p.z)).toBe(true);
        }
      }
    }
    for (const p of [front(-6.191, 0), front(7.352, -0.02), front(2.813, 2.669), front(12.81, -6.75)])
      expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('fits the shutter, tied sign, sale board, brass knob and stone steps below the transom', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [25.16, 10.155, 21.735],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Brick', 'Doors', 'Fence', 'FineGravel', 'FineStone', 'Footway', 'Forecourt', 'Iron', 'Letters',
      'Lime', 'Roof', 'Sale', 'Screen', 'Topiary', 'Upper',
    ].map(k => ['Frisador_' + k, 1])),
  });
  const bounds = (name: string) => new Box3().setFromObject(scene.getObjectByName('Frisador_' + name)!, true);
  expect(bounds('Letters').min.x).toBeCloseTo(2.24, 3);
  expect(bounds('Letters').max.x).toBeCloseTo(3.511, 3);
  expect(bounds('Letters').max.y).toBeCloseTo(2.547, 3);
  expect(bounds('Sale').min.y).toBeCloseTo(2.969, 3);
  expect(bounds('Sale').max.z).toBeCloseTo(1.568, 3);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => { if (m instanceof Mesh) m.material = both; });
  for (const [u, y, depth, part] of [
    [-1.95, 2.184, 1.043, 'Upper'], [-1.814, 1.211, 0.914, 'Screen'], [-1.666, 2.926, 1.103, 'FineStone'],
    [-1.771, 4.549, 0.913, 'Screen'], [1.271, 1.477, 0.825, 'Screen'], [1.231, 3.376, 1.468, 'Sale'],
    [1.518, 4.186, 0.818, 'Screen'], [2.472, 2.223, 1.068, 'Letters'], [3.489, 1.654, 1.041, 'Letters'],
    [4.43, 0.107, 1.107, 'Doors'], [4.432, 1.231, 0.982, 'Doors'], [4.402, 2.534, 0.669, 'Doors'],
    [4.398, 4.699, 0.734, 'Screen'], [5.474, 0.959, 1.219, 'Doors'], [5.381, 0.248, 0.930, 'FineStone'],
    [10.187, 1.189, -8.816, 'Screen'], [13.318, 1.493, -8.851, 'Doors'],
  ] as const) {
    const ray = new Raycaster(new Vector3(u, y, 2.114), new Vector3(0, 0, -1));
    const [hit] = ray.intersectObject(scene);
    expect(hit.object.name).toBe('Frisador_' + part);
    expect(hit.point.z).toBeCloseTo(depth, 3);
  }
  both.dispose();
});

it('clips the old roofs only after loading both gables', async () => {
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
    visit.shop.position.y = 40.666756;
    const reveal = () => { for (const update of openings) update(); };
    uRoomCount.value = uRooms.value.length - 1;
    reveal();
    expect(uRoomCount.value).toBe(uRooms.value.length - 1);
    uRoomCount.value = old;
    reveal();
    expect(uRoomCount.value).toBe(old + 2);
    const inside = (u: number, d: number, y: number) => [old, old + 1].some(i => {
      const f = uRooms.value[i], dims = uRoomSize.value[i];
      const p = front(u, d);
      const dx = p.x - f.x, dz = p.z - f.y, depth = dx * f.z + dz * f.w;
      return y > dims.y && y < dims.z && depth > -dims.w && depth < 0.44 && Math.abs(dx * f.w - dz * f.z) < dims.x;
    });
    for (const [u, d] of [
      [-4.47, -8.54], [-4.45, -0.02], [5.69, -8.5], [5.71, 0.02], [5.73, -4.23],
      [7.09, -8.32], [14.59, -8.45], [14.47, -14.15], [6.97, -14.02],
    ]) {
      expect(inside(u, d, 40.331)).toBe(true);
      expect(inside(u, d, 47.625)).toBe(true);
    }
    for (const [u, d] of [[-9.42, -1.16], [-9.09, -12.48], [16, -3.75], [7, 0.002], [1, 8.29]])
      expect(inside(u, d, 42.976)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('keeps both approaches, the salon entrance and the full drive clear', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (const edge of [frisador.edge, frisador.next]) {
      for (let i = 1; i < edge.length; i++) {
        const [u, d] = edge[i - 1], [x, z] = edge[i];
        for (let j = 0; j <= 100; j++)
          expect(grid.positionOpen(front(u + (x - u) * j / 100, d + (z - d) * j / 100))).toBe(false);
      }
    }
    for (const [u, d] of [
      [-9.01, 6.64], [-7.121, -0.031], [4.42, 1.28], [5.503, 1.127], [14.4, -4.273], [13.316, -8.481],
    ]) expect(grid.positionOpen(front(u, d))).toBe(false);
  }
  const check = (a: ReturnType<typeof front>, b: ReturnType<typeof front>) => {
    expect(clearPath(nav, a, b, 0.021)).toBe(true);
    expect(clearPath(nav, b, a, 0.021)).toBe(true);
  };
  for (let i = 0; i <= 48; i++) {
    const o = 0.025 * i;
    check(front(-8.118, 0.392 + o / 2), front(-3.17, 1.571 + o / 2));
    check(front(-3.17, 1.571 + o / 2), front(1.57, 2.267 + o / 2));
    check(front(1.57, 2.029 + o * 0.9), front(8.83, 3.504 + o * 0.9));
    check(front(4.012 + o * 0.75, 4.098), front(4.012 + o * 0.75, 1.831));
    check(front(2.491 + o * 0.75, 4.229), front(2.491 + o * 0.75, 1.672));
    check(front(7.017 + o, 5.311), front(7.017 + o, -7.631));
    check(front(12.479 + o * 0.9, 7.121), front(12.479 + o * 0.9, -7.72));
  }
  const route = [
    front(-14.721, 1.166), front(-10.607, 1.412), front(-6.944, 1.879), front(-4.171, 2.071),
    front(-1.963, 2.839), front(0.144, 3.179), front(1.521, 3.291), front(2.716, 3.534),
    front(2.897, 2.189), front(2.716, 3.534), front(4.427, 3.678), front(5.832, 2.857),
    front(7.422, 2.991), front(8.296, -0.312), front(9.986, 3.682), front(12.574, 7.725),
    front(8.133, 7.289), front(4.752, 7.583), front(1.802, 6.876), front(-1.461, 6.071),
    front(-4.201, 5.914), front(-8.065, 4.962),
  ];
  for (let i = 1; i < route.length; i++) check(route[i - 1], route[i]);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/-5_-3.bin.gz')))('grounds the uphill path, seam and drive', async () => {
  const { scene } = await model();
  scene.updateMatrixWorld(true);
  const ground = terrainMesh();
  const p = front(0, 1);
  const base = ground(p.x, p.z)!;
  expect(base).toBeCloseTo(40.666756, 4);
  const faces = ['Footway', 'Forecourt', 'FineGravel'].map(name => scene.getObjectByName('Frisador_' + name)!);
  for (const [u, d] of [
    [-8.151, 0.321], [-4.831, 1.284], [-2.867, 2.106], [-0.037, 1.506], [0.333, 2.058],
    [2.053, 2.886], [3.115, 1.421], [4.564, 1.718], [5.134, 3.631], [6.326, 2.121],
    [6.861, 0.162], [7.332, -3.596], [9.853, -5.641], [11.523, 1.341], [12.723, 4.663], [13.551, -6.461],
  ]) {
    const q = front(u, d);
    const [hit] = new Raycaster(new Vector3(u, 1.283, d), new Vector3(0, -1, 0)).intersectObjects(faces);
    expect(hit, `Ground under ${u}, ${d}`).toBeDefined();
    const rise = hit.point.y + base - ground(q.x, q.z)!;
    expect(rise).toBeGreaterThan(0.037);
    expect(rise).toBeLessThan(0.065);
  }
});
