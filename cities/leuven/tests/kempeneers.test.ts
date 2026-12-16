import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { fittedFrontFixtures, fittedFrontSteps, frontPoint, kempeneers as site } from '../../../shared/fittedFronts.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer, '');
const p = (u: number, d = 0) => frontPoint(site, u, d);
const { left, right, door, depth } = site;
it('corrects the shop name on its existing pin and covers the garage and side gable', async () => {
  for (const [point, x, z] of [
    [p(left), 1994.6875, 4823.125],
    [p(right), 1998.5625, 4809.8125],
    [p(10.08, -15.33), 1984.0625, 4804.875],
  ] as const)
    expect(Math.hypot(point.x - x, point.z - z)).toBeLessThan(0.055);
  expect(right - left).toBeCloseTo(13.825, 3);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, , , x, z]) => x === site.x && z === site.z)).toEqual([
      ['Bakkerij Kempeneers', 'Blandenstraat', 'bakery', site.x, site.z, site.yaw, right - left],
    ]);
    for (const { x, z } of [p(left), p(right), p(door), p(7), p(9.56, -4), p(9.93, -10), p(10.04, -14.25)])
      expect(hasDisplay(x, z)).toBe(true);
    for (const { x, z } of [p(left - 1.42), p(door, 1.336), p(11.25, -2.712)]) expect(hasDisplay(x, z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('has a bread machine, stepped glazing, corner display, raised garage and four upstairs windows', async () => {
  const { scene } = await model();
  const names = 'Bread Display Door Glass Led Letters Lime Machine Post Privet Roof Room Screen Signs Steps Trim'.split(
    ' ',
  );
  checkBlender(scene, {
    metres: [21.343, 8.8, 17.587],
    tolerance: 0.005,
    parts: Object.fromEntries(names.map((k) => [site.file + '_' + k, 1])),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const ray = (x: number, y: number, d = 1.583, a = 0) =>
    new Raycaster(new Vector3(x, y, d), new Vector3(-Math.sin(a), 0, -Math.cos(a))).intersectObject(scene);
  const part = (...a: Parameters<typeof ray>) => ray(...a)[0].object.name;
  const bread = ray(-3.215, 0.889);
  expect(bread[0].object.name).toBe('Kempeneers_Screen');
  expect(bread.some((h) => h.object.name === 'Kempeneers_Bread')).toBe(true);
  for (const [x, z] of [
    [-1.84, -1.556],
    [-0.418, -0.748],
    [door, -depth],
    [4.236, -0.053],
  ]) {
    const hits = ray(x, 1.473);
    expect(hits[0].object.name).toBe('Kempeneers_Screen');
    expect(hits[0].point.z).toBeCloseTo(z + 0.0035, 3);
  }
  expect(part(2.257, 1.29)).toBe('Kempeneers_Door');
  expect(ray(2.919, 0.576).some((h) => h.object.name === 'Kempeneers_Display')).toBe(true);
  for (const x of [-2.613, -0.636, 2.573, 6.389]) expect(part(x, 4.422)).toBe('Kempeneers_Glass');
  expect(part(7.424, 1.579)).toBe('Kempeneers_Trim');
  expect(part(11.246, 6.478, -4.88, Math.PI / 2)).toBe('Kempeneers_Lime');
  expect(part(11.246, 1.479, -4.88, -Math.PI / 2)).toBe('Kempeneers_Privet');
  for (const start of [-3.666, 1.196]) {
    const names = Array.from({ length: 110 }, (_, i) => part(start + i * 0.033, 3.019));
    expect(names.filter((n) => n === 'Kempeneers_Letters').length).toBeGreaterThan(10);
    expect(names.filter((n) => n === 'Kempeneers_Signs').length).toBeGreaterThan(37);
  }
  for (const [x, d] of [
    [door, 0.129],
    [door, -0.443],
    [-1.81, -0.572],
    [-1.81, -1.173],
  ]) {
    const q = p(x, d);
    const step = new Raycaster(new Vector3(x, 1, d), new Vector3(0, -1, 0)).intersectObject(scene)[0];
    expect(step.object.name).toBe('Kempeneers_Steps');
    expect(site.base + step.point.y).toBeCloseTo(fittedFrontSteps(q.x, q.z)!, 3);
  }
});

it('opens both recessed bays and the drive but stops at the glass, cabinet and hedge', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    expect(clearPath(grid, { x: 1999.8, z: 4819.97 }, p(door, 1.53), 0.032)).toBe(true);
    for (let i = 0; i <= 24; i++) {
      const d = 0.546 + i * 0.036;
      expect(clearPath(grid, p(-5.291, d), p(8.61, d), 0.023), 'path ' + d).toBe(true);
      const leftBay = -1.978 + i * 0.026;
      expect(clearPath(grid, p(leftBay, -1.078), p(leftBay, 2.79), 0.023)).toBe(true);
      const main = 1.809 + i * 0.043;
      expect(clearPath(grid, p(main, -0.384), p(main, 2.798), 0.023)).toBe(true);
      const drive = 10.677 + i * 0.061;
      expect(clearPath(grid, p(drive, -6.79), p(drive, 2.798), 0.023)).toBe(true);
    }
    for (const q of [
      p(-3.1),
      p(-1.732, -1.556),
      p(0, -0.748),
      p(0.657),
      p(door, -depth),
      p(4.209),
      p(7.338),
      p(9.109, 0.319),
      p(13.023, -3.212),
      p(-4.986, 1.842),
    ])
      expect(grid.positionOpen(q)).toBe(false);
  }
});

it('replaces the flat front and garage once loaded and keeps the rear workshop', async () => {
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
    visit.shop.position.y = site.base;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const frame = uRooms.value[old],
      size = uRoomSize.value[old];
    const inside = (u: number, d: number) => {
      const { x, z } = p(u, d);
      const back = (x - frame.x) * frame.z + (z - frame.y) * frame.w;
      return Math.abs((x - frame.x) * frame.w - (z - frame.y) * frame.z) < size.x && back < 0.44 && back > -size.w;
    };

    for (const [u, d] of [
      [left, -0.03],
      [right, 0.02],
      [9.58, -8.62],
      [10.08, -15.33],
    ])
      expect(inside(u, d)).toBe(true);
    for (const [u, d] of [
      [left - 0.08, -1.86],
      [10.32, -14.81],
      [0, -15.42],
    ])
      expect(inside(u, d)).toBe(false);
    expect(size.z).toBeGreaterThan(73);
    expect(size.z).toBeLessThan(73.145);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});
