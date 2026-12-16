import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { fittedFrontFixtures, frontPoint, kreatos as site } from '../../../shared/fittedFronts.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer, '');
const p = (u: number, d = 0) => frontPoint(site, u, d);

it('follows the rounded GRB 2901354 corner and retires the square brick front and side plate', async () => {
  const anchors = [
    [0, 1134.616, -467.252],
    [1, 1137.091, -469.12],
    [2, 1138.811, -470.417],
    [3, 1139.539, -471.504],
    [4, 1139.74, -471.989],
    [5, 1139.722, -472.437],
    [6, 1139.524, -472.852],
    [7, 1138.836, -473.278],
    [8, 1136.452, -475.641],
    [9, 1135.845, -476.243],
    [13, 1129.895, -482.141],
    [14, 1125.878, -479.136],
  ];
  for (const [i, x, z] of anchors) {
    const [u, d] = site.walls[i];
    const q = p(u, d);
    expect(Math.hypot(q.x - x, q.z - z), String(i)).toBeLessThan(0.002);
  }
  expect(Math.hypot(7.928 + 4.522, 2.163 - 0.297)).toBeCloseTo(12.589, 2);
  expect(Math.atan2(2.163 - 0.297, 7.928 + 4.522)).toBeCloseTo(site.turn, 4);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, , , x, z]) => x === site.x && z === site.z)).toEqual([
      ['Kreatos', 'Diestsesteenweg', 'hairdresser', site.x, site.z, site.yaw, site.right - site.left],
    ]);
    for (const [u, d] of [
      [-6.833, -4.793],
      [-6.826, -0.042],
      [-5.224, -0.22],
      [-0.086, 0],
      [6.244, -0.026],
      [7.897, -1.47],
      [4.756, -1.764],
      [site.door, -2.389],
    ]) {
      const q = p(u, d);
      expect(hasDisplay(q.x, q.z), u + ',' + d).toBe(true);
    }
    for (const q of [p(0, 2.535), p(-6.841, -8.554), p(10.536, -2.161), p(-8.454, -1.925)])
      expect(hasDisplay(q.x, q.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('puts the door at the right of three panes, below the red transom, with the smaller sign facing IJzerenwegstraat', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [16.6755, 11.473, 9.6645],
    tolerance: 0.005,
    parts: Object.fromEntries(
      'Shell Zinc Galleries Glass FlatRoof Entrance Screen Letters Salon Signs'
        .split(' ')
        .map((name) => [site.file + '_' + name, 1]),
    ),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const ray = (x: number, y: number, d = 4, s = 0) =>
    new Raycaster(new Vector3(x, y, d), new Vector3(s, 0, s ? 0 : -1)).intersectObject(scene);
  const first = (...args: Parameters<typeof ray>) => ray(...args)[0].object.name;
  expect(
    ray(0, 0.44)
      .slice(0, 2)
      .map((h) => h.object.name),
  ).toEqual(['Kreatos_Screen', 'Kreatos_Salon']);
  expect(first(-4.001, 1.617)).toBe('Kreatos_Letters');
  expect(first(1.22, 2.61)).toBe('Kreatos_Letters');
  expect(first(3.493, 1.62)).toBe('Kreatos_Screen');
  expect(first(7.302, 2.577)).toBe('Kreatos_Letters');
  expect(first(site.door, 1.307)).toBe('Kreatos_Screen');
  const handle = ray(6.951, 0.884)[0];
  expect(handle.object.name).toBe('Kreatos_Entrance');
  expect(handle.point.z).toBeCloseTo(-2.166, 2);
  expect(first(2.566, 4.478)).toBe('Kreatos_Zinc');
  for (const [x, y] of [
    [2.1, 4.987],
    [-0.07, 8.203],
    [6.225, 4.167],
    [6.203, 7.44],
  ])
    expect(first(x, y)).toBe('Kreatos_Glass');
  expect(first(-9, 1.365, -0.59, 1)).toBe('Kreatos_Screen');
  expect(first(-9, 2.126, -4.498, 1)).toBe('Kreatos_Letters');
  expect(first(-9, 2.757, -2.137, 1)).toBe('Kreatos_Signs');
  expect(first(-5.553, 2.639)).toBe('Kreatos_Signs');
  // The roof plant and the shop ceiling must stay inside the parapet.
  for (const [h, d] of [
    [2.878, -3.63],
    [10.749, -4.34],
  ]) {
    const traces = ray(-9, h, d, 1);
    expect(traces.length).toBeGreaterThan(0);
    expect(traces[0].point.x).toBeGreaterThan(-6.961);
  }
});

it('hides the old gable only when the salon arrives and keeps the neighbouring roof', async () => {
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
    visit.shop.position.y = 25.787;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const f = uRooms.value[old],
      size = uRoomSize.value[old];
    const inside = (u: number, d: number) => {
      const { x, z } = p(u, d);
      const back = (x - f.x) * f.z + (z - f.y) * f.w;
      return Math.abs((x - f.x) * f.w - (z - f.y) * f.z) < size.x && back < 0.44 && back > -size.w;
    };
    expect(size.y).toBeLessThan(21.625);
    expect(size.z).toBeGreaterThan(33.375);
    for (const [u, d] of [
      [-6.8, 0],
      [7.93, 0],
      [-6.84, -7.28],
      [7.94, -7.33],
      [7.94, -3.66],
    ])
      expect(inside(u, d)).toBe(true);
    for (const [u, d] of [
      [-6.913, -0.127],
      [8.013, -2.184],
      [-6.711, -7.423],
      [7.845, -7.643],
    ])
      expect(inside(u, d)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('allows a continuous turn between the display and the signs and an approach to the handle', () => {
  const details = JSON.parse(readFileSync(dir + 'dressing.json', 'utf8'));
  const crossing = { x: 1144.21, z: -470.33, yaw: 0.627 };
  const duplicate = { ...site.duplicateCrossing, yaw: 0.654 };
  expect(details).toContainEqual(['crossing', crossing.x, crossing.z, crossing.yaw, 20147]);
  expect(details).toContainEqual(['crossing', duplicate.x, duplicate.z, duplicate.yaw, 34693]);
  const nav = playableGrid(),
    bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    // The overlap at the window comes from a second crossing item.
    // The remaining landing must be clear across its full 1.3 m.
    expect(grid.positionOpen(frontPoint(duplicate, -0.643, -4.071))).toBe(false);
    for (let i = 0; i <= 26; i++) {
      const along = (i - 13) * 0.05;
      expect(clearPath(grid, frontPoint(crossing, along, -4.095), frontPoint(crossing, along, 3.8), 0.023)).toBe(true);
    }
    for (let i = 0; i < 25; i++) {
      const d = 0.754 + i * 0.022,
        side = -7.556 - i * 0.015,
        door = site.door + (i - 12) * 0.024;
      const front = (u: number) => p(u, d - 0.967 - u * 0.15);
      expect(clearPath(grid, front(7.311), front(-4.544), 0.023), 'display ' + d).toBe(true);
      expect(clearPath(grid, p(door, 0.605), p(door, -1.652), 0.023), 'door ' + door).toBe(true);
      expect(clearPath(grid, front(-4.544), p(-5.641, d), 0.023), 'glass ' + d).toBe(true);
      expect(clearPath(grid, p(-5.641, d), p(-6.986, d - 0.497), 0.023), 'turn ' + d).toBe(true);
      expect(clearPath(grid, p(-6.986, d - 0.497), p(side, -1.333), 0.023), 'curve ' + side).toBe(true);
      expect(clearPath(grid, p(side, -1.333), p(side, -3.748), 0.023), 'street sign ' + side).toBe(true);
      expect(clearPath(grid, p(side, -3.748), p(side - 0.513, -7.615), 0.023), 'cabinets ' + side).toBe(true);
    }
    for (const [u, d] of [
      ...site.walls,
      [-6.843, -7.782],
      [-5.426, 1.973],
      [-8.513, -2.19],
      [-7.135, -5.631],
      [site.door, -2.389],
    ])
      expect(grid.positionOpen(p(u, d)), u + ',' + d).toBe(false);
  }
});
