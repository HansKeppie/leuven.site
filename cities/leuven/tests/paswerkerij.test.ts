import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { toX, toZ } from '../../../shared/geo.ts';
import { fittedFrontFixtures, frontPoint, paswerkerij } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { file, left, right, west, edges } = paswerkerij;
const front = (u: number, d: number) => frontPoint(paswerkerij, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('fits 12 and 15 on opposite sides of the lane and leaves both city centre listings alone', async () => {
  for (const [u, d, lon, lat] of [
    [left, 0, 4.72462519, 50.88350045], [right, -1.48, 4.724658, 50.88344684],
    [-1.68, -0.01, 4.7246309, 50.88347491], [-1.69, -1.46, 4.72465123, 50.88347674],
    [west[0], 6.89, 4.72450478, 50.88359978], [west[1], 6.86, 4.7245165, 50.88354746],
    [-14.20, 5.44, 4.72452993, 50.88357971], [-10.77, 5.43, 4.72453666, 50.8835492],
  ]) {
    const p = front(u, d);
    expect(Math.hypot(p.x - toX(lon), p.z - toZ(lat))).toBeLessThan(0.015);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter((shop) => shop[1] === 'Paswerkerij')).toEqual([
      ['Paswerkerij', 'Paswerkerij', 'residential', paswerkerij.x, paswerkerij.z, paswerkerij.yaw, right - left],
    ]);
    expect(shops.filter((shop) => shop[0].includes('Monstertjes'))).toEqual([
      ['Kleine Monstertjes', 'Savoyestraat', 'variety_store', 201.66, 114.09, 0.662, 8.8],
      ['Monstertjes', 'Leopold Vanderkelenstraat', 'clothes', 302.71, 86.12, -0.7783, 8.8],
    ]);
    for (const row of edges) {
      for (let i = 1; i < row.length; i++) {
        const [u, d] = row[i - 1], [x, z] = row[i];
        for (let j = 0; j <= 100; j++) {
          const p = front(u + (x - u) * j / 100, d + (z - d) * j / 100);
          expect(hasDisplay(p.x, p.z)).toBe(true);
        }
      }
    }
    for (const p of [front(-1.6, 6), front(-11, 3.2), front(2.854, 5.448)]) expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('gives the two doors different bearings and puts the west room over the cycle recess', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [31.144, 9.694, 30.54],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Bikes', 'Brick', 'Drain', 'Fittings', 'FlatRoof', 'Footway', 'Frames', 'Frosted', 'Lamps',
      'Portico', 'Privet', 'Timber', 'Windows',
    ].map((k) => ['Paswerkerij_' + k, 1])),
  });
  const bounds = (name: string) => new Box3().setFromObject(scene.getObjectByName('Paswerkerij_' + name)!, true);
  expect(bounds('Lamps').min.y).toBeGreaterThan(4.5);
  expect(bounds('FlatRoof').min.y).toBeGreaterThan(bounds('Windows').max.y);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => { if (m instanceof Mesh) m.material = both; });
  for (const [u, y, d, part] of [
    [-3.312, 1.71, -0.121, 'Windows'], [-2.379, 1.26, 0.062, 'Fittings'], [0.091, 1.37, -1.59, 'Windows'],
    [0.227, 0.931, -1.024, 'Bikes'], [-6.943, 4.323, -0.053, 'Frames'], [-11.53, 1.611, 6.97, 'Frosted'],
    [-13.06, 1.531, 6.993, 'Windows'], [-12.363, 4.723, 5.488, 'Frames'], [-9.441, 1.732, 5.425, 'Brick'],
    [-6.531, 1.522, 6.937, 'Windows'], [-5.431, 0.334, 5.381, 'Timber'],
  ] as const) {
    const [hit] = new Raycaster(new Vector3(u, y, 2.61), new Vector3(0, 0, d > 2.61 ? 1 : -1)).intersectObject(scene);
    expect(hit.object.name).toBe('Paswerkerij_' + part);
    expect(hit.point.z).toBeCloseTo(d, 3);
  }
  for (const [x, d, contact] of [[0, -0.83, -1.786], [-6, 6.12, -8.457]]) {
    const [door] = new Raycaster(new Vector3(x, 1.47, d), new Vector3(-1, 0, 0)).intersectObject(scene);
    expect(door.object.name).toBe('Paswerkerij_Frosted');
    expect(door.point.x).toBeCloseTo(contact, 3);
  }
  for (const d of [5.543, 6.365]) {
    const [room] = new Raycaster(new Vector3(-12.66, 1.42, d), new Vector3(0, 1, 0)).intersectObject(scene);
    expect(room.object.name).toBe('Paswerkerij_Portico');
    expect(room.point.y).toBeCloseTo(2.692, 3);
  }
  // Both ends of the suspended wires meet the walls, even at the turning.
  for (const [u, d] of [[-12.111, -1.45], [-11.511, 5.431], [-3.345, -1.45], [-4.724, 6.834]]) {
    const [hit] = new Raycaster(new Vector3(u, 5.419, 2.61), new Vector3(0, 0, d > 2.61 ? 1 : -1))
      .intersectObject(scene.getObjectByName('Paswerkerij_Brick')!);
    expect(Math.abs(hit.point.z - d)).toBeLessThan(0.055);
    const [bracket] = new Raycaster(new Vector3(u, 5.419, 2.61), new Vector3(0, 0, d > 2.61 ? 1 : -1))
      .intersectObject(scene.getObjectByName('Paswerkerij_Lamps')!);
    expect(Math.abs(bracket.point.z - hit.point.z)).toBeLessThan(0.109);
  }
  both.dispose();
});

