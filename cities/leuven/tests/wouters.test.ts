import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { toX, toZ } from '../../../shared/geo.ts';
import { crelanDD, fittedFrontFixtures, frontPoint, wilseleLevel } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const front = (u: number, d: number) => frontPoint(crelanDD, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'CrelanDD.glb')).buffer, '');

it('keeps the pin at 13B, turns the model along the pavement and reserves each face', async () => {
  // GRB 2904997, address 2492172, garage entry 393870, WGO 2709233
  // and 5370125, utility pole 877057. Test the crossing of the arc, too.
  for (const [u, d, lon, lat] of [
    [-16.38, -3.57, 4.70003915, 50.89409564], [-10.54, 2.19, 4.69993415, 50.89406373],
    [-9.02, 0.66, 4.69994736, 50.89404623], [-5.81, 0.64, 4.69993222, 50.89401901],
    [-3.74, -1.42, 4.69994986, 50.89399522], [-2.51, -0.3, 4.69992896, 50.89398822],
    [-1.52, 0.32, 4.69991598, 50.89398173], [0.32, -0.31, 4.6999155, 50.89396428],
    [2.12, -2.14, 4.69993136, 50.89394345], [6.51, -5.03, 4.69994897, 50.89389751],
    [-5.78, -6.49, 4.7000274, 50.89399715], [-17.47, 8.26, 4.69988625, 50.89414074],
    [-11.5, 8.2, 4.69985841, 50.89409006], [-11.19, 8.19, 4.69985696, 50.89408743],
    [11.79, 8.25, 4.69974596, 50.89389316], [5.73, 9.8, 4.69975429, 50.89394916],
    [6.22, 8.53, 4.69976895, 50.89394116],
  ]) {
    const p = front(u, d);
    expect(Math.hypot(p.x - toX(lon), p.z - toZ(lat))).toBeLessThan(0.015);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    const { x, z, yaw, right, left, wall } = crelanDD;
    expect(shops.filter(([name]) => name === 'Crelan D&D Wilsele')).toEqual([
      ['Crelan D&D Wilsele', 'Albert Woutersstraat', 'bank', x, z, yaw, right - left],
    ]);
    for (let i = 1; i < wall.length; i++) {
      const [u, d] = wall[i - 1], [a, b] = wall[i];
      for (let j = 0; j <= 30; j++) {
        const p = front(u + (a - u) * j / 30, d + (b - d) * j / 30);
        expect(hasDisplay(p.x, p.z)).toBe(true);
      }
    }
    for (const p of [front(-1.1, 0.36), front(0, 0)]) expect(hasDisplay(p.x, p.z)).toBe(true);
    for (const p of [front(-14, 5), front(0, 6), front(8, 3)]) expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('fits the garage and balcony, the angled windows, three glass facets, pull, fascia and pylon', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [70.082, 10.795, 26.936],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Brick', 'Doors', 'FineGravel', 'FineStone', 'Footway', 'Frames', 'Glass', 'Inside', 'Lawn',
      'Led', 'Lime', 'Rack', 'Roof', 'ShopGlass', 'Sign', 'Stone', 'Topiary',
    ].map(k => ['CrelanDD_' + k, 1])),
  });
  const panels = new Box3().setFromObject(scene.getObjectByName('CrelanDD_ShopGlass')!, true);
  expect(panels.max.x - panels.min.x).toBeCloseTo(2.803, 3);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse(m => { if (m instanceof Mesh) m.material = both; });
  for (const [u, y, d, part] of [
    [-15.657, 0.146, -0.674, 'Doors'], [-14.672, 1.235, 1.315, 'FineStone'],
    [-13.952, 3.535, -0.516, 'Glass'], [-9.438, 2.781, 0.99, 'Glass'],
    [-8.84, 2.827, 0.595, 'Glass'], [-7.073, 2.187, 0.526, 'Glass'],
    [-8.315, 5.21, 0.534, 'Glass'], [-7.235, 5.332, 0.527, 'Glass'],
    [-4.524, 5.438, -0.633, 'Glass'], [-4.629, 3.053, -0.872, 'Doors'],
    [-3.126, 5.183, -1.025, 'Glass'], [-2.176, 2.176, -0.112, 'ShopGlass'],
    [-1.174, 4.173, 0.465, 'Sign'], [-1.446, 2.74, 0.466, 'Doors'],
    [-1.011, 2.844, 0.296, 'Sign'], [-0.891, 2.159, 0.266, 'ShopGlass'],
    [-0.209, 2.414, 0.026, 'ShopGlass'], [0.79, 3.862, 0.047, 'Sign'],
    [1.867, 3.966, -1.672, 'Sign'], [2.442, 4.137, -1.939, 'Roof'],
    [3.548, 2.177, -1.846, 'Sign'], [5.412, 3.719, -4.249, 'Roof'],
    [6.218, 4.617, 8.635, 'Frames'], [8.4, 2.164, 7.416, 'Sign'], [9.622, 1.22, 7.76, 'Doors'],
  ] as const) {
    const [hit] = new Raycaster(new Vector3(u, y, 10.76), new Vector3(0, 0, -1)).intersectObject(scene);
    expect(hit.object.name, `${u}, ${y}`).toBe('CrelanDD_' + part);
    expect(hit.point.z).toBeCloseTo(d, 2);
  }
});

