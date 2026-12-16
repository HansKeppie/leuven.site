import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { belBo, belBoDoor, fittedFrontFixtures, frontPoint, torfs } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = (site: typeof belBo) =>
  new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer, '');
const clothes = (u: number, d = 0) => frontPoint(belBo, u, d);
const corner = (u: number, d = 0) => frontPoint(belBoDoor, u, d);
const shoes = (u: number, d = 0) => frontPoint(torfs, u, d);

it('follows GRB 1682296 and 1682295 with the signed fronts facing each other across the lane', async () => {
  for (const [site, i, x, z] of [
    [belBo, 2, 3529.506, 1662.646],
    [belBo, 3, 3532.188, 1668.42],
    [belBo, 4, 3532.813, 1668.134],
    [belBo, 5, 3557.543, 1677.119],
    [belBo, 8, 3582.141, 1659.545],
    [torfs, 0, 3525.928, 1688.034],
    [torfs, 1, 3485.701, 1673.377],
    [torfs, 2, 3475.683, 1700.826],
    [torfs, 4, 3508.021, 1701.577],
  ] as const) {
    const [u, d] = site.edge[i];
    const q = frontPoint(site, u, d);
    expect(Math.hypot(q.x - x, q.z - z), site.file + i).toBeLessThan(0.029);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Ridderstraat')).toEqual([
      ['Bel&Bo', 'Ridderstraat', 'clothes', belBo.x, belBo.z, belBo.yaw, 26.311],
      ['Schoenen Torfs', 'Ridderstraat', 'shoes', torfs.x, torfs.z, torfs.yaw, 42.813],
    ]);
    for (const site of [belBo, torfs]) {
      const { edge } = site;
      for (let j = 0; j < edge.length; j++) {
        const [u, d] = edge[j],
          [a, b] = edge[(j + 1) % edge.length];
        for (let i = 0; i <= 100; i++) {
          const q = frontPoint(site, u + ((a - u) * i) / 100, d + ((b - d) * i) / 100);
          expect(hasDisplay(q.x, q.z), site.file + j + '/' + i).toBe(true);
        }
      }
    }
    for (const q of [clothes(-5, 1.4), clothes(-45.281, -13.183), shoes(0, 2.51), corner(0, 2.01)])
      expect(hasDisplay(q.x, q.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

async function study(site: typeof belBo, metres: [number, number, number], parts: string) {
  const { scene } = await model(site);
  checkBlender(scene, {
    metres,
    tolerance: 0.005,
    parts: Object.fromEntries(parts.split(' ').map((part) => [site.file + '_' + part, 1])),
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = material;
  });
  return (u: number, y: number, name: string, depth: number, from = 4) => {
    const hits = new Raycaster(new Vector3(u, y, from), new Vector3(0, 0, from > 0 ? -1 : 1)).intersectObject(scene);
    expect(hits[0].object.name, u + '/' + y).toBe(site.file + '_' + name);
    expect(hits[0].point.z).toBeCloseTo(depth, 2);
    return hits.map((h) => h.object.name);
  };
}

it('keeps three Bel&Bo signs and places the sliding pair in the 6.37 m bevel', async () => {
  const ray = await study(
    belBo,
    [86.982, 10.483, 60.42],
    'Brick Dresses Entry FlatRoof Footway Forecourt Name Panels Promo Sheet ShopGlass Stock Street Topiary',
  );
  ray(-20.45, 1.3, 'Panels', 0.053);
  ray(-11.322, 4.994, 'Name', 0.319);
  ray(-11.916, 2, 'Panels', 0.206);
  expect(ray(-8.248, 1.876, 'ShopGlass', -0.059)).toContain('BelBo_Promo');
  expect(ray(-2.331, 2.053, 'ShopGlass', -0.059)).toContain('BelBo_Dresses');
  ray(-0.35, 1.568, 'Brick', 0.034);
  ray(1.592, 4.11, 'Sheet', 0.064);
  ray(-18.492, 4.957, 'Name', -25.309, -31);
  const { scene } = await model(belBo);
  const angle = belBoDoor.yaw - belBo.yaw;
  const dx = Math.sin(angle),
    dz = Math.cos(angle);
  for (const [u, y, name, depth] of [
    [0.031, 2.443, 'Entry', -0.063],
    [0.316, 1.694, 'ShopGlass', -0.108],
    [-0.925, 4.475, 'Name', 0.253],
    [2.88, 1.715, 'Entry', 0.323],
    [-1.458, 1.082, 'Street', 1.182],
  ] as const) {
    const origin = new Vector3(-24.594 + u * dz + 4 * dx, y, -1.771 - u * dx + 4 * dz);
    const hit = new Raycaster(origin, new Vector3(-dx, 0, -dz)).intersectObject(scene)[0];
    expect(hit.object.name, String(u)).toBe('BelBo_' + name);
    expect(4 - hit.distance).toBeCloseTo(depth, 2);
  }
});

it('faces the lane with both Torfs squares and shows the shoes behind the recessed panes', async () => {
  const ray = await study(
    torfs,
    [57.925, 10.877, 42.205],
    'Battens Counter Entry Flags FlatRoof Footway Forecourt Led Name Panels Posts Shell Shoes ShopGlass Topiary',
  );
  ray(-19.31, 1.1, 'Panels', 0.063);
  ray(-9.221, 5.01, 'Name', 0.313);
  expect(ray(-2.035, 0.662, 'ShopGlass', -0.171)).toContain('Torfs_Shoes');
  ray(10.509, 1.521, 'Battens', 0.22);
  ray(11.37, 4.686, 'Name', 0.456);
  ray(13.305, 1.218, 'ShopGlass', -0.108);
  expect(ray(13.62, 1.407, 'ShopGlass', -0.108)).toContain('Torfs_Shoes');
  ray(15.46, 4.028, 'Battens', 0.22);
  ray(17.281, 1.609, 'ShopGlass', -0.171);
  ray(20.331, 3.76, 'Panels', 0.061);
});

it.each([belBo, torfs])('replaces only the $file tile when its model arrives', async (site) => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model(site));
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const visit = fittedDisplay(site.file, openings);
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visit.shop.position.y = site === torfs ? 53.8 : 53.027;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const f = uRooms.value[old],
      size = uRoomSize.value[old];
    const inside = ({ x, z }: { x: number; z: number }) => {
      const back = (x - f.x) * f.z + (z - f.y) * f.w;
      return Math.abs((x - f.x) * f.w - (z - f.y) * f.z) < size.x && back < 0.44 && back > -size.w;
    };
    expect(size.y).toBeLessThan(site === torfs ? 49.375 : 48.5625);
    expect(size.z).toBeGreaterThan(site === torfs ? 59 : 58);
    for (const [u, d] of site.edge) expect(inside(frontPoint(site, u, d)), u + '/' + d).toBe(true);
    for (const [u, d] of (site === torfs ? belBo : torfs).edge)
      expect(inside(frontPoint(site === torfs ? belBo : torfs, u, d))).toBe(false);
    for (const q of [clothes(-35, 0), clothes(-45.281, -12.47), clothes(-11.39, 7.92)]) expect(inside(q)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('keeps the parking lane, both sets of doors and the fronts walkable between fixtures', () => {
  const nav = playableGrid(),
    bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let i = 0; i <= 200; i++) {
      const t = i / 200;
      for (const q of [clothes(-21.853 + 26.303 * t), corner(-3.113 + 6.225 * t), shoes(-21.394 + 42.792 * t)])
        expect(grid.positionOpen(q), String(i)).toBe(false);
    }
    for (const q of [
      corner(-1.47, 1.121),
      corner(1.786, 1.121),
      clothes(-30.367, 3.995),
      clothes(2.819, 3.288),
      clothes(-29.284, -33.954),
      shoes(11.178, 0.941),
      shoes(14.153, 0.941),
      shoes(15.601, 1.384),
      shoes(-33.542, -0.788),
    ])
      expect(grid.positionOpen(q)).toBe(false);
    for (let i = 0; i <= 48; i++) {
      const d = 0.59 + 0.022 * i;
      for (const [a, b] of [
        [clothes(-21.842, d), clothes(-0.614, d)],
        [clothes(-21.842, d), clothes(-23.813, 1.456 + d)],
        [clothes(-23.813, 1.456 + d), corner(0, 1.541 + d)],
        [shoes(-21.063, d), shoes(10.157, d)],
        [shoes(-21.066, 1.76 + d), shoes(21.324, 1.76 + d)],
        [clothes(-52, 7.76 + d), clothes(2.213, 7.76 + d)],
        [clothes(-36.36 + d, -29.97), clothes(-36.36 + d, 9.273)],
      ]) {
        expect(clearPath(grid, a, b, 0.061), 'out ' + JSON.stringify(a)).toBe(true);
        expect(clearPath(grid, b, a, 0.061), 'back ' + JSON.stringify(b)).toBe(true);
      }
      const u = i * 0.015 - 0.36;
      expect(clearPath(grid, corner(u, 4.83), corner(u, 0.568), 0.025), 'corner ' + u).toBe(true);
      expect(clearPath(grid, shoes(torfs.door + u, 3.86), shoes(torfs.door + u, 0.608), 0.025), 'door ' + u).toBe(true);
    }
  }
});

it.skipIf(!existsSync(join(tilesDir(), 'g/3_-2.bin.gz')))(
  'grounds the full width of both forecourts on the terrain triangles',
  async () => {
    const ground = terrainMesh();
    for (const site of [belBo, torfs]) {
      const { scene } = await model(site);
      const a = frontPoint(site, 0, 1),
        base = ground(a.x, a.z)!;
      const paving = scene.getObjectByName(site.file + '_Forecourt')!;
      for (let u = site === belBo ? -65.351 : -21.491; u < (site === belBo ? 5.7 : 22.3); u += 0.635) {
        for (let d = 0.061; d < 10.5; d += 0.637) {
          const q = frontPoint(site, u, d);
          const hit = new Raycaster(new Vector3(u, 2, d), new Vector3(0, -1, 0)).intersectObject(paving)[0];
          const dy = hit.point.y + base - ground(q.x, q.z)!;
          expect(dy).toBeGreaterThan(0.03);
          expect(dy).toBeLessThan(0.09);
        }
      }
    }
  },
);
