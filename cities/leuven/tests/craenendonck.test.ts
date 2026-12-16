import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { craenendonck as site, fittedFrontFixtures, frontPoint } from '../../../shared/fittedFronts.ts';
import { marketSpot, officeSpot } from '../../../shared/vismarkt.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'Craenendonck.glb')).buffer, '');
const pt = (u: number, d = 0) => frontPoint(site, u, d);
it('indexes both traders across the three surveyed buildings', async () => {
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    const fronts = shops.filter(([, street]) => street === 'Craenendonck');
    expect(fronts).toHaveLength(2);
    for (const [name, left, right] of [
      ['Euronight', site.left, site.join],
      ['Färm', site.join, site.right],
    ] as const) {
      expect(fronts.find(([n]) => n === name)?.[6]).toBeCloseTo(right - left, 3);
      for (let i = 0; i <= 100; i++) {
        const p = pt(left + ((right - left) * i) / 100);
        expect(hasDisplay(p.x, p.z)).toBe(true);
      }
    }
    for (const p of [pt(-14.35), pt(9.125), pt(-2, 3.54)]) expect(hasDisplay(p.x, p.z)).toBe(false);
    for (const [u, x, z] of [
      [site.left, -81.828, -164.92],
      [site.join, -89.954, -170.497],
      [3.338, -95.515, -174.217],
      [site.right, -99.522, -176.531],
    ]) {
      const p = pt(u);
      expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(1.206);
    }
  } finally {
    vi.unstubAllGlobals();
  }
});
it('keeps the night shop under the last two arches and the trolley bay left of the poster', async () => {
  const { scene } = await model();
  const parts = 'Annex Arcade Farm FineStone Footway Glass Jambs Led Night Poster Sash ShopGlass Stock Tile Trolleys';
  checkBlender(scene, {
    metres: [21.874, 15.276, 12.709],
    tolerance: 0.005,
    parts: Object.fromEntries(parts.split(' ').map((part) => ['Craenendonck_' + part, 1])),
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = material;
  });
  const ray = (x: number, y: number, name: string, d: number) => {
    const hits = new Raycaster(new Vector3(x, y, 4), new Vector3(0, 0, -1)).intersectObject(scene);
    expect(hits[0].object.name, x + '/' + y).toBe('Craenendonck_' + name);
    expect(hits[0].point.z).toBeCloseTo(d, 2);
    return hits.map((h) => h.object.name);
  };
  ray(-12.102, 1.314, 'Jambs', -0.195);
  expect(ray(-8.838, 1.095, 'ShopGlass', -0.192)).toContain('Craenendonck_Stock');
  ray(site.night, 1.221, 'ShopGlass', -0.14);
  ray(-5.229, 1.106, 'Jambs', 0.082);
  ray(-8.361, 4.173, 'Night', 0.161);
  ray(-9.864, 4.203, 'Night', 0.768);
  ray(-3.568, 0.735, 'Jambs', 0.341);
  ray(-2.615, 0.73, 'Trolleys', -0.231);
  ray(-1.606, 1.141, 'ShopGlass', -2.131);
  ray(-0.015, 2.733, 'Poster', 0.033);
  ray(1.806, 3.842, 'Farm', 0.333);
  ray(2.401, 1.21, 'ShopGlass', -2.131);
  expect(ray(4.897, 1.601, 'ShopGlass', -0.079)).toContain('Craenendonck_Annex');
  ray(7.12, 1.653, 'Trolleys', -2.016);
  ray(-10.914, 5.896, 'Glass', -0.037);
  ray(-2.136, 6.312, 'Glass', 0.016);
  ray(4.859, 8.728, 'Glass', 0.037);
});
it('uses just one mask even when only the last slot is free', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model());
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms,
    old = uRoomCount.value;
  const visit = fittedDisplay(site.file, openings);
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visit.shop.position.y = 20.634;
    const last = uRooms.value.length - 1;
    uRoomCount.value = last;
    for (let i = 0; i < 2; i++) for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(last + 1);
    const a = uRooms.value[last],
      b = uRoomSize.value[last];
    expect(b.y).toBeLessThan(20.3);
    expect(b.z).toBeGreaterThan(35.1);
    const inside = ({ x, z }: { x: number; z: number }) => {
      const d = (x - a.x) * a.z + (z - a.y) * a.w;
      return Math.abs((x - a.x) * a.w - (z - a.y) * a.z) < b.x && d < 0.44 && d > -b.w;
    };
    for (const p of [
      pt(-13.12, -0.14),
      pt(-3.35, 0.02),
      pt(3.34, 0.02),
      pt(7.9, 0.06),
      pt(-8.75, -3.86),
      pt(3.43, -5.84),
    ])
      expect(inside(p)).toBe(true);
    for (const p of [pt(-13.462), pt(8.271), pt(-2.33, -11.601), marketSpot(-5.96, 1.48), officeSpot(7.7, 0)])
      expect(inside(p)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});
it('keeps a clear pavement past both shops and an approach beside the trolleys', () => {
  const nav = playableGrid();
  for (const grid of [nav, new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures())]) {
    for (let i = 0; i <= 56; i++) {
      const t = i / 56,
        d = 0.807 + t * 1.164,
        u = -1.674 - t * 0.23;
      for (const p of [
        pt(site.left + t * 9.821, -0.067),
        pt(-1.055 + 8.974 * t, 0.05),
        pt(-2.635, -0.45 - t),
        pt(-3.565, 0.252),
        pt(-1.618, -2.116),
      ])
        expect(grid.positionOpen(p)).toBe(false);
      for (const [a, b] of [
        [pt(site.left, d), pt(site.right, d)],
        [pt(u, 1.706), pt(u, -1.471)],
      ]) {
        expect(clearPath(grid, a, b, 0.032)).toBe(true);
        expect(clearPath(grid, b, a, 0.032)).toBe(true);
      }
    }
  }
});
it.skipIf(!existsSync(join(tilesDir(), 'g/-1_0.bin.gz')))(
  'grounds the grilles, left ramp and first step on the street slope',
  async () => {
    const floor = terrainMesh(),
      p = pt(0, 1),
      base = floor(p.x, p.z)!;
    const { scene } = await model();
    for (const [x, d, h] of [
      [-8.317, 0.47, 0.074],
      [-0.081, 0.47, 0.074],
      [3.731, 0.47, 0.074],
      [6.998, 0.47, 0.074],
      [site.ramp, -0.051, 0.109],
      [site.steps, -0.051, 0.218],
    ]) {
      const q = pt(x, d),
        hit = new Raycaster(new Vector3(x, 0.438, d), new Vector3(0, -1, 0)).intersectObject(scene)[0];
      const rise = base + hit.point.y - floor(q.x, q.z)!;
      expect(rise).toBeGreaterThan(0.001);
      expect(rise).toBeLessThan(h);
    }
  },
);