it('cuts away the complete old roof and garage floor only while the fitted model is loaded', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms, U } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValueOnce(await model());
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const display = fittedDisplay(crelanDD.file, openings);
  const garage = U.uWilseleDrive.value;
  try {
    expect(openings.size).toBe(0);
    expect(garage.w).toBe(0);
    await Promise.resolve();
    display.shop.position.y = crelanDD.base;
    const reveal = () => { for (const update of openings) update(); };
    uRoomCount.value = uRooms.value.length;
    reveal();
    expect(uRoomCount.value).toBe(uRooms.value.length);
    expect(garage.w).toBe(0);
    uRoomCount.value = old;
    reveal();
    expect(uRoomCount.value).toBe(old + 1);
    expect(garage.toArray()).toEqual([crelanDD.x, crelanDD.z, Math.sin(crelanDD.yaw), Math.cos(crelanDD.yaw)]);
    const inside = (u: number, d: number, y: number) => {
      const f = uRooms.value[old], dims = uRoomSize.value[old];
      const p = front(u, d);
      const dx = p.x - f.x, dz = p.z - f.y, depth = dx * f.z + dz * f.w;
      return y > dims.y && y < dims.z && depth > -dims.w && depth < 0.44 && Math.abs(dx * f.w - dz * f.z) < dims.x;
    };
    // The simplified tile includes a second roof face 3 m in front of the first.
    for (const [u, d] of [
      [-14.78, -3.8], [-8.22, 3.01], [-0.97, 1.2], [7.81, -4.87],
      [-3.63, 6.01], [6.84, -4.25], [-2.77, -14.02], [-13.18, -3.78],
    ]) {
      expect(inside(u, d, 40.375)).toBe(true);
      expect(inside(u, d, 49.938)).toBe(true);
    }
    for (const [u, d] of [[-25.18, -7.25], [0, 9.3], [8.41, -35.23], [12.73, -6.84]])
      expect(inside(u, d, 45.231)).toBe(false);
  } finally {
    display.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
  expect(garage.w).toBe(0);
});

