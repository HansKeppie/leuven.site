import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Scene, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { marketWalls } from '../../../shared/groteMarkt.ts';
import { toX, toZ } from '../../../shared/geo.ts';
import { maHua, fittedFrontFixtures, frontPoint, hermansLocal, terEycken } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const front = (u: number, d: number) => frontPoint(terEycken, u, d);
const model = (file: string) => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('keeps the Eikstraat pins and reserves both entrances, the seven stone bays and their neighbours', async () => {
  // GRB OIDNs 2873579, 2873580, 2873581, 7483496, 5534767 and 2873637.
  // Check the addresses inside their plots and the footway at 10 too.
  for (const [u, d, lon, lat] of [
    [-11.68, 0.06, 4.70254734, 50.87862762], [-2.87, 0.07, 4.70242821, 50.87865194],
    [3, 0.07, 4.70234884, 50.87866815], [9.12, 0.07, 4.70226598, 50.87868506],
    [18.29, 0.81, 4.70214524, 50.87871669], [30.23, 1.78, 4.70198801, 50.87875788],
    [34.59, 2.75, 4.70193331, 50.87877816], [39.41, 3.27, 4.7018703, 50.87879592],
    [-0.15, -10.67, 4.70234457, 50.87856755], [32.42, -2.74, 4.7019386, 50.87872522],
    [4.25, 1.17, 4.70233671, 50.87868102],
  ]) {
    const p = front(u, d);
    expect(Math.hypot(p.x - toX(lon), p.z - toZ(lat))).toBeLessThan(0.015);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Eikstraat')).toEqual([
      ['Ter Eycken', 'Eikstraat', 'restaurant', terEycken.x, terEycken.z, terEycken.yaw, terEycken.right - terEycken.left],
      ['麻花小屋 Ma Hua', 'Eikstraat', 'restaurant', maHua.x, maHua.z, maHua.yaw, maHua.right - maHua.left],
    ]);
    for (const { edge } of [terEycken, maHua]) {
      for (let i = 1; i < edge.length; i++) {
        const [u, d] = edge[i - 1], [x, z] = edge[i];
        for (let j = 0; j <= 100; j++) {
          const p = front(u + (x - u) * j / 100, d + (z - d) * j / 100);
          expect(hasDisplay(p.x, p.z)).toBe(true);
        }
      }
    }
    for (const p of [front(0, 0), front(29.97, 1.66), front(34.56, 2.68)]) expect(hasDisplay(p.x, p.z)).toBe(true);
    for (const p of [front(-15.14, 0), front(5, 8), front(43.11, 3.59)]) expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('leaves room for Ma Hua and the blue doorway without moving the corner on Boekhandelstraat', async () => {
  const { scene } = await model('GroteMarkt');
  const corner = scene.getObjectByName('Hoekhuis')!;
  const local = hermansLocal(terEycken);
  const v = new Vector3();
  corner.updateMatrixWorld(true);
  for (const [part, near, far] of [
    ['BrickHoek', 39.405, 47.462], ['CornerTrim', 39.392, 47.934],
    ['GlassHoek', 39.996, 47.528], ['SlateHoek', 34.38, 47.702],
  ] as const) {
    const obj = corner.getObjectByName(part) as Mesh;
    const pos = obj.geometry.getAttribute('position');
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
      const p = frontPoint(marketWalls.Hoekhuis, v.x, v.z);
      const { u } = local(p.x, p.z);
      lo = Math.min(lo, u);
      hi = Math.max(hi, u);
    }
    expect(lo).toBeCloseTo(near, 3);
    expect(hi).toBeCloseTo(far, 3);
  }
});

