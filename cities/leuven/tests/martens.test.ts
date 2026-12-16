import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { toX, toZ } from '../../../shared/geo.ts';
import { fittedFrontFixtures, frontPoint, martens } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { file, left, right, gate, walls } = martens;
const front = (u: number, d: number) => frontPoint(martens, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('moves the snapshot off a party wall onto the street and reserves the setbacks', async () => {
  for (const [u, d, lon, lat] of [
    [left, 0, 4.71917854, 50.88422952], [-6.144, 0.01, 4.71910973, 50.88428092],
    [-6.146, -4.49, 4.71906101, 50.88425472], [5.947, -4.518, 4.71894948, 50.88433741],
    [6.007, -0.006, 4.71899779, 50.88436408], [right, 0, 4.71892767, 50.88441639],
    [-0.067, -14.241, 4.71889949, 50.88423963],
  ]) {
    const p = front(u, d);
    expect(Math.hypot(p.x - toX(lon), p.z - toZ(lat))).toBeLessThan(0.015);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([name]) => name === 'Atelier Lotte Martens')).toEqual([
      ['Atelier Lotte Martens', 'Paternosterstraat', 'clothes', martens.x, martens.z, martens.yaw, right - left],
    ]);
    for (let i = 1; i < walls.length; i++) {
      const [u, d] = walls[i - 1], [x, z] = walls[i];
      for (let j = 0; j <= 100; j++) {
        const p = front(u + (x - u) * j / 100, d + (z - d) * j / 100);
        expect(hasDisplay(p.x, p.z)).toBe(true);
      }
    }
    for (const p of [front(0, 0), front(-14.67, 0), front(14.68, 0), { x: 1289.39, z: -515.63 }])
      expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('opens only the left court bay and fits each dormer above its own gate', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [27.584, 8.255, 38.087],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Brick', 'Diagonal', 'Dormers', 'Forecourt', 'Gates', 'Passage', 'Privet', 'Returns', 'Seats', 'Tile', 'Trees',
    ].map((k) => ['Martens_' + k, 1])),
  });
  const bounds = (name: string) => new Box3().setFromObject(scene.getObjectByName('Martens_' + name)!, true);
  expect(bounds('Dormers').min.y).toBeGreaterThan(bounds('Gates').max.y);
  expect(bounds('Tile').max.y).toBeCloseTo(6.483, 3);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => { if (m instanceof Mesh) m.material = both; });
  for (const [u, y, d, part] of [
    [-11.211, 1.744, -0.102, 'Gates'], [-11.211, 2.658, -0.038, 'Gates'],
    [-6.527, 1.852, 0.099, 'Gates'], [-5.826, 1.951, -4.443, 'Passage'],
    [gate, 1.619, -16.598, 'Passage'], [-0.424, 0.84, -4.604, 'Gates'],
    [3.507, 2.189, -4.604, 'Gates'], [6.383, 1.33, 0.268, 'Gates'],
    [8.733, 1.211, -0.102, 'Gates'], [1.791, 3.456, -4.502, 'Brick'],
    [-3.687, 4.931, -4.892, 'Dormers'], [-0.315, 4.901, -4.892, 'Dormers'],
    [4.121, 4.95, -4.892, 'Dormers'], [1.523, 5.291, -6.249, 'Tile'],
  ] as const) {
    const [hit] = new Raycaster(new Vector3(u, y, 1.91), new Vector3(0, 0, -1)).intersectObject(scene);
    expect(hit.object.name).toBe('Martens_' + part);
    expect(hit.point.z).toBeCloseTo(d, 3);
  }
  for (const [x, y, d, part] of [[-6.018, 2.812, -2.35, 'Returns'], [6.007, 1.27, -1.13, 'Diagonal']] as const) {
    const [side] = new Raycaster(new Vector3(0, y, d), new Vector3(Math.sign(x), 0, 0)).intersectObject(scene);
    expect(side.object.name).toBe('Martens_' + part);
    expect(side.point.x).toBeCloseTo(x, 3);
  }
  both.dispose();
});

