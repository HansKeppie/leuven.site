import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { loempia, fittedFrontFixtures, frontPoint, guzzi } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'Loempialand.glb')).buffer, '');
const pt = (u: number, d = 0) => frontPoint(loempia, u, d);
const edge = loempia.edge.slice(1).map(([x, z], i) => {
  const [u, d] = loempia.edge[i];
  return (t: number) => pt(u + t * (x - u), d + t * (z - d));
});
it('moves the pin off the party wall and reserves the full recessed frontage once', async () => {
  for (const [u, d, x, z] of [
    [-6.278, 1.173, 267.524, 484.19],
    [-2.023, 1.45, 271.129, 481.912],
    [loempia.left, 0, 270.377, 480.666],
    [loempia.right, 0, 273.448, 478.433],
    [1.727, 1.637, 274.272, 479.857],
    [7.115, 1.905, 278.788, 476.906],
  ]) {
    const p = pt(u, d);
    expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(0.003);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    const { x, z, yaw, left, right } = loempia;
    expect(shops.filter(([name]) => name === 'Loempialand')).toEqual([
      ['Loempialand', 'Vlamingenstraat', 'restaurant', x, z, yaw, right - left],
    ]);

    for (const wall of edge)
      for (let j = 0; j <= 60; j++) {
        const p = wall(j / 60);
        expect(hasDisplay(p.x, p.z)).toBe(true);
      }
    for (const p of [pt(0, 1.8), pt(-7.74, 1), pt(8.53, 2), { x: 272.01, z: 475.87 }])
      expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});
it('joins the shop to the three balcony rails and both neighbours at the measured setbacks', async () => {
  const { scene } = await model();
  const parts =
    'Balconies Brick Dormers East Entry FineStone Footway Glass Led Menu Name Paper Pipes Room Screen ShopGlass Tile Upper West';
  checkBlender(scene, {
    metres: [14.462, 12.868, 9.858],
    tolerance: 0.005,
    parts: Object.fromEntries(parts.split(' ').map((part) => ['Loempia_' + part, 1])),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const ray = (u: number, y: number, name: string, d: number) => {
    const hits = new Raycaster(new Vector3(u, y, 4), new Vector3(0, 0, -1)).intersectObject(scene);
    expect(hits[0].object.name, u + '/' + y).toBe('Loempia_' + name);
    expect(hits[0].point.z).toBeCloseTo(d, 2);
    return hits.map((h) => h.object.name);
  };

  expect(ray(-0.915, 1.178, 'ShopGlass', -0.023)).toContain('Loempia_Room');
  ray(-0.659, 1.162, 'Entry', 0.167);
  expect(ray(0.011, 2.09, 'ShopGlass', -0.023)).toContain('Loempia_Paper');
  expect(ray(0.704, 0.961, 'ShopGlass', -0.023)).toContain('Loempia_Screen');
  ray(-0.162, 2.78, 'Name', 0.201);
  ray(-1.021, 3.994, 'Balconies', 0.442);
  ray(-1.021, 6.034, 'Balconies', 0.405);
  for (const y of [4.961, 7.621]) ray(1.312, y, 'Glass', -0.125);
  ray(-0.037, 9.192, 'Upper', 0.428);
  expect(ray(-0.377, 10.921, 'Dormers', -0.202)).toContain('Loempia_Tile');
  ray(-2.799, 1.246, 'West', 1.409);
  ray(-2.711, 3.161, 'West', 1.553);
  ray(3.741, 1.443, 'East', 1.631);
  ray(6.171, 1.112, 'East', 1.434);
  const side = new Raycaster(new Vector3(0, 1.114, 0.762), new Vector3(-1, 0, 0)).intersectObject(scene)[0];
  expect(side.object.name).toBe('Loempia_Menu');
  expect(side.point.x).toBeCloseTo(-1.849, 2);
  // A brick pier used to hide the red number and the plaster on both returns.
  ray(1.558, 2.082, 'Entry', 0.078);
  for (const sign of [-1, 1]) {
    const wall = new Raycaster(new Vector3(0, 2.842, 0.823), new Vector3(sign, 0, 0)).intersectObject(scene)[0];
    expect(wall.object.name).toBe('Loempia_FineStone');
  }
});
it('opens one tile cut as the model arrives, stopping at the adjoining roofs', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model());
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const visit = fittedDisplay(loempia.file, openings);
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visit.shop.position.y = 38.79;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const f = uRooms.value[old],
      size = uRoomSize.value[old];
    const inside = ({ x, z }: { x: number; z: number }) => {
      const d = (x - f.x) * f.z + (z - f.y) * f.w;
      return Math.abs((x - f.x) * f.w - (z - f.y) * f.z) < size.x && d < 0.44 && d > -size.w;
    };

    expect(size.y).toBeLessThan(38.45);
    expect(size.z).toBeGreaterThan(51.25);
    for (const wall of edge) for (let j = 0; j <= 60; j++) expect(inside(wall(j / 60))).toBe(true);
    for (const q of [pt(-6.675, 1.15), pt(7.624, 1.93), pt(0.14, -7.42), pt(0, 2.713), guzzi])
      expect(inside(q)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});
it('keeps all five walls solid and both approach paths clear up to the left pull', () => {
  const nav = playableGrid(),
    fixtures = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, fixtures]) {
    for (let i = 0; i <= 70; i++) {
      const t = i / 70;
      for (const wall of edge) expect(grid.positionOpen(wall(t))).toBe(false);
      const u = loempia.door + (t - 0.5) * 0.564,
        d = 2.443 + t * 0.328;
      for (const [a, b] of [
        [pt(-5.84, d), pt(6.721, d)],
        [pt(u, 2.721), pt(u, 0.581)],
      ]) {
        expect(clearPath(grid, a, b, 0.032)).toBe(true);
        expect(clearPath(grid, b, a, 0.032)).toBe(true);
      }
    }
  }
});
it.skipIf(!existsSync(join(tilesDir(), 'g/0_-1.bin.gz')))(
  'grounds the sill, mat and ends of the plate on the sloping paving',
  async () => {
    const floor = terrainMesh(),
      p = pt(0, 1),
      base = floor(p.x, p.z)!;
    const { scene } = await model();
    for (const [u, d, h] of [
      [loempia.door, 0.134, 0.172],
      [loempia.door, 0.501, 0.074],
      [0.946, 0.31, 0.173],
      [0.946, 1.093, 0.072],
      [0.128, 1.224, 0.069],
    ]) {
      for (let k = -8; k <= 8; k++) {
        const x = u + 0.027 * k,
          q = pt(x, d);
        const hit = new Raycaster(new Vector3(x, 0.415, d), new Vector3(0, -1, 0)).intersectObject(scene)[0];
        const height = base + hit.point.y - floor(q.x, q.z)!;
        expect(height).toBeGreaterThan(0.003);
        expect(height).toBeLessThan(h + 0.008);
      }
    }
  },
);