it('hides the old brick strip only after the corner has loaded and preserves the far pavement', async () => {
  const { groteMarkt } = await import('../../../web/src/game/groteMarkt.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValueOnce(await model('GroteMarkt'));
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const square = groteMarkt(new Scene(), () => 28.63, () => {});
  try {
    square.update(99, 110, 0);
    expect(uRoomCount.value).toBe(old);
    await Promise.resolve();
    square.update(99, 110, 0);
    const f = uRooms.value[old + 1], dims = uRoomSize.value[old + 1];
    const inside = (u: number, d: number) => {
      const p = front(u, d);
      const dx = p.x - f.x, dz = p.z - f.y, depth = dx * f.z + dz * f.w;
      return depth > -dims.w && depth < 0.44 && Math.abs(dx * f.w - dz * f.z) < dims.x;
    };
    for (const [u, d] of [[40.72, 3.25], [43.78, 3.58], [46.85, 3.71]]) expect(inside(u, d)).toBe(true);
    for (const [u, d] of [[38.84, 3.23], [46.97, 1.24], [41.46, 7.17]]) expect(inside(u, d)).toBe(false);
    expect(dims.y).toBeLessThan(28.63);
    expect(dims.z).toBeGreaterThan(39.375);
    expect(dims.z).toBeLessThan(40);
    uRoomCount.value = uRooms.value.length;
    square.update(99, 110, 0);
    expect(uRoomCount.value).toBe(uRooms.value.length);
  } finally {
    square.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
});

it('matches both door recesses, the arch and the turned shop with its projecting sign', async () => {
  const { scene: pair } = await model(terEycken.file);
  const { scene: room } = await model(maHua.file);
  checkBlender(pair, {
    metres: [51.072, 15.195, 11.856],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Brick', 'BrickSide', 'Cycles', 'Doors', 'FineStone', 'Footway', 'Frames', 'Glass',
      'Iron', 'Roof', 'Slats', 'Upper',
    ].map(k => ['TerEycken_' + k, 1])),
  });
  checkBlender(room, {
    metres: [31.435, 13.256, 12.448],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Brick', 'BrickSide', 'Doors', 'FineStone', 'Frames', 'Glass', 'Iron', 'Led', 'Lime',
      'Menu', 'Roof', 'Room', 'ShopGlass', 'Sign', 'Upper', 'Utility',
    ].map(k => ['MaHua_' + k, 1])),
  });
  room.position.set(32.301679, -0.539996, 2.165367);
  room.rotation.y = maHua.yaw - terEycken.yaw;
  room.updateMatrixWorld(true);
  const blade = new Box3().setFromObject(room.getObjectByName('MaHua_Sign')!, true);
  expect(blade.min.y + 0.54).toBeCloseTo(2.68, 2);
  expect(blade.max.z).toBeCloseTo(3.687, 3);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  for (const model of [pair, room]) model.traverse((m) => { if (m instanceof Mesh) m.material = both; });
  for (const [u, y, depth, part] of [
    [-10.05, 1.173, -0.180, 'TerEycken_Doors'], [-6.456, 1.539, -0.075, 'TerEycken_Glass'],
    [-3.928, 1.356, -0.147, 'TerEycken_Doors'], [-2.113, 5.994, 0.067, 'TerEycken_Brick'],
    [-0.483, 1.57, -0.038, 'TerEycken_Upper'], [0.969, 1.692, 0.228, 'TerEycken_Iron'],
    [1.327, 2.664, 0.067, 'TerEycken_Brick'], [-0.51, 0.479, 0.175, 'TerEycken_Iron'],
    [2.671, 1.518, -0.676, 'TerEycken_Doors'], [2.143, 1.773, -0.599, 'TerEycken_Doors'],
    [3.823, 2.592, -0.676, 'TerEycken_Doors'], [3.722, 3.535, -0.608, 'TerEycken_Doors'],
    [5.616, 4.7, 0.067, 'TerEycken_Brick'], [6.741, 1.957, 0.083, 'TerEycken_Slats'],
    [6.822, 4.484, -0.075, 'TerEycken_Glass'], [7.643, 1.425, 0.022, 'TerEycken_Upper'],
    [9.511, 3.476, 1.014, 'MaHua_Led'], [10.822, 1.724, 0.066, 'MaHua_Glass'],
    [14.311, 2.336, 0.492, 'MaHua_FineStone'], [16.121, 2.734, 0.566, 'MaHua_Doors'],
    [18.884, 2.171, 0.843, 'MaHua_Upper'], [19.922, 2.165, 0.946, 'MaHua_FineStone'],
    [21.971, 2.216, 0.970, 'MaHua_Glass'], [25.526, 3.722, 1.567, 'MaHua_FineStone'],
    [26.369, 2.914, 1.580, 'MaHua_FineStone'], [28.366, 2.783, 1.430, 'MaHua_Doors'],
    [27.318, 5.773, 1.403, 'MaHua_Glass'], [29.115, 2.329, 1.491, 'MaHua_Doors'],
    [28.47, 3.97, 1.797, 'MaHua_Iron'], [27.115, 4.696, 1.529, 'MaHua_FineStone'],
    [31.513, 1.228, 1.934, 'MaHua_ShopGlass'], [31.28, 2.198, 1.884, 'MaHua_ShopGlass'],
    [32.612, 1.112, 2.327, 'MaHua_FineStone'], [33.224, 1.323, 1.729, 'MaHua_Doors'],
    [33.846, 0.601, 2.473, 'MaHua_Doors'], [34.131, 2.391, 3.036, 'MaHua_Sign'],
    [34.678, 0.243, 3.183, 'MaHua_Utility'], [35.522, 1.337, 2.708, 'MaHua_Glass'],
    [38.323, 1.493, 3.109, 'MaHua_Doors'],
  ] as const) {
    const ray = new Raycaster(new Vector3(u, y, 5.114), new Vector3(0, 0, -1));
    const [hit] = ray.intersectObjects([pair, room]);
    expect(hit.object.name).toBe(part);
    expect(hit.point.z).toBeCloseTo(depth, 3);
  }
  both.dispose();
});