it('walks the footway both ways, descends the drive and reaches the three separate thresholds', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (const edge of [crelanDD.wall, crelanDD.edge]) {
      for (let j = 1; j < edge.length; j++) {
        const [u, d] = edge[j - 1], [x, z] = edge[j];
        for (let k = 0; k <= 60; k++)
          expect(grid.positionOpen(front(u + (x - u) * k / 60, d + (z - d) * k / 60))).toBe(false);
      }
    }
    for (const [u, d] of [[-5.351, 1.204], [-3.297, -0.849], [6.261, 3.6], [8.4, 6.9], [9.62, 7.54], [6.22, 8.53]])
      expect(grid.positionOpen(front(u, d))).toBe(false);
  }
  const check = (a: ReturnType<typeof front>, b: ReturnType<typeof front>) => {
    expect(clearPath(nav, a, b, 0.019)).toBe(true);
    expect(clearPath(nav, b, a, 0.019)).toBe(true);
  };
  for (let i = 0; i <= 30; i++) {
    const t = i / 30;
    check(front(-21.29, 8.951 + t * 0.849), front(20.53, 8.951 + t * 0.849));
    check(front(-15.53 + t * 2.87, 9.324), front(-15.53 + t * 2.87, -0.115));
    check(front(-1.49 + t * 0.81, 5.34), front(-1.49 + t * 0.81, 0.928));
    check(front(-4.671 + t * 0.53, 6.065), front(-4.671 + t * 0.53, 1.678));
    check(front(1.403 + t * 0.583, 5.244), front(1.403 + t * 0.583, -0.562));
  }
  const route = [
    front(-21.29, 9.318), front(-14.352, 9.197), front(-14.449, 4.971), front(-14.517, 9.271),
    front(-10.271, 9.177), front(-6.247, 9.124), front(-1.217, 9.156), front(4.727, 9.371),
    front(5.889, 9.544), front(6.383, 9.464), front(9.793, 9.24), front(11.758, 6.928),
    front(8.352, 4.397), front(4.289, 4.011), front(1.449, 3.596), front(-1.174, 3.791),
    front(-1.094, 1.503), front(-1.174, 3.791), front(-2.483, 4.139), front(-5.914, 4.732),
    front(-2.428, 4.031), front(1.948, 3.991), front(4.637, 5.304), front(8.417, 5.063),
    front(11.582, 6.232), front(15.771, 7.301), front(20.527, 9.463), front(15.211, 9.631),
    front(9.698, 9.455), front(5.145, 9.458), front(-2.25, 9.276), front(-8.335, 9.277),
    front(-14.59, 9.187),
  ];
  for (let i = 1; i < route.length; i++) check(route[i - 1], route[i]);
});

it('keeps the pavement and the rest of the city at grade across both transitions', () => {
  const grade = (u: number, d: number) => {
    const p = front(u, d);
    return wilseleLevel(p.x, p.z, 45.034);
  };
  for (const u of [-15.24, -10.19, -1.04, 3, 12.62, 22]) {
    expect(grade(u, 8.201)).toBe(45.034);
    expect(grade(u, 8.199)).toBeCloseTo(45.034, 3);
    for (let j = 0; j < 80; j++)
      expect(Math.abs(grade(u, j / 10 + 0.1) - grade(u, j / 10))).toBeLessThan(0.03);
  }
  expect(grade(-1.07, 0.81)).toBeCloseTo(crelanDD.base + 1.285, 6);
  expect(grade(-14.63, 0.81)).toBeCloseTo(crelanDD.base - 1.06, 6);
  expect(grade(-21, 0)).toBe(45.034);
  expect(grade(0, -17)).toBe(45.034);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/-1_1.bin.gz')))('grounds the court, turf and both slopes on the terrain', async () => {
  const { scene } = await model();
  scene.updateMatrixWorld(true);
  const ground = terrainMesh();
  const p = front(0, 1), base = ground(p.x, p.z)!;
  expect(base).toBeCloseTo(crelanDD.base, 5);
  const down = new Vector3(0, -1, 0);
  const surfaces = ['Lawn', 'Footway', 'FineGravel'].map(k => scene.getObjectByName('CrelanDD_' + k)!);
  for (const [u, d] of [
    [-17.177, 3.232], [-16.433, 1.012], [-14.852, 5.014], [-13.154, 6.818],
    [-12.729, 7.976], [-11.018, 7.061], [-9.982, 4.367], [-8.168, 9.575],
    [-5.379, 3.121], [-4.318, 0.811], [-1.216, 0.719], [0.532, 1.701],
    [3.312, 3.91], [7.493, 5.042], [10.954, 6.799], [2.634, 9.724], [7.818, 8.339], [12.815, 4.378],
  ]) {
    const q = front(u, d);
    const [hit] = new Raycaster(new Vector3(u, 1.878, d), down).intersectObjects(surfaces);
    expect(hit, `Ground under ${u}, ${d}`).toBeDefined();
    const rise = hit.point.y + base - wilseleLevel(q.x, q.z, ground(q.x, q.z)!);
    expect(rise).toBeGreaterThan(0.012);
    expect(rise).toBeLessThan(0.067);
  }
});
