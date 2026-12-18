import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { guzzi, fittedFrontFixtures, frontPoint, reynaert } from '../../../shared/fittedFronts.ts';
import { guzziArrival, trattoria, trattoriaPlan } from '../../../shared/guzzi.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'Guzzi.glb')).buffer, '');
const pt = (u: number, d = 0) => frontPoint(guzzi, u, d);
it('reserves the 9.96 m frontage of number 5 once and leaves both adjacent houses alone', async () => {
  for (const [u, x, z] of [
    [guzzi.left, 283.421, 499.978],
    [guzzi.right, 286.807, 509.346],
    [guzzi.door, 285.405, 505.467],
  ]) {
    const p = pt(u);
    expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(0.003);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    const { x, z, yaw, left, right } = guzzi;
    expect(shops.filter(([name]) => name === 'Ristorante Guzzi')).toEqual([
      ['Ristorante Guzzi', 'Frederik Lintsstraat', 'restaurant', x, z, yaw, right - left],
    ]);
    for (let i = 0; i <= 100; i++) {
      const p = pt(left + ((right - left) * i) / 100);
      expect(hasDisplay(p.x, p.z)).toBe(true);
    }
    for (const p of [pt(left - 1.6), pt(right + 1.6), pt(0, 1.36), pt(0, 9.67)])
      expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});
it('keeps the letters above the menu window, the porch open and the round sign over the grey gate', async () => {
  const { scene } = await model();
  const parts =
    'Box Dormers Entry FineStone Footway Garden Gate Glass Hall Led Menu Name Roof Room Sash ShopGlass Surround Window';
  checkBlender(scene, {
    metres: [10.373, 12.072, 11.853],
    tolerance: 0.005,
    parts: Object.fromEntries(parts.split(' ').map((part) => ['Guzzi_' + part, 1])),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const ray = (u: number, y: number, name: string, d: number) => {
    const hits = new Raycaster(new Vector3(u, y, 4), new Vector3(0, 0, -1)).intersectObject(scene);
    expect(hits[0].object.name, u + '/' + y).toBe('Guzzi_' + name);
    expect(hits[0].point.z).toBeCloseTo(d, 2);
    return hits.map((h) => h.object.name);
  };
  ray(-3.091, 4.049, 'Name', 0.17);
  ray(-3.522, 3.319, 'Window', 0.042);
  expect(ray(-2.814, 1.245, 'ShopGlass', -0.106)).toContain('Guzzi_Room');
  ray(-0.168, 0.631, 'Menu', 0.436);
  ray(0.484, 1.382, 'Surround', 0.213);
  ray(2.439, 1.718, 'Entry', 0.08);
  for (const x of [1.12, 1.267, 1.65, 1.79]) {
    for (const y of [0.41, 1.31, 1.96]) ray(x, y, 'Room', -5.63);
  }
  const pane = new Raycaster(new Vector3(1.35, 1.31, -3.52), new Vector3(-1, 0, 0)).intersectObject(scene)[0];
  expect(pane.object.name).toBe('Guzzi_ShopGlass');
  expect(pane.point.x).toBeLessThan(0.82);
  for (const x of [-1.6, -1.02, -0.5]) {
    const back = new Raycaster(new Vector3(x, 1.97, -3.34), new Vector3(0, 0, -1)).intersectObject(scene)[0];
    expect(back.point.z).toBeLessThan(-9.3);
  }
  ray(4.097, 4.035, 'Box', 0.863);
  for (const x of [3.031, 4.638]) ray(x, 0.748, 'Gate', 0.006);
  for (const x of [-3.226, -0.755, 1.721, 4.173]) {
    ray(x - 0.254, 5.888, 'Glass', -0.16);
    ray(x - 0.254, 8.513, 'Glass', -0.013);
    expect(ray(x - 0.254, 9.951, 'Dormers', 0.159)).toContain('Guzzi_Roof');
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
  const visit = fittedDisplay(guzzi.file, openings);
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visit.shop.position.y = 38.54;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const f = uRooms.value[old],
      size = uRoomSize.value[old];
    const inside = ({ x, z }: { x: number; z: number }) => {
      const d = (x - f.x) * f.z + (z - f.y) * f.w;
      return Math.abs((x - f.x) * f.w - (z - f.y) * f.z) < size.x && d < 0.44 && d > -size.w;
    };
    expect(size.y).toBeLessThan(38.45);
    expect(size.z).toBeGreaterThan(50);
    for (const q of [pt(-4.44, -0.01), pt(5.52), pt(0.61, -4.96), pt(guzzi.door, -2.98), pt(5.62, -10.65)])
      expect(inside(q)).toBe(true);
    for (const q of [pt(-4.63), pt(5.611), pt(-4.44, -10.26), pt(0.72, -14.29), pt(0.51, 1.72), reynaert])
      expect(inside(q)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});
it('protects the porch and gate on the street grid before the interior loads', () => {
  const nav = playableGrid(),
    fixtures = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, fixtures]) {
    for (let i = 0; i <= 70; i++) {
      const t = i / 70;
      for (const p of [
        pt(-4.46 + t * 5.09),
        pt(2.11 + t * 3.38),
        pt(0.662, -2.98 * t),
        pt(2.072, -2.98 * t),
        pt(0.67 + 1.39 * t, -2.982),
        pt(-0.168, 0.412),
      ])
        expect(grid.positionOpen(p)).toBe(false);
      const d = 0.95 + t * 0.711,
        u = guzzi.door + (t - 0.5) * 0.564;
      for (const [a, b] of [
        [pt(guzzi.left, d), pt(guzzi.right, d)],
        [pt(u, 1.714), pt(u, -2.49)],
      ]) {
        expect(clearPath(grid, a, b, 0.032)).toBe(true);
        expect(clearPath(grid, b, a, 0.032)).toBe(true);
      }
    }
  }
});
it.skipIf(!existsSync(join(tilesDir(), 'g/0_-1.bin.gz')))(
  'grounds the sill and both grates on the sloping kerb',
  async () => {
    const floor = terrainMesh(),
      p = pt(0, 1),
      base = floor(p.x, p.z)!;
    const { scene } = await model();
    for (const [u, d, h] of [
      [guzzi.door, 0.134, 0.161],
      [-0.784, 0.472, 0.027],
      [3.963, 0.472, 0.027],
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

it('walks through the inner door to both rooms and keeps the five tables and garden behind their bounds', () => {
  const nav = playableGrid(),
    at = trattoria.at,
    p = { ...trattoria.approach };
  const path = [
    trattoria.entry,
    at(1.368, -4.92),
    at(-1.01, -4.92),
    at(-1.82, -4.25),
    at(-1.82, -1.67),
    at(-1.82, -4.25),
    at(-1.01, -4.92),
    at(-1.01, -6.5),
    at(-1.01, -8.63),
  ];
  for (const q of [...path, ...path.slice().reverse(), trattoria.approach]) {
    trattoria.walk(nav, p, q.x - p.x, q.z - p.z);
    expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(0.001);
    if (q !== trattoria.approach) expect(guzziArrival(p)).toBe(p);
  }
  for (const [x, z] of [...trattoriaPlan.tables, [0.68, -3.6], [-2.4, -5.74], [-1.02, -9.43]]) {
    expect(trattoria.access(x - guzzi.door, z)).toBe(false);
    expect(guzziArrival(at(x, z))).toBeUndefined();
  }
});
