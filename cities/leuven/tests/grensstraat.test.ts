import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { toX, toZ } from '../../../shared/geo.ts';
import { fittedFrontFixtures, frontPoint, grensstraat } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { file, left, right, adjoining, ramp } = grensstraat;
const front = (u: number, d: number) => frontPoint(grensstraat, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('reserves the registered pair and removes the ski display without suppressing number 12', async () => {
  for (const [u, d, lon, lat] of [
    [left, 0.01, 4.73237049, 50.87322938], [0.6, 0, 4.73234209, 50.87319502],
    [right, 0, 4.73232144, 50.87317003], [-3.77, -11.98, 4.73252172, 50.87317985],
    [adjoining, 0.02, 4.73242112, 50.87329072], [-3.99, 4.68, 4.73231346, 50.87325108],
    [0.32, 4.68, 4.73228497, 50.87321672],
  ]) {
    const p = front(u, d);
    expect(Math.hypot(p.x - toX(lon), p.z - toZ(lat))).toBeLessThan(0.015);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(([name]) => name === 'Mountain Lab')).toBe(false);
    expect(shops.filter(([, , , x, z]) => x === grensstraat.x && z === grensstraat.z)).toEqual([
      ['Grensstraat', 'Grensstraat', 'residential', grensstraat.x, grensstraat.z, grensstraat.yaw, right - left],
    ]);
    for (let j = 0; j <= 100; j++) {
      for (const q of [front(adjoining + (right - adjoining) * j / 100, 0), front(right, -0.1198 * j), front(adjoining, -0.154 * j)])
        expect(hasDisplay(q.x, q.z)).toBe(true);
    }
    for (const q of [front(9.68, 0.14), front(-16.87, 0.08), front(4.85, -1.02), front(-2, 4.81)])
      expect(hasDisplay(q.x, q.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('fits the garage below the ribbon window and turns the upper lights onto the side gable', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [25.632, 12.439, 22.461],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Beds', 'Blinds', 'Brick', 'Forecourt', 'Frames', 'Gable', 'Garage', 'Lime', 'Porch',
      'Privet', 'Ramp', 'Screen', 'Tile', 'Trees',
    ].map((k) => ['Grensstraat_' + k, 1])),
  });
  const bounds = (name: string) => new Box3().setFromObject(scene.getObjectByName('Grensstraat_' + name)!, true);
  expect(bounds('Lime').min.x).toBeCloseTo(bounds('Brick').max.x, 3);
  expect(bounds('Lime').max.x).toBeCloseTo(right, 3);
  expect(bounds('Brick').min.x).toBeCloseTo(adjoining, 3);
  expect(bounds('Tile').max.y).toBeCloseTo(10.419, 3);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => { if (m instanceof Mesh) m.material = both; });
  for (const [u, y, d, part] of [
    [-1.566, -0.11, -0.042, 'Garage'], [-1.558, -0.621, -0.053, 'Garage'],
    [2.558, 1.763, -0.033, 'Screen'], [-1.133, 2.351, -0.033, 'Screen'],
    [-2.542, 1.225, 0.142, 'Blinds'], [2.229, 3.06, 0.0435, 'Blinds'],
    [0.459, 1.694, 0.008, 'Blinds'], [-1.558, 5.726, -0.101, 'Frames'],
    [0.823, 5.186, -0.082, 'Frames'], [1.712, 5.244, -0.082, 'Frames'],
    [1.343, 5.36, 0, 'Lime'], [0.14, 8.243, 0, 'Lime'], [3.538, 1.698, 0.038, 'Gable'],
    [-5.296, 1.896, -0.052, 'Porch'], [-9.451, 2.848, 0.001, 'Brick'], [-5.708, 4.632, -0.082, 'Frames'],
  ] as const) {
    const [hit] = new Raycaster(new Vector3(u, y, 0.899), new Vector3(0, 0, -1)).intersectObject(scene);
    expect(hit.object.name).toBe('Grensstraat_' + part);
    expect(hit.point.z).toBeCloseTo(d, 3);
  }
  for (const [x, y, d, part] of [[3.805, 5.234, -4.538, 'Frames'], [3.73, 7.53, -6.27, 'Lime']] as const) {
    const [side] = new Raycaster(new Vector3(6, y, d), new Vector3(-1, 0, 0)).intersectObject(scene);
    expect(side.object.name).toBe('Grensstraat_' + part);
    expect(side.point.x).toBeCloseTo(x, 3);
  }
  both.dispose();
});

