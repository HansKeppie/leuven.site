import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { toX, toZ } from '../../../shared/geo.ts';
import { fittedFrontFixtures, frontPoint, duigem } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { file, edge } = duigem;
const front = (u: number, d: number) => frontPoint(duigem, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('locates both Duigemstraat buildings and keeps the historic farm drive free of procedural displays', async () => {
  for (const [u, d, lon, lat] of [
    [-38.8, 1.93, 4.65190368, 50.90498714], [-10.1, 3.16, 4.65230739, 50.9050257],
    [-9.94, -0.51, 4.65229958, 50.90505838], [4.46, 0.03, 4.65250187, 50.9050785],
    [5.12, -8.43, 4.6524879, 50.90515425], [-12.52, -9.76, 4.65223831, 50.90513557],
    [-11.98, -18.15, 4.65222299, 50.9052105], [6.16, -18.43, 4.65247515, 50.90524426],
    [6.37, -40.44, 4.65241821, 50.90543879], [-23.44, -40.7, 4.65200173, 50.90538965],
  ]) {
    const p = front(u, d);
    expect(Math.hypot(p.x - toX(lon), p.z - toZ(lat))).toBeLessThan(0.015);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([name]) => name === 'Benny Fets')).toEqual([
      ['Benny Fets', 'Duigemstraat', 'farm', duigem.x, duigem.z, duigem.yaw, Math.hypot(14.4, 0.54)],
    ]);
    for (let i = 1; i < edge.length; i++) {
      const [u, d] = edge[i - 1], [x, z] = edge[i];
      for (let j = 0; j <= 100; j++) {
        const p = front(u + (x - u) * j / 100, d + (z - d) * j / 100);
        expect(hasDisplay(p.x, p.z)).toBe(true);
      }
    }
    for (const p of [front(-11, 0), front(-11.08, 3.93), front(3.91, -18.35), front(3.97, -39.4)])
      expect(hasDisplay(p.x, p.z)).toBe(true);
    for (const p of [front(0, -12.658), front(8.289, -18.54), front(-1.76, 4.838)])
      expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('fits two attic windows, a blind gable, the recessed gates and a freestanding produce sign', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [52.531, 8.583, 44.259],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Brick', 'Fences', 'Footway', 'Forecourt', 'Gutters', 'Plaque', 'Porch', 'Privet', 'Roof', 'Shed', 'Tile',
    ].map((k) => ['Duigem_' + k, 1])),
  });
  const bounds = (name: string) => new Box3().setFromObject(scene.getObjectByName('Duigem_' + name)!, true);
  expect(bounds('Tile').max.y).toBeCloseTo(7.246, 3);
  const plate = bounds('Plaque');
  expect(plate.min.z).toBeCloseTo(-13.119, 3);
  expect(plate.max.z).toBeCloseTo(-12.34, 3);
  expect(plate.max.y).toBeCloseTo(1.424, 3);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => { if (m instanceof Mesh) m.material = both; });
  // Look north from the lane, across both sides of the yard and west from the bend.
  for (const [u, y, d, direction, distance, part] of [
    [-7.811, 3.717, 2, -1, -0.53, 'Porch'], [-3.453, 0.952, 2, -1, -0.315, 'Porch'],
    [-3.383, 3.544, 2, -1, -0.353, 'Porch'], [-1.077, 1.321, 0.864, -1, -0.197, 'Porch'],
    [1.834, 1.847, 2, -1, -0.117, 'Porch'], [1.746, 0.195, 2, -1, 1.217, 'Fences'],
    [1.832, 4.876, 2, -1, -0.674, 'Tile'], [1.876, 1.656, -13, -1, -18.541, 'Shed'],
    [-3.017, 1.047, -13, -1, -18.559, 'Shed'], [0.287, 1.516, -13, -1, -18.413, 'Shed'],
    [0.663, 1.021, -13, -1, -18.308, 'Shed'], [5.143, 1.583, -12.732, -1, -18.524, 'Shed'],
    [-0.045, 1.656, -13, 1, -8.691, 'Porch'], [2.872, 1.457, -13, 1, -8.471, 'Porch'],
    [-2.866, 1.223, -13, 1, -8.958, 'Porch'], [0, 2.1, -13, 0, -12.198, 'Shed'],
    [9, 1.351, -7.739, 0, 5.304, 'Gutters'], [9, 3.43, -3.711, 0, 4.752, 'Brick'],
    [10, 1.324, -23.741, 0, 6.123, 'Shed'], [10, 1.283, -30.476, 0, 6.187, 'Shed'],
    [10, 3.774, -35.164, 0, 6.255, 'Shed'], [10, 1.182, -12.731, 0, 6.323, 'Plaque'],
  ] as const) {
    const ray = new Raycaster(new Vector3(u, y, d), new Vector3(direction === 0 ? -1 : 0, 0, direction));
    const [hit] = ray.intersectObject(scene);
    expect(hit.object.name).toBe('Duigem_' + part);
    expect(direction ? hit.point.z : hit.point.x).toBeCloseTo(distance, 3);
  }
  both.dispose();
});

