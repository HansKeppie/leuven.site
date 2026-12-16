import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { meiers, fittedFrontFixtures, frontPoint } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'Meiersstraat.glb')).buffer, '');
const pt = (u: number, d = 0) => frontPoint(meiers, u, d);

it('reserves both façades at the drainpipe and preserves the two restaurant pins', async () => {
  for (const [u, d, x, z] of [
    [meiers.left, 0.005, 143.282, 193.668],
    [meiers.join, 0.001, 141.582, 198.166],
    [meiers.right, -0.029, 139.756, 203.07],
    [meiers.aisle, 0, 142.255, 196.391],
    [meiers.door, 0, 140.067, 202.167],
  ]) {
    const p = pt(u, d);
    expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(0.003);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    const { x, z, yaw, left, join, right } = meiers;
    const street = "'s Meiersstraat";
    const pins = shops.filter(([, s]) => s === street);
    expect(pins).toHaveLength(2);
    expect(pins).toContainEqual(['Ongefilterd', street, 'restaurant', x, z, yaw, join - left]);
    expect(pins).toContainEqual(['Masalatop', street, 'restaurant', 140.67, 200.6, -1.9265, right - join]);
    for (let i = 0; i <= 100; i++) {
      const p = pt(left + ((right - left) * i) / 100);
      expect(hasDisplay(p.x, p.z)).toBe(true);
    }
    for (const p of [pt(0, 1.26), pt(4.1, 2.24), pt(right + 1.91)]) expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('has an open aisle, folded leaves, zinc pipe, two menus and eight upper windows', async () => {
  const { scene } = await model();
  const parts =
    'Blade Dining Entry Footway Glass Led Menu Name Room Screen ShopGlass Surround Terrace Tile Upper Window';
  checkBlender(scene, {
    metres: [10.364, 12.268, 8.632],
    tolerance: 0.005,
    parts: Object.fromEntries(parts.split(' ').map((part) => ['Meiers_' + part, 1])),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const ray = (u: number, y: number, name: string, d: number) => {
    const hits = new Raycaster(new Vector3(u, y, 4), new Vector3(0, 0, -1)).intersectObject(scene);
    expect(hits[0].object.name, u + '/' + y).toBe('Meiers_' + name);
    expect(hits[0].point.z).toBeCloseTo(d, 2);
    return hits.map((h) => h.object.name);
  };

  ray(0.131, 2.744, 'Name', 0.746);
  ray(0.361, 1.429, 'Dining', -6.01);
  expect(ray(-1.631, 1.266, 'ShopGlass', -0.069)).toContain('Meiers_Dining');
  ray(1.566, 1.389, 'Entry', 0.057);
  ray(2.448, 1.621, 'Surround', 0.164);
  ray(2.68, 0.806, 'Terrace', 1.355);
  ray(3.518, 0.872, 'Terrace', 1.626);
  ray(3.641, 1.31, 'ShopGlass', -0.147);
  ray(5.06, 5.51, 'Blade', 0.854);
  ray(5.6, 1.531, 'Menu', 0.12);
  expect(ray(6.68, 1.376, 'ShopGlass', -0.147)).toContain('Meiers_Room');
  ray(6.835, 0.436, 'Surround', -0.034);
  ray(7.571, 1.505, 'Menu', 0.195);
  for (const x of [-1.189, 1.112, 3.665, 6.366]) {
    ray(x + 0.2, 4.961, 'Glass', -0.113);
    ray(x + 0.2, 7.621, 'Glass', -0.113);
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
  const visit = fittedDisplay(meiers.file, openings);
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visit.shop.position.y = 31.516;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const f = uRooms.value[old],
      size = uRoomSize.value[old];
    const inside = ({ x, z }: { x: number; z: number }) => {
      const d = (x - f.x) * f.z + (z - f.y) * f.w;
      return Math.abs((x - f.x) * f.w - (z - f.y) * f.z) < size.x && d < 0.44 && d > -size.w;
    };
    expect(size.y).toBeLessThan(31.41);
    expect(size.z).toBeGreaterThan(43.6);

    for (const p of [pt(-2.41, -0.03), pt(2.42, 0.01), pt(7.62, -0.02), pt(0.54, -6.47)]) expect(inside(p)).toBe(true);
    for (const p of [pt(-2.53), pt(7.71), pt(4.63, -6.93), pt(0.48, 1.52)]) expect(inside(p)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('passes the terrace both ways and reaches the right door and the back counter', () => {
  const nav = playableGrid(),
    fixtures = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, fixtures]) {
    for (let i = 0; i <= 50; i++) {
      const t = i / 50;
      for (const p of [
        pt(-2.35 + 1.12 * t, 0.119),
        pt(1.573 + 5.995 * t, 0.061),
        pt(-0.303, -0.746 - 3.1 * t),
        pt(1.442, -3.873 * t),
        pt(-0.288 + 1.687 * t, -3.965),
        pt(-1.795 + 1.186 * t, 0.583),
        pt(1.963, 0.664),
        pt(2.683, 0.383 + 1.005 * t),
        pt(3.508, 0.293 + 1.162 * t),
        pt(5.041, 0.371 + 1.134 * t),
      ])
        expect(grid.positionOpen(p)).toBe(false);
      const u = meiers.aisle - 0.236 + 0.717 * t,
        door = meiers.door - 0.398 + 0.815 * t,
        d = 2.052 + 1.914 * t;
      for (const [a, b] of [
        [pt(meiers.left, d), pt(meiers.right, d)],
        [pt(u, 2.739), pt(u, -3.376)],
        [pt(door, 2.668), pt(door, 0.689)],
      ]) {
        expect(clearPath(grid, a, b, 0.032)).toBe(true);
        expect(clearPath(grid, b, a, 0.032)).toBe(true);
      }
    }
  }
});

it.skipIf(!existsSync(join(tilesDir(), 'g/0_-1.bin.gz')))(
  'grounds both sills and keeps the aisle above the sloping terrain',
  async () => {
    const floor = terrainMesh(),
      p = pt(0, 1),
      base = floor(p.x, p.z)!;
    const { scene } = await model();
    for (let i = 0; i <= 46; i++) {
      const t = i / 46;
      for (const [x, d] of [
        [meiers.door + (t - 0.5) * 0.877, 0.086],
        [meiers.aisle + (t - 0.5) * 0.872, 0.068],
        [meiers.aisle, -3.322 * t],
      ]) {
        const q = pt(x, d);
        const hit = new Raycaster(new Vector3(x, 0.41, d), new Vector3(0, -1, 0)).intersectObject(scene)[0];
        const height = base + hit.point.y - floor(q.x, q.z)!;
        expect(height).toBeGreaterThan(0.006);
        expect(height).toBeLessThan(0.046);
      }
    }
  },
);