it('removes the old three-storey shell and roof while sparing the rear court and neighbours', async () => {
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
    visit.shop.position.y = 26.80254;
    const reveal = () => { for (const update of openings) update(); };
    uRoomCount.value = uRooms.value.length - 2;
    reveal();
    expect(uRoomCount.value).toBe(uRooms.value.length - 2);
    uRoomCount.value = old;
    reveal();
    expect(uRoomCount.value).toBe(old + 3);
    const inside = (u: number, d: number, y: number) => {
      const p = front(u, d);
      return [old, old + 1, old + 2].some((i) => {
        const f = uRooms.value[i], dims = uRoomSize.value[i];
        const dx = p.x - f.x, dz = p.z - f.y, depth = dx * f.z + dz * f.w;
        return y > dims.y && y < dims.z && depth > -dims.w && depth < 0.44 && Math.abs(dx * f.w - dz * f.z) < dims.x;
      });
    };
    for (const [u, d] of [
      ...walls, [-13.77, -30.38], [-5.83, -30.37], [-5.8, -17.46], [5.51, -17.45],
      [5.53, -30.23], [13.47, -30.21], [-6.14, 0.03], [5.9, -4.5],
    ]) {
      expect(inside(u, d, 26.43)).toBe(true);
      expect(inside(u, d, 36.3125)).toBe(true);
    }
    for (const [u, d] of [[-14.062, 0], [14.04, 0], [0, -17.7], [-8.84, -30.62], [9, -30.57], [0, 0.56]])
      expect(inside(u, d, 32.63)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('keeps the public footway and approach to the gate open around the street furniture', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let i = 1; i < walls.length; i++) {
      const [u, d] = walls[i - 1], [x, z] = walls[i];
      for (let j = 0; j <= 100; j++)
        expect(grid.positionOpen(front(u + (x - u) * j / 100, d + (z - d) * j / 100))).toBe(false);
    }
    for (const x of martens.trees) expect(grid.positionOpen(front(x, 3.39))).toBe(false);
    for (const [u, d] of [[-6.859, 0.557], [2.695, 3.289], [9.47, 3.443], [12.072, 3.393], [gate, -4.49]])
      expect(grid.positionOpen(front(u, d))).toBe(false);
  }
  const check = (a: ReturnType<typeof front>, b: ReturnType<typeof front>) => {
    expect(clearPath(nav, a, b, 0.021)).toBe(true);
    expect(clearPath(nav, b, a, 0.021)).toBe(true);
  };
  for (let i = 0; i <= 48; i++) {
    const o = 0.025 * i;
    check(front(-16.5, 1.425 + o), front(16.762, 1.425 + o));
    check(front(gate - 0.6 + o, 1.925), front(gate - 0.6 + o, -3.48));
    check(front(-14.451, 4.427 + o), front(14.883, 4.427 + o));
  }
  const route = [
    front(-21.825, 5.299), front(-16.517, 5.043), front(-13.611, 3.975), front(-11.592, 1.577),
    front(-8.762, 1.787), front(-5.293, 1.811), front(-3.602, -0.235), front(-4.626, -2.613),
    front(-3.878, -3.321), front(-1.671, -1.222), front(2.664, -1.935), front(4.732, 1.329),
    front(6.901, 1.442), front(10.47, 1.484), front(15.217, 1.752), front(17.551, 4.977),
    front(21.333, 6.633), front(14.035, 6.744), front(8.632, 6.119), front(4.477, 5.584),
    front(-0.652, 6.936), front(-4.127, 5.473), front(-8.061, 6.442),
  ];
  for (let i = 1; i < route.length; i++) check(route[i - 1], route[i]);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/1_0.bin.gz')))('grounds the clinker and threshold on the slope', async () => {
  const { scene } = await model();
  scene.updateMatrixWorld(true);
  const ground = terrainMesh();
  const p = front(0, 1);
  const base = ground(p.x, p.z)!;
  expect(base).toBeCloseTo(26.80254, 4);
  for (const [u, d] of [
    [-12.936, 0.143], [-10.266, 2.657], [0.638, -2.35], [-4.287, -4.331],
    [-1, -1.607], [1.451, -4.284], [6.94, 1.03], [11.552, 0.146], [-4.94, 3.633],
  ]) {
    const q = front(u, d);
    const hit = new Raycaster(new Vector3(u, 1.06, d), new Vector3(0, -1, 0))
      .intersectObject(scene.getObjectByName('Martens_Forecourt')!)[0];
    const rise = hit.point.y + base - ground(q.x, q.z)!;
    expect(rise).toBeGreaterThan(0.021);
    expect(rise).toBeLessThan(0.042);
  }
});