it('clips both old farm roofs together and keeps the detached outbuilding', async () => {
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
    visit.shop.position.y = 29.35123;
    const reveal = () => { for (const update of openings) update(); };
    uRoomCount.value = uRooms.value.length - 1;
    reveal();
    expect(uRoomCount.value).toBe(uRooms.value.length - 1);
    uRoomCount.value = old;
    reveal();
    expect(uRoomCount.value).toBe(old + 2);
    const inside = (u: number, d: number, y: number) => [old, old + 1].some((i) => {
      const f = uRooms.value[i], dims = uRoomSize.value[i];
      const p = front(u, d);
      const dx = p.x - f.x, dz = p.z - f.y, depth = dx * f.z + dz * f.w;
      return y > dims.y && y < dims.z && depth > -dims.w && depth < 0.44 && Math.abs(dx * f.w - dz * f.z) < dims.x;
    });
    for (const [u, d] of [
      [-40.55, 3.21], [-40.16, -12.83], [-11.08, 3.93], [4.45, 0.03], [5.16, -8.49], [-14, -16.63],
      [3.91, -18.35], [3.98, -40.25], [-16.38, -40.34], [-16.45, -18.45], [-6.28, -18.37],
    ]) {
      expect(inside(u, d, 29.07)).toBe(true);
      expect(inside(u, d, 36.9375)).toBe(true);
    }
    for (const [u, d] of [[-23.11, -25.42], [-24.03, -32.16], [-37.39, -23.43], [6, -8.48]])
      expect(inside(u, d, 33.25)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('keeps the bend, the drive and the approach to the workshop open past both flower beds', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let i = 1; i < edge.length; i++) {
      const [u, d] = edge[i - 1], [x, z] = edge[i];
      for (let j = 0; j <= 100; j++)
        expect(grid.positionOpen(front(u + (x - u) * j / 100, d + (z - d) * j / 100))).toBe(false);
    }
    for (const [u, d] of [duigem.sign, [6.062, -13.074], [5.516, -15.177], [1.91, 1.01], [-3, 3.17], [5.1, -7.116]])
      expect(grid.positionOpen(front(u, d))).toBe(false);
  }
  const check = (a: ReturnType<typeof front>, b: ReturnType<typeof front>) => {
    expect(clearPath(nav, a, b, 0.021)).toBe(true);
    expect(clearPath(nav, b, a, 0.021)).toBe(true);
  };
  for (let i = 0; i <= 48; i++) {
    const o = 0.025 * i;
    check(front(5.52 + o, -0.352), front(6.093 + o, -8.178));
    check(front(7.62 + o, -13.343), front(8.353 + o, -30.544));
    check(front(-9.417, -11.728 + o), front(10.183, -11.728 + o));
    check(front(duigem.door - 0.6 + o, -10.674), front(duigem.door - 0.6 + o, -17.543));
  }
  const route = [
    front(-6.224, 18.671), front(-3.144, 13.647), front(-0.233, 9.221), front(1.961, 6.114),
    front(2.837, 3.931), front(4.782, 2.348), front(7.312, 2.268), front(7.762, -0.524),
    front(9.481, -4.183), front(10.646, -7.928), front(10.179, -10.125), front(8.742, -12.327),
    front(6.368, -11.362), front(3.231, -11.818), front(2.023, -14.483), front(0.332, -17.384),
    front(-3.976, -14.314), front(3.185, -11.837), front(6.082, -10.472), front(9.711, -11.197),
    front(11.183, -14.937), front(12.551, -18.721), front(13.955, -23.281), front(15.369, -27.668),
    front(14.634, -20.089), front(13.028, -14.138), front(11.983, -10.718), front(9.924, -4.768),
    front(7.387, -0.282), front(3.163, 5.436),
  ];
  for (let i = 1; i < route.length; i++) check(route[i - 1], route[i]);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/-4_2.bin.gz')))('grounds the brick and concrete aprons on the slope', async () => {
  const { scene } = await model();
  scene.updateMatrixWorld(true);
  const ground = terrainMesh();
  const p = front(0, 1);
  const base = ground(p.x, p.z)!;
  expect(base).toBeCloseTo(29.35123, 4);
  for (const [u, d] of [
    [-0.157, 1.328], [0.752, 2.344], [3.172, 0.856], [8.572, -11.278], [0.392, -17.421],
    [1.276, -9.434], [-2.704, -12.047], [-7.117, -10.318], [-10.182, -14.993],
    [6.582, -11.933], [7.176, -19.364], [7.292, -23.132], [8.751, -28.732],
    [8.378, -33.278], [9.377, -39.512],
  ]) {
    const q = front(u, d);
    const [hit] = new Raycaster(new Vector3(u, 1.06, d), new Vector3(0, -1, 0))
      .intersectObject(scene.getObjectByName(d < 0 ? 'Duigem_Forecourt' : 'Duigem_Footway')!);
    expect(hit, `Ground under ${u}, ${d}`).toBeDefined();
    const rise = hit.point.y + base - ground(q.x, q.z)!;
    expect(rise).toBeGreaterThan(0.022);
    expect(rise).toBeLessThan(0.037);
  }
});
