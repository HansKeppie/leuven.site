import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { medina, fittedFrontFixtures, frontPoint } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'Medina.glb')).buffer, '');
const pt = (u: number, d = 0) => frontPoint(medina, u, d);
it('locates number 31A in the second opening and reserves the bakery return and frosted panes', async () => {
  for (const [u, x, z] of [
    [medina.left, 634.784, 371.528],
    [medina.right, 665.027, 397.346],
    [medina.door, 641.563, 377.319],
    [medina.window, 638.662, 374.842],
    [medina.jamb, 642.011, 377.702],
  ]) {
    const p = pt(u);
    expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(0.006);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    const { x, z, yaw, left, right } = medina;
    expect(shops.filter(([name]) => name === 'Medina Leuven')).toEqual([
      ['Medina Leuven', 'Blijde-Inkomststraat', 'restaurant', x, z, yaw, medina.jamb - medina.window],
    ]);
    for (let i = 0; i <= 120; i++) {
      const t = i / 120;
      for (const p of [pt(left + t * (right - left)), pt(left - 0.084 * t, -medina.depth * t)])
        expect(hasDisplay(p.x, p.z)).toBe(true);
    }
    for (const p of [pt(left - 1.6), pt(right + 1.6), pt(left, -7.641), pt(medina.door, 1.203), pt(0, 8.05)])
      expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});
it('keeps the patterned fanlights, hanging sign, teapot and glass door between the two adjoining windows', async () => {
  const { scene } = await model();
  const parts = 'Bakery Dining Entry FineStone FlatRoof Glass Led Name Privacy Services ShopGlass Tiles Upper';
  checkBlender(scene, {
    metres: [40.263, 20.659, 7.608],
    tolerance: 0.005,
    parts: Object.fromEntries(parts.split(' ').map((part) => ['Medina_' + part, 1])),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const ray = (u: number, y: number, name: string, d: number) => {
    const hits = new Raycaster(new Vector3(u, y, 4), new Vector3(0, 0, -1)).intersectObject(scene);
    expect(hits[0].object.name, u + '/' + y).toBe('Medina_' + name);
    expect(hits[0].point.z).toBeCloseTo(d, 2);
    return hits.map((h) => h.object.name);
  };
  ray(-13.63, 2.64, 'Bakery', 0.468);
  expect(ray(-13.53, 1.035, 'ShopGlass', -0.193)).toContain('Medina_Bakery');
  ray(-9.92, 2.284, 'Tiles', -0.108);
  ray(-8.66, 1.821, 'Name', -0.138);
  ray(-7.229, 1.462, 'Name', -0.119);
  ray(-8.716, 0.698, 'Tiles', -0.108);
  ray(-9.991, 0.304, 'Entry', -0.185);
  expect(ray(-7.688, 0.89, 'ShopGlass', -0.193)).toContain('Medina_Dining');
  expect(ray(medina.door, 1.274, 'ShopGlass', -0.193)).toContain('Medina_Dining');
  ray(medina.door, 0.536, 'Tiles', -0.108);
  ray(-6.885, 1.072, 'Entry', 0.005);
  ray(-5.731, 1.377, 'Entry', 0.161);
  ray(-0.65, 1.463, 'Privacy', -0.173);
  ray(-9.92, 2.994, 'FineStone', 0.366);
  ray(-5.801, 15.123, 'FlatRoof', 1.004);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) ray(-8.377 + i * 5.889, 4.436 + j * 3.038, 'Glass', 0.039);
});
it('cuts only the first six metres of the stone block after the corner has loaded', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model());
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const visit = fittedDisplay(medina.file, openings);
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visit.shop.position.y = 37.565;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const f = uRooms.value[old],
      size = uRoomSize.value[old];
    const inside = ({ x, z }: { x: number; z: number }) => {
      const d = (x - f.x) * f.z + (z - f.y) * f.w;
      return Math.abs((x - f.x) * f.w - (z - f.y) * f.z) < size.x && d < 0.44 && d > -size.w;
    };
    expect(size.y).toBeLessThan(37.39);
    // The corner has a second roof surface at 59.625 m.
    expect(size.z).toBeGreaterThan(59.625);
    for (const p of [pt(-15.53, -6.217), pt(medina.door, -4.06), pt(0, -0.214), pt(medina.right, 0.006)])
      expect(inside(p)).toBe(true);
    for (const p of [pt(-15.631, 0), pt(24.384), pt(-15.426, -6.389), pt(11.25, -8.32), pt(medina.door, 0.75)])
      expect(inside(p)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});
it('keeps both pavements open and closes the window wall and the door beside it', () => {
  const nav = playableGrid(),
    fixtures = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  const { left, right, depth } = medina;
  for (const grid of [nav, fixtures]) {
    for (let i = 0; i <= 120; i++) {
      const t = i / 120;
      for (const p of [pt(left + (right - left) * t), pt(left - 0.084 * t, -depth * t)])
        expect(grid.positionOpen(p)).toBe(false);
    }
    for (let i = 0; i <= 50; i++) {
      const d = 0.715 + (0.779 * i) / 50;
      for (const [a, b] of [
        [pt(left - 0.383, d), pt(right, d)],
        [pt(left - d, -depth + 0.12), pt(left - d, d)],
        [pt(medina.door, d), pt(medina.door, 0.621)],
      ]) {
        expect(clearPath(grid, a, b, 0.032)).toBe(true);
        expect(clearPath(grid, b, a, 0.032)).toBe(true);
      }
    }
  }
});
it.skipIf(!existsSync(join(tilesDir(), 'g/0_-1.bin.gz')))(
  'grounds the sill and the grates on the sloping kerb',
  async () => {
    const floor = terrainMesh(),
      p = pt(0, 1),
      base = floor(p.x, p.z)!;
    const { scene } = await model();
    for (const [u, d, h] of [
      [medina.door, 0.018, 0.115],
      [-10.024, 0.311, 0.033],
      [-7.855, 0.311, 0.033],
      [-4.473, 0.311, 0.033],
      [22.151, 0.311, 0.033],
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
