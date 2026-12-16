import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { fittedFrontFixtures, frontPoint, go4 as site, go4Wall } from '../../../shared/fittedFronts.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer, '');
const p = (u: number, d = 0) => frontPoint(go4Wall, u, d);
const { left, joint, right, level, gate, door, edge } = go4Wall;

it('fits GRB 7252596 and keeps a single record for the northern showroom', async () => {
  for (const [u, d, x, z] of [
    [left, level, 489.263, -3136.677],
    [right, level, 489.458, -3105.989],
    [edge[3][0], edge[3][1], 495.661, -3105.961],
  ]) {
    const q = p(u, d);
    expect(Math.hypot(q.x - x, q.z - z), String(u)).toBeLessThan(0.002);
  }
  expect(right - left).toBeCloseTo(30.689, 3);
  expect(joint - left).toBeCloseTo(16.4, 1);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, , , x, z]) => x === site.x && z === site.z)).toEqual([
      ['GO4ELECTRIC Leuven', 'Wijgmaalsesteenweg', 'motorcycle', site.x, site.z, site.yaw, joint - left],
    ]);
    for (const [u, d] of [
      [-13.319, -19.4],
      [-8.37, -8.47],
      [-4.56, 0],
      [0, 0],
      [door, 0],
      [gate, 0],
      [joint, 0],
      [19.79, 0],
      [27.44, 0],
      [24.745, -6.32],
      [20.809, -15.58],
      [19.188, -19.4],
      [19.916, -19.4],
      [27.462, -6.04],
    ]) {
      const q = frontPoint(site, u, d);
      expect(hasDisplay(q.x, q.z), u + ',' + d).toBe(true);
    }
    for (const q of [p(0, 3.8), p(29.864, -2.613), p(-22.51, 0)]) expect(hasDisplay(q.x, q.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('keeps the signs over the sectional door and the scooters visible behind glass', async () => {
  const { scene } = await model();
  const names =
    'Beds Cladding Entrance Fins Forecourt Frames Gate Glass Reeds Roof Scooters Screen Showroom Signs Sonora'.split(
      ' ',
    );
  checkBlender(scene, {
    metres: [43.032, 9.976, 29.574],
    tolerance: 0.005,
    parts: Object.fromEntries(names.map((k) => [site.file + '_' + k, 1])),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const ray = (x: number, y: number, d = 10, a = 0) => {
    const delta = go4Wall.yaw - site.yaw;
    const origin = new Vector3(x, y, d).applyAxisAngle(new Vector3(0, 1, 0), delta);
    return new Raycaster(origin, new Vector3(-Math.sin(a + delta), 0, -Math.cos(a + delta))).intersectObject(scene);
  };
  const hit = (...args: Parameters<typeof ray>) => ray(...args)[0];
  const photo = (x: number, y: number, d = 4, a = 0) => hit(x, y, d, a).object.name;
  for (const y of [5.598, 6.902]) expect(photo(gate, y)).toBe('Go4Electric_Signs');
  expect(photo(gate, 1.485)).toBe('Go4Electric_Gate');
  expect(photo(door, 1.274)).toBe('Go4Electric_Entrance');
  expect(photo(4.962, 1.415)).toBe('Go4Electric_Entrance');
  expect(photo(18.061, 1.283)).toBe('Go4Electric_Sonora');
  for (const x of [-2.734, 0.38]) {
    const hits = ray(x, 0.681, 3.673).map((r) => r.object.name);
    expect(hits[0]).toBe('Go4Electric_Screen');
    expect(hits).toContain('Go4Electric_Scooters');
  }
  expect(photo(-12, 1.379, -3.563, -Math.PI / 2)).toBe('Go4Electric_Screen');
  expect(photo(-12, 1.379, -8.294, -Math.PI / 2)).toBe('Go4Electric_Glass');
  expect(photo(-17, 1.379, -12.373, -Math.PI / 2)).toBe('Go4Electric_Frames');
  for (const [x, a] of [
    [-16, -Math.PI / 2],
    [22, Math.PI / 2],
  ]) {
    const seam = hit(x, 1.914, -20.215, a);
    expect(seam.object.name).toBe('Go4Electric_Cladding');
    expect(seam.distance).toBeLessThan(2.524);
  }
  expect(photo(-13.116, 1.833, -15)).toBe('Go4Electric_Cladding');
  expect(photo(19.991, 1.813, -22.317, Math.PI)).toBe('Go4Electric_Cladding');
  for (let i = 0; i < 36; i++) expect(photo(left - 0.076 + ((4.666 - left) * i) / 35, 6.515)).toBe('Go4Electric_Fins');
  expect(photo(21.431, 6.191)).toBe('Go4Electric_Glass');
  expect(photo(3.043, 3.642)).toBe('Go4Electric_Screen');
});

it('leaves a route around the channel to the gate and each set of double doors', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let i = 0; i < 25; i++) {
      const d = 1.773 + i * 0.117;
      expect(clearPath(grid, p(-17.862, d), p(30.578, d), 0.023), 'along ' + d).toBe(true);
      for (const x of [door, gate, 18.061]) {
        const u = x + (i - 12) * 0.041;
        expect(clearPath(grid, p(u, 6.77), p(u, 0.623), 0.023), 'door ' + u).toBe(true);
      }
      const a = -18.547 + i * 0.038;
      expect(clearPath(grid, p(a, 16.573), p(a, -6.199), 0.023), 'side ' + a).toBe(true);
    }
    expect(clearPath(grid, { x: 485.3, z: -3132.74 }, p(door, 0.765), 0.023)).toBe(true);
    for (const [x, d] of [
      ...edge,
      [-13.12, -19.414],
      [20.026, -19.414],
      [19.336, -21.063],
      [-14.087, -21.063],
      [door, level],
      [gate, level],
      [18.061, level],
      [-1.668, 0.591],
      [14.58, 0.55],
      [25.786, 0.587],
      [-7.865, -3.015],
    ])
      expect(grid.positionOpen(p(x, d)), x + ',' + d).toBe(false);
  }
  for (const x of [0, door, gate, 18.061]) expect(nav.positionOpen(p(x, 10.407))).toBe(false);
});

it('replaces only the old city block once the model has loaded', async () => {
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
    visit.shop.position.y = 16.722;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const frame = uRooms.value[old],
      size = uRoomSize.value[old];
    const inside = (u: number, d: number) => {
      const { x, z } = frontPoint(site, u, d);
      const back = (x - frame.x) * frame.z + (z - frame.y) * frame.w;
      return Math.abs((x - frame.x) * frame.w - (z - frame.y) * frame.z) < size.x && back < 0.44 && back > -size.w;
    };

    for (const [u, d] of [
      [-4.56, 0.03],
      [0, 0],
      [27.44, 0.02],
      [24.745, -6.32],
      [19.188, -19.4],
      [19.916, -19.4],
      [27.462, -6.04],
      [-13.313, -19.3],
    ])
      expect(inside(u, d)).toBe(true);
    for (const [u, d] of [
      [-13.87, -19.2],
      [0, -19.683],
      [28.681, -1.821],
      [0, 0.62],
    ])
      expect(inside(u, d)).toBe(false);
    expect(size.z).toBeGreaterThan(21.938);
    expect(size.z).toBeLessThan(22.64);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});