it('opens both roofs and the ramp together only while the matching model is present', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { U, shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model());
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const visit = fittedDisplay(file, openings);
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visit.shop.position.y = 53.82166;
    const reveal = () => { for (const update of openings) update(); };
    uRoomCount.value = uRooms.value.length - 1;
    reveal();
    expect(uRoomCount.value).toBe(uRooms.value.length - 1);
    expect(U.uGrensDrive.value.length()).toBe(0);
    uRoomCount.value = old;
    reveal();
    expect(uRoomCount.value).toBe(old + 2);
    const { x, z, yaw } = grensstraat;
    expect(U.uGrensDrive.value.toArray()).toEqual([x, z, Math.sin(yaw), Math.cos(yaw)]);
    const inside = (u: number, d: number, y: number) => {
      const p = front(u, d);
      return [old, old + 1].some((i) => {
        const f = uRooms.value[i], dims = uRoomSize.value[i];
        const dx = p.x - f.x, dz = p.z - f.y, depth = dx * f.z + dz * f.w;
        return y > dims.y && y < dims.z && depth > -dims.w && depth < 0.44 && Math.abs(dx * f.w - dz * f.z) < dims.x;
      });
    };
    for (const [u, d] of [
      [-3.73, -11.97], [-3.73, 0.02], [3.74, -0.01], [3.73, -12],
      [-3.77, -15.41], [-11.45, -15.4], [-11.42, 0.03],
    ]) {
      expect(inside(u, d, 53.42)).toBe(true);
      expect(inside(u, d, 60.6875)).toBe(true);
    }
    for (const [u, d] of [[-11.65, 0], [3.99, 0], [0, -12.35], [-8.84, -15.62], [8.72, -12.71], [0, 0.56]])
      expect(inside(u, d, 56.63)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
  expect(U.uGrensDrive.value.length()).toBe(0);
});

it('leaves 1.2 metres clear across the frontage and through the gate, with the private drive closed', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let i = 1; i < ramp.length; i++) {
      const [u, d] = ramp[i - 1], [x, z] = ramp[i];
      for (let j = 0; j <= 100; j++)
        expect(grid.positionOpen(front(u + (x - u) * j / 100, d + (z - d) * j / 100))).toBe(false);
    }
    for (const [u, d] of [[-9.132, 0], [-4.3, 0], [0.686, 0], [3.415, 4.36], [6.114, 4.365], [4.835, -5.834]])
      expect(grid.positionOpen(front(u, d))).toBe(false);
  }
  const check = (a: ReturnType<typeof front>, b: ReturnType<typeof front>) => {
    expect(clearPath(nav, a, b, 0.021)).toBe(true);
    expect(clearPath(nav, b, a, 0.021)).toBe(true);
  };
  for (let i = 0; i <= 48; i++) {
    const o = 0.025 * i;
    check(front(-16.619, 5.18 + o), front(16.762, 5.18 + o));
    check(front(4.17 + o, 5.917), front(4.17 + o, 1.595));
  }
  const route = [
    front(-21.466, 5.638), front(-16.584, 6.392), front(-12.112, 7.618), front(-8.118, 5.625),
    front(-5.143, 5.641), front(-3.187, 5.37), front(-1.657, 5.261), front(0.742, 5.654),
    front(2.681, 5.872), front(4.594, 6.141), front(4.873, 3.837), front(5.112, 1.341),
    front(4.788, 3.471), front(5.251, 5.983), front(8.744, 6.082), front(12.481, 8.527),
    front(18.943, 6.826), front(14.554, 10.959), front(9.763, 11.511), front(4.313, 11.303),
    front(-0.133, 10.886), front(-4.196, 10.749), front(-10.847, 9.384),
  ];
  for (let i = 1; i < route.length; i++) check(route[i - 1], route[i]);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/2_-1.bin.gz')))('grounds the path and lowers the garage floor', async () => {
  const { scene } = await model();
  scene.updateMatrixWorld(true);
  const ground = terrainMesh();
  const p = front(0, 1);
  const base = ground(p.x, p.z)!;
  expect(base).toBeCloseTo(53.82166, 4);
  const height = (u: number, d: number, part: string) => {
    const q = front(u, d);
    const [hit] = new Raycaster(new Vector3(u, 1.06, d), new Vector3(0, -1, 0))
      .intersectObject(scene.getObjectByName('Grensstraat_' + part)!);
    return hit.point.y + base - ground(q.x, q.z)!;
  };
  for (const [u, d] of [
    [-10.163, 4.928], [-7.023, 5.196], [0.638, 5.062], [-4.287, 6.319],
    [4.734, -1.607], [4.663, 2.13], [5.23, 4.284], [6.94, 5.191],
  ]) {
    const rise = height(u, d, 'Forecourt');
    expect(rise).toBeGreaterThan(0.022);
    expect(rise).toBeLessThan(0.048);
  }
  for (const [u, d, y] of [[-1.563, 0.145, -1.483], [-1.817, 3.678, -0.297], [-1.792, 4.653, 0.03]])
    expect(height(u, d, 'Ramp')).toBeCloseTo(y, 3);
});