it('clips the old tile under each loaded replacement without cutting the opposite wall or the corner', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValueOnce(await model(terEycken.file))
    .mockResolvedValueOnce(await model(maHua.file));
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const visits = [terEycken, maHua].map(({ file }) => fittedDisplay(file, openings));
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visits[0].shop.position.y = 29.278046;
    visits[1].shop.position.y = 28.73805;
    const reveal = () => { for (const update of openings) update(); };
    uRoomCount.value = uRooms.value.length;
    reveal();
    expect(uRoomCount.value).toBe(uRooms.value.length);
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
      [-11.66, 0.04], [-2.87, 0.03], [2.85, 0.03], [9.13, 0.17], [30.16, 1.66],
      [32.29, 2.16], [34.56, 2.68], [37.66, 2.92], [39.41, 3.27],
    ]) {
      expect(inside(u, d, 29.138)).toBe(true);
      expect(inside(u, d, 40.625)).toBe(true);
    }
    for (const [u, d] of [[-12.14, 0], [1.01, 5.37], [21.54, 6.01], [40.72, 3.25], [32.39, -9.34]])
      expect(inside(u, d, 29.638)).toBe(false);
  } finally {
    for (const visit of visits) visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('checks the sloping lane, both sets of bicycles, the gate steps and the entrance to number 2', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (const { edge } of [terEycken, maHua]) {
      for (let i = 1; i < edge.length; i++) {
        const [u, d] = edge[i - 1], [x, z] = edge[i];
        for (let j = 0; j <= 100; j++)
          expect(grid.positionOpen(front(u + (x - u) * j / 100, d + (z - d) * j / 100))).toBe(false);
      }
    }
    for (const [u, d] of [[-7.8, 0.717], [5.312, 1.461], [7.871, 0.642], [16.12, 1.124], [34.67, 2.973]])
      expect(grid.positionOpen(front(u, d))).toBe(false);
  }
  const check = (a: ReturnType<typeof front>, b: ReturnType<typeof front>) => {
    expect(clearPath(nav, a, b, 0.021)).toBe(true);
    expect(clearPath(nav, b, a, 0.021)).toBe(true);
  };
  for (let i = 0; i <= 30; i++) {
    const t = i / 30;
    check(front(-11.616, 2.22 + t * 1.81), front(9.741, 2.22 + t * 1.81));
    check(front(9.071, 1.22 + t * 1.82), front(30.312, 2.93 + t * 1.82));
    check(front(30.313, 2.84 + t * 1.37), front(39.311, 4.331 + t * 1.37));
    for (const u of [1.736, 3.392]) check(front(u + t * 0.94, 1.81), front(u + t * 0.94, 0.67));
    check(front(32.952 + t * 0.987, 4.28), front(32.952 + t * 0.987, 3.184));
  }
  const route = [
    front(-8.118, 3.331), front(-5.663, 2.271), front(-2.938, 1.832), front(-0.286, 1.761),
    front(1.135, 2.202), front(2.121, 1.756), front(3.794, 1.851), front(4.127, 2.517),
    front(6.133, 2.246), front(9.905, 2.607), front(14.634, 2.487), front(20.421, 3.112),
    front(24.378, 3.862), front(27.251, 3.812), front(29.813, 3.361), front(31.644, 3.691),
    front(33.374, 3.854), front(34.918, 4.141), front(37.473, 4.798), front(40.051, 5.18),
    front(43.16, 5.366), front(48.551, 5.694), front(49.462, 1.319), front(49.719, -4.789),
    front(49.859, -8.621), front(50.616, -2.224), front(50.241, 3.386), front(48.451, 5.721),
    front(42.019, 5.55), front(36.419, 5.36), front(32.149, 5.248), front(29.094, 4.959),
    front(23.879, 4.702), front(17.282, 4.321), front(10.815, 4.42), front(6.043, 4.349),
    front(2.975, 4.556), front(-1.165, 4.158), front(-5.215, 4.019),
  ];
  for (let i = 1; i < route.length; i++) check(route[i - 1], route[i]);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/0_-1.bin.gz')))('grounds the cobbles along the slope and the two independent model anchors', async () => {
  const { scene } = await model(terEycken.file);
  scene.updateMatrixWorld(true);
  const ground = terrainMesh();
  const p = front(0, 1), f = frontPoint(maHua, 0, 1);
  const base = ground(p.x, p.z)!;
  expect(base).toBeCloseTo(29.278046, 5);
  expect(ground(f.x, f.z)! - base).toBeCloseTo(-0.539996, 5);
  const down = new Vector3(0, -1, 0);
  const court = scene.getObjectByName('TerEycken_Footway')!;
  for (const [u, d] of [
    [-11.074, 0.832], [-8.673, 0.784], [-1.417, 0.785], [1.233, 0.683], [3.541, 0.758],
    [5.137, 0.234], [7.887, 1.137], [9.641, 1.451], [12.714, 1.799], [16.419, 1.598],
    [18.887, 1.724], [19.882, 1.723], [23.43, 2.052], [26.339, 2.527], [28.629, 2.328],
    [30.917, 2.671], [31.343, 2.69], [33.323, 3.128], [35.114, 3.318], [38.179, 3.451],
  ]) {
    const q = front(u, d);
    const [hit] = new Raycaster(new Vector3(u, 1.878, d), down).intersectObject(court);
    expect(hit, `Ground under ${u}, ${d}`).toBeDefined();
    const rise = hit.point.y + base - ground(q.x, q.z)!;
    expect(rise).toBeGreaterThan(0.018);
    expect(rise).toBeLessThan(0.042);
  }
});
