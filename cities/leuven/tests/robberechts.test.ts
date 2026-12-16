import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { fittedFrontFixtures, frontPoint, robberechts as site } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';

const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer, '');
const p = (u: number, d = 0) => frontPoint(site, u, d);

it('follows GRB building 2985801 and uses the surname on the box sign at number 51', async () => {
  for (const [u, d, x, z] of [
    [site.left, 0.007, 3772.276, -4469.099],
    [site.right, 0.016, 3784.138, -4469.903],
    [site.rear[0], site.rear[1], 3778.335, -4486.516],
  ]) {
    const q = p(u, d);
    expect(Math.hypot(q.x - x, q.z - z), String(u)).toBeLessThan(0.002);
  }
  const width = site.right - site.left;
  expect(width).toBeCloseTo(11.888, 3);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, , , x, z]) => x === site.x && z === site.z)).toEqual([
      ['Beenhouwerij Robberechts', 'Nobelberg', 'butcher', site.x, site.z, site.yaw, width],
    ]);
    for (let j = 0; j <= 60; j++) {
      const t = j / 60;
      for (const q of [
        p(site.left + width * t, 0.013),
        p(site.right + (site.rear[0] - site.right) * t, site.rear[1] * t),
      ])
        expect(hasDisplay(q.x, q.z), String(j)).toBe(true);
    }
    for (const q of [p(-5.434, 0), p(8.546, 0), p(1, 1.076), p(8.225, -5.806)])
      expect(hasDisplay(q.x, q.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('separates the shutter from the pedestrian leaf and projects the upper sill and side sash', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [15.71, 11.834, 19.768],
    tolerance: 0.005,
    parts: Object.fromEntries(
      'Box Brick Details Door FineStone Footway Gable Glass Name Roof Sashes Screen Shutter Street Tile Topiary'
        .split(' ')
        .map((name) => [site.file + '_' + name, 1]),
    ),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  for (const [u, y, name, z] of [
    [-4.137, 1.321, 'Brick', 0.015],
    [-3.223, 2.218, 'Shutter', -0.101],
    [-1.227, 2.521, 'Shutter', -0.132],
    [-3.178, 3.257, 'Name', 0.551],
    [-2.989, 2.743, 'Shutter', 0.47],
    [-1.612, 4.756, 'Screen', -0.058],
    [-0.074, 0.551, 'Street', 0.532],
    [1.538, 1.846, 'Details', 0.053],
    [1.747, 1.423, 'Details', 0.262],
    [2.991, 0.476, 'Street', 0.563],
    [site.door, 1.178, 'Door', -0.123],
    [site.door, 2.332, 'Glass', -0.097],
    [4.023, 1.111, 'Door', -0.019],
    [4.526, 1.514, 'Door', -0.053],
    [6.787, 0.506, 'Street', 0.57],
    [5.716, 3.451, 'Brick', 0.131],
    [3.672, 3.976, 'FineStone', 0.225],
    [4.008, 4.718, 'Sashes', -0.029],
    [5.072, 6.158, 'Roof', 0.505],
    [1.667, 7.649, 'Tile', -1.98],
  ] as const) {
    const first = new Raycaster(new Vector3(u, y, 4), new Vector3(0, 0, -1)).intersectObject(scene)[0];
    expect(first.object.name, u + ',' + y).toBe('Robberechts_' + name);
    expect(first.point.z).toBeCloseTo(z, 2);
  }
  for (const [d, y, u] of [
    [-1.035, 1.334, 7.156],
    [-2.698, 2.117, 6.742],
    [-4.357, 7.465, 6.287],
    [-1.515, 5.336, 7.754],
  ]) {
    const first = new Raycaster(new Vector3(8.433, y, d), new Vector3(-1, 0, 0)).intersectObject(scene)[0];
    expect(first.object.name, String(d)).toBe('Robberechts_Gable');
    expect(first.point.x).toBeCloseTo(u, 2);
  }
});
it('replaces the full depth of the old roof after loading but keeps both neighbours', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model());
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const visit = fittedDisplay(site.file, openings);
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visit.shop.position.y = 25.287;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const f = uRooms.value[old],
      size = uRoomSize.value[old];
    const inside = (u: number, d: number) => {
      const { x, z } = p(u, d);
      const back = (x - f.x) * f.z + (z - f.y) * f.w;
      return Math.abs((x - f.x) * f.w - (z - f.y) * f.z) < size.x && back < 0.44 && back > -size.w;
    };
    expect(size.y).toBeLessThan(19.9375);
    expect(size.z).toBeGreaterThan(31.125);
    for (const [u, d] of [
      [-4.47, -0.02],
      [7.43, -0.02],
      [-5.11, -16.23],
      [2.77, -16.94],
      [0.86, -15.69],
      [5.95, -15.85],
    ])
      expect(inside(u, d), u + ',' + d).toBe(true);
    for (const [u, d] of [
      [-4.56, 0],
      [-5.034, -11.6],
      [7.611, 0.01],
      [0, -17.551],
    ])
      expect(inside(u, d), u + ',' + d).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('keeps the path open beside the crates, through to the pedestrian leaf and past the gable', () => {
  const nav = playableGrid(),
    bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let i = 0; i <= 128; i++) {
      const t = i / 128;
      expect(grid.positionOpen(p(site.left + t * (site.right - site.left), 0.013)), String(i)).toBe(false);
      expect(grid.positionOpen(p(site.right + t * (site.rear[0] - site.right), t * site.rear[1])), String(i)).toBe(
        false,
      );
    }
    for (const [u, d] of [
      [0.026, 0.498],
      [1.76, 0.214],
      [3.116, 0.476],
      [4.671, 0.433],
      [6.862, 0.401],
      [9.723, -0.517],
    ])
      expect(grid.positionOpen(p(u, d))).toBe(false);
    for (let i = 0; i <= 48; i++) {
      const d = 1.106 + i * 0.025;
      expect(clearPath(grid, p(-4.438, d), p(8.551, d), 0.023), 'paving ' + d).toBe(true);
      expect(clearPath(grid, p(8.551, d), p(-4.438, d), 0.023), 'return ' + d).toBe(true);
      const u = 3.537 + i * 0.0106;
      expect(clearPath(grid, p(u, 3.471), p(u, 0.432), 0.023), 'door ' + u).toBe(true);
      const x = 8.332 + i * 0.014;
      expect(clearPath(grid, p(x, 2), p(x - 8.781 * 0.274, -8.781), 0.021), 'alley ' + x).toBe(true);
    }
  }
});

it.skipIf(!existsSync(join(tilesDir(), 'g/3_4.bin.gz')))(
  'grounds the full pavement from the party wall to the hedge',
  async () => {
    const { scene } = await model();
    scene.updateMatrixWorld(true);
    const ground = terrainMesh();
    const a = p(0, 1),
      base = ground(a.x, a.z)!;
    const paving = scene.getObjectByName('Robberechts_Footway')!;
    for (let u = -4.417; u < 9.423; u += 0.316)
      for (let d = 0.027; d < 2.608; d += 0.186) {
        const point = p(u, d);
        const hit = new Raycaster(new Vector3(u, 1, d), new Vector3(0, -1, 0)).intersectObject(paving)[0];
        const dy = hit.point.y + base - ground(point.x, point.z)!;
        expect(dy).toBeGreaterThan(0.03);
        expect(dy).toBeLessThan(0.08);
      }
  },
);