it('clips both old wall rows together and keeps the Ketelmakerij junction intact', async () => {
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
    visit.shop.position.y = 30.32797;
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
    for (const [u, d] of [[-16.3, -1.46], [-4.77, 0], [1.35, 0.02], [7.6, -0.01], [7.62, -12.56],
      [-22.8, 5.41], [-16.63, 6.89], [-13.73, 6.9], [-7.72, 5.4], [-4.38, 5.41], [-4.4, 17.96]]) {
      expect(inside(u, d, 30.441)).toBe(true);
      expect(inside(u, d, 39.1875)).toBe(true);
    }
    for (const [u, d] of [[-1.6, 9.85], [1.24, 5.43], [-16.88, -2.31], [-23.16, 5.43], [9.44, -3.72]])
      expect(inside(u, d, 35.625)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('keeps both walls, bicycle stands and planter solid while leaving a clear route around the corner', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (const row of edges) {
      for (let i = 1; i < row.length; i++) {
        const [u, d] = row[i - 1], [x, z] = row[i];
        for (let j = 0; j <= 100; j++)
          expect(grid.positionOpen(front(u + (x - u) * j / 100, d + (z - d) * j / 100))).toBe(false);
      }
    }
    for (const [u, d] of [[-13.185, 6.304], [-13.552, 5.865], [0.422, -1.073], [-5.511, 5.773], [-0.849, -1.227]])
      expect(grid.positionOpen(front(u, d))).toBe(false);
  }
  const check = (a: ReturnType<typeof front>, b: ReturnType<typeof front>) => {
    expect(clearPath(nav, a, b, 0.021)).toBe(true);
    expect(clearPath(nav, b, a, 0.021)).toBe(true);
  };
  // Sample a 1.20 m strip at 25 mm intervals down the lane,
  // through the junction and towards both frontages.
  for (let i = 0; i <= 48; i++) {
    const o = 0.025 * i;
    check(front(-21.619, 1.894 + o), front(7.762, 1.894 + o));
    check(front(-2.61 + o, 1.975), front(-2.61 + o, 10.1));
    check(front(-12.255 + o, 1.663), front(-12.255 + o, 4.125));
    check(front(-0.774 + o, 0.762), front(-0.774 + o, 2.891));
  }
  const route = [
    front(-24.911, 2.741), front(-20.444, 2.983), front(-17.484, 1.987), front(-15.247, 2.136),
    front(-12.331, 1.373), front(-11.783, 3.721), front(-10.276, 2.637), front(-7.676, 1.963),
    front(-5.34, 3.387), front(-2.469, 3.813), front(-1.401, 6.528), front(-0.769, 9.883),
    front(-1.211, 5.341), front(-0.257, 3.181), front(0.545, 1.637), front(2.339, 2.668),
    front(5.687, 2.579), front(10.378, 2.913), front(4.518, 2.052), front(0.871, 2.911),
    front(-3.282, 1.918), front(-6.457, 2.399), front(-9.783, 2.166),
  ];
  for (let i = 1; i < route.length; i++) check(route[i - 1], route[i]);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/1_0.bin.gz')))('grounds the lane, side turning and drain', async () => {
  const { scene } = await model();
  scene.updateMatrixWorld(true);
  const ground = terrainMesh();
  const p = front(0, 1);
  const base = ground(p.x, p.z)!;
  expect(base).toBeCloseTo(30.32797, 4);
  for (const [name, u, d] of [
    ['Footway', -14.423, 2.425], ['Footway', -12.66, 5.543], ['Footway', -1.279, 9.23],
    ['Footway', 0.311, -0.922], ['Footway', 0.118, 4.31], ['Drain', -6.362, 2.776],
    ['Drain', 0.005, 2.625], ['Drain', -1.718, 8.279],
  ] as const) {
    const q = front(u, d);
    const hit = new Raycaster(new Vector3(u, 1.06, d), new Vector3(0, -1, 0))
      .intersectObject(scene.getObjectByName('Paswerkerij_' + name)!)[0];
    const rise = hit.point.y + base - ground(q.x, q.z)!;
    expect(rise).toBeGreaterThan(0.029);
    expect(rise).toBeLessThan(0.054);
  }
});
