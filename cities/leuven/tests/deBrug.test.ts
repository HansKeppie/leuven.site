import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { fittedFrontFixtures, frontPoint, deBrug as site, deBrugWall } from '../../../shared/fittedFronts.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer, '');
const p = (u: number, d = 0) => frontPoint(deBrugWall, u, d);
const { left, split, right, level, frituur, door, edge } = deBrugWall;

it('fits GRB 2465745 and 5399443 and suppresses the straight tile windows around the turn', async () => {
  for (const [u, d, x, z] of [
    [-10.406, level, -593.82, -4856.827],
    [left, level, -593.223, -4861.257],
    [split, level, -592.644, -4866.012],
    [4.855, level, -591.886, -4871.965],
    [right, level, -591.186, -4877.452],
    [edge[2][0], edge[2][1], -590.821, -4880.443],
    [edge[8][0], edge[8][1], -591.842, -4882.488],
    [edge[9][0], edge[9][1], -604.682, -4890.184],
  ]) {
    const q = p(u, d);
    expect(Math.hypot(q.x - x, q.z - z), String(u)).toBeLessThan(0.021);
  }
  expect(split - left).toBeCloseTo(4.791, 3);
  expect(right - split).toBeCloseTo(11.532, 3);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, , , x, z]) => x === site.x && z === site.z)).toEqual([
      ["Frituur 'De Brug'", 'Wijgmaalsesteenweg', 'fast_food', site.x, site.z, site.yaw, right - left],
    ]);
    for (const [u, d] of [
      [-19.96, -11],
      [-19.96, -4],
      [-19.97, 0],
      [-10, 0],
      [left, 0],
      [0, 0],
      [door, 0],
      [right, 0],
      [12.52, 0],
      [15.11, -1.26],
      [17.74, -8.818],
      [18.65, -11.42],
    ]) {
      const q = frontPoint(site, u, d);
      expect(hasDisplay(q.x, q.z), u + ',' + d).toBe(true);
    }
    for (const q of [p(0, 3.8), p(21.782, -2.613), p(-22.51, 0)]) expect(hasDisplay(q.x, q.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('keeps the menu on the service shutter and the lettered door between the restaurant windows', async () => {
  const { scene } = await model();
  const names =
    'Arcade Corner Door Fascia Footway Frituur Houses Letters Menus Metal Render Roof Shutters Signs Sills Tile Upper Vaartdijk'.split(
      ' ',
    );
  checkBlender(scene, {
    metres: [41.646, 9.224, 20.269],
    tolerance: 0.005,
    parts: Object.fromEntries(names.map((k) => [site.file + '_' + k, 1])),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const ray = (x: number, y: number, d = 10, a = 0) => {
    const delta = deBrugWall.yaw - site.yaw;
    const origin = new Vector3(x, y, d).applyAxisAngle(new Vector3(0, 1, 0), delta);
    return new Raycaster(origin, new Vector3(-Math.sin(a + delta), 0, -Math.cos(a + delta))).intersectObject(scene);
  };
  const hit = (...args: Parameters<typeof ray>) => ray(...args)[0];
  const slat = hit(frituur, 1.127);
  expect(slat.object.name).toBe('DeBrug_Frituur');
  expect(slat.distance).toBeCloseTo(10 - level + 0.038, 3);
  for (const x of [frituur, -2.917, 4.134]) expect(hit(x, 1.571).object.name).toBe('DeBrug_Menus');
  expect(hit(door, 1.605).object.name).toBe('DeBrug_Door');
  for (const x of [0.75, 5.596, 8.192]) expect(hit(x, 1.44).object.name).toBe('DeBrug_Shutters');
  for (const x of [-4.029, 0.643, 3.116, 5.728, 8.373]) expect(hit(x, 4.319).object.name).toBe('DeBrug_Upper');
  for (const x of [-2.832, 3.167, 8.423]) {
    const row = Array.from({ length: 17 }, (_, j) => hit(x + (j - 8) * 0.041, 2.939));
    expect(row.some((r) => r.object.name === 'DeBrug_Letters')).toBe(true);
    expect(row.every((r) => ['DeBrug_Letters', 'DeBrug_Fascia'].includes(r.object.name))).toBe(true);
  }
  expect(hit(9.317, 1.18).object.name).toBe('DeBrug_Signs');
  expect(hit(17.634, 1.29, -4.032, Math.PI / 2).object.name).toBe('DeBrug_Vaartdijk');
});

it('allows a walk past the parking pole and up to both entrances, including on the fallback grid', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let i = 0; i < 25; i++) {
      const d = 0.343 + i * 0.039;
      expect(clearPath(grid, p(-17.862, d), p(14.578, d), 0.023), 'along ' + d).toBe(true);
      for (const x of [door, frituur]) {
        const u = x + (i - 12) * 0.029;
        expect(clearPath(grid, p(u, 3.77), p(u, -0.28), 0.023), 'door ' + u).toBe(true);
      }
      const a = 16.547 + i * 0.038;
      expect(clearPath(grid, p(a, -2.219), p(a + 5.661, -15.1), 0.023), 'side ' + a).toBe(true);
    }
    expect(clearPath(grid, { x: -587.59, z: -4866.57 }, p(door, 0.093), 0.023)).toBe(true);
    for (const [x, d] of [
      ...edge,
      [door, level],
      [frituur, level],
      [-5.824, -0.742],
      [2.146, -0.742],
      [9.317, 1.874],
      [9.789, -0.596],
      [-10.711, -0.604],
    ])
      expect(grid.positionOpen(p(x, d)), x + ',' + d).toBe(false);
  }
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
    visit.shop.position.y = 19.864;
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
      [-19.98, 0],
      [-5.111, 0],
      [0, 0],
      [12.49, 0],
      [15.11, -1.26],
      [15.42, -2.61],
    ])
      expect(inside(u, d)).toBe(true);
    for (const [u, d] of [
      [-20.19, 0],
      [0, -3.488],
      [16.681, -1.821],
      [0, 0.62],
    ])
      expect(inside(u, d)).toBe(false);
    expect(size.z).toBeGreaterThan(23.5);
    expect(size.z).toBeLessThan(24.07);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});
