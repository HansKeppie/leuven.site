import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { fittedFrontFixtures, frontPoint, footloose as site } from '../../../shared/fittedFronts.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer, '');
const p = (u: number, d = 0) => frontPoint(site, u, d);

it('covers only the old pub at GRB parcel 3281663 and reserves both sides of the angled gate', async () => {
  for (const [u, d, x, z] of [
    [site.left, 0.026, 774.261, -311.913],
    [site.right, -0.377, 782.761, -298.326],
  ]) {
    const q = p(u, d);
    expect(Math.hypot(q.x - x, q.z - z), String(u)).toBeLessThan(0.002);
  }
  const span = Math.hypot(site.right - site.left, 0.403);
  expect(span).toBeCloseTo(16.026, 3);
  expect(Math.atan2(0.403, site.right - site.left)).toBeCloseTo(site.turn, 4);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, , , x, z]) => x === site.x && z === site.z)).toEqual([
      ['The Footloose', 'Vanden Tymplestraat', 'pub', site.x, site.z, site.yaw, span],
    ]);
    for (let u = -8.49; u < 7.5; u += 0.19) {
      for (const d of [0, -0.188 - u * 0.02515]) {
        const q = p(u, d);
        expect(hasDisplay(q.x, q.z), u + ',' + d).toBe(true);
      }
    }
    for (const q of [p(0, 2.535), p(10.536, -0.216), p(-10.842, -0.035)]) expect(hasDisplay(q.x, q.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('preserves the two blind rings, the painted gate under the keystone and the separate barred window', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [16.5791, 7.01, 28.3229],
    tolerance: 0.005,
    parts: Object.fromEntries(
      'Masonry Plinth Rings Arch Gate Paint Glass Grille Iron Brick Tile Eaves Street'
        .split(' ')
        .map((name) => [site.file + '_' + name, 1]),
    ),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const ray = (x: number, y: number) =>
    new Raycaster(new Vector3(x, y, 4), new Vector3(0, 0, -1)).intersectObject(scene);
  for (const [u, y, name, d] of [
    [-7.836, 0.312, 'Street', 0.339],
    [-5.688, 1.443, 'Masonry', -0.18],
    [-5.688, 3.078, 'Rings', 0.026],
    [-4.392, 2.594, 'Iron', 0.01],
    [-3.243, 0.536, 'Plinth', -0.058],
    [-2.881, 2.577, 'Masonry', -0.251],
    [-0.793, 0.211, 'Arch', 0.209],
    [0.159, 1.076, 'Paint', -0.306],
    [0.159, 2.512, 'Gate', -0.331],
    [site.door, 3.271, 'Arch', -0.075],
    [site.door, 3.834, 'Rings', -0.111],
    [site.door, 4.157, 'Eaves', 0.121],
    [1.551, 1.418, 'Paint', -0.324],
    [2.313, 0.206, 'Arch', 0.132],
    [2.608, 1.56, 'Gate', -0.211],
    [4.49, 1.52, 'Grille', -0.305],
    [4.566, 1.56, 'Glass', -0.463],
    [7.388, 1.253, 'Street', -0.053],
  ] as const) {
    const first = ray(u, y)[0];
    expect(first.object.name, u + ',' + y).toBe(site.file + '_' + name);
    expect(first.point.z).toBeCloseTo(d, 2);
  }
  expect(ray(0.159, 1.076).some((h) => h.object.name === 'Footloose_Gate')).toBe(true);
  expect(ray(4.49, 1.52).some((h) => h.object.name === 'Footloose_Glass')).toBe(true);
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
    visit.shop.position.y = 23.436;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const f = uRooms.value[old],
      size = uRoomSize.value[old];
    const inside = (u: number, d: number) => {
      const { x, z } = p(u, d);
      const back = (x - f.x) * f.z + (z - f.y) * f.w;
      return Math.abs((x - f.x) * f.w - (z - f.y) * f.z) < size.x && back < 0.44 && back > -size.w;
    };
    expect(size.y).toBeLessThan(19.125);
    expect(size.z).toBeGreaterThan(27.25);
    for (const u of [-8.53, 7.87]) for (const d of [0, -27.82]) expect(inside(u, d)).toBe(true);
    for (const [u, d] of [
      [-8.61, -2.671],
      [7.957, -0.7],
      [1.37, -27.93],
      [0.763, 0.478],
    ])
      expect(inside(u, d)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('allows a close walk both ways and keeps the closed door, guards, lamp and cabinet solid', () => {
  const nav = playableGrid(),
    bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let i = 0; i < 24; i++) {
      const d = 1.095 + i * 0.022;
      expect(clearPath(grid, p(-8.5, d), p(8.1, d), 0.023), 'street ' + d).toBe(true);
      const u = site.door + (i - 11.5) * 0.051;
      expect(clearPath(grid, p(u, 1.54), p(u, 0.429), 0.023), 'gate ' + u).toBe(true);
    }
    for (let u = -8.32; u < 7.839; u += 0.11)
      expect(grid.positionOpen(p(u, -0.188 - u * 0.02515)), String(u)).toBe(false);
    for (const [u, d] of [
      [-8.028, 0.448],
      [-0.791, 0.243],
      [2.314, 0.173],
      [7.367, 0.228],
    ])
      expect(grid.positionOpen(p(u, d)), u + ',' + d).toBe(false);
    for (const [u, d] of [
      [-8.028, 0.909],
      [-0.791, 0.619],
      [2.314, 0.524],
      [4.493, 0.368],
      [7.367, 0.613],
    ])
      expect(clearPath(grid, p(u, 1.58), p(u, d), 0.023), u + ',' + d).toBe(true);
  }
});
