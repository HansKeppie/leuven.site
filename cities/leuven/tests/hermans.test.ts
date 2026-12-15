import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import {
  fittedFrontFixtures,
  fittedFrontSteps,
  frontPoint,
  hermans as site,
  hermansDoor,
  hermansLocal,
  hermansSide,
} from '../../../shared/fittedFronts.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer, '');
const p = (u: number, d = 0) => frontPoint(site, u, d);
const entrance = (d: number, u = 0) => frontPoint(hermansDoor, u, d);
const side = (t: number, d = 0) => frontPoint(hermansSide, -t, d);
const { left, right } = site;
it('turns the shop around the corner of Jozef Pierrestraat onto Patroonschapstraat', async () => {
  for (const [point, x, z] of [
    [p(left), 1617.125, -603.0625],
    [p(right), 1614, -600.25],
    [side(0), 1619.1875, -602.75],
    [side(hermansSide.span), 1627.3125, -588.75],
  ] as const)
    expect(Math.hypot(point.x - x, point.z - z)).toBeLessThan(0.028);
  expect(right - left).toBeCloseTo(4.224, 3);
  expect(hermansSide.span).toBeCloseTo(16.2, 2);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, , , x, z]) => x === site.x && z === site.z)).toEqual([
      ['Fietsen Hermans', 'Jozef Pierrestraat', 'bicycle', site.x, site.z, site.yaw, right - left],
    ]);
    for (const { x, z } of [p(left), p(right), p(0), entrance(0), side(1.13), side(6.11), side(10.21), side(15.96)])
      expect(hasDisplay(x, z)).toBe(true);
    for (const { x, z } of [p(right + 1.23), entrance(1.4), side(17.39)]) expect(hasDisplay(x, z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('carries the blue sign around both corners with separate windows, steps and two projecting banners', async () => {
  const { scene } = await model();
  const names = 'Boards Brick Casings Cycles Diagonal Door Glass Led Letters Posts Roof Room Screen Steps Trim'.split(
    ' ',
  );
  checkBlender(scene, {
    metres: [10.575, 6.489, 18.472],
    tolerance: 0.004,
    parts: Object.fromEntries(names.map((k) => [site.file + '_' + k, 1])),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const local = hermansLocal(site);
  const ray = (wall: typeof hermansDoor, x: number, y: number, d = 1.583) => {
    const point = frontPoint(wall, x, d);
    const { u, v } = local(point.x, point.z);
    const a = wall.yaw - site.yaw;
    return new Raycaster(new Vector3(u, y, v), new Vector3(-Math.sin(a), 0, -Math.cos(a))).intersectObject(scene);
  };
  const part = (...a: Parameters<typeof ray>) => ray(...a)[0].object.name;
  expect(part(hermansDoor, 0, 1.012)).toBe('Hermans_Screen');
  expect(part(hermansDoor, 0.438, 1.246)).toBe('Hermans_Door');
  expect(part(hermansDoor, -0.226, 4.35)).toBe('Hermans_Glass');
  expect(part(site, 0.735, 4.217)).toBe('Hermans_Glass');
  expect(part(site, -1.681, 4.597)).toBe('Hermans_Boards');
  expect(part(hermansSide, -0.532, 4.597)).toBe('Hermans_Boards');
  for (const t of [2.148, 6.173, 10.162, 13.43]) expect(part(hermansSide, -t, 4.266)).toBe('Hermans_Glass');
  expect(part(hermansSide, -6.173, 4.858)).toBe('Hermans_Trim');
  expect(part(hermansSide, -14.85, 1.668)).toBe('Hermans_Door');
  for (const [wall, hub, y] of [
    [site, -1.186, 1.128],
    [hermansSide, -2.875, 1.168],
    [hermansSide, -6.755, 1.49],
  ] as const) {
    const hits = ray(wall, hub, y);
    expect(hits[0].object.name).toBe('Hermans_Screen');
    expect(hits.some((h) => h.object.name === 'Hermans_Cycles')).toBe(true);
  }
  for (const [wall, start] of [
    [site, -1.614],
    [hermansSide, -3.747],
    [hermansSide, -15.31],
  ] as const) {
    const names = Array.from({ length: 83 }, (_, i) => part(wall, start + i * 0.038, 2.911));
    expect(names.filter((n) => n === 'Hermans_Letters').length).toBeGreaterThan(13);
    expect(names.filter((n) => n === 'Hermans_Boards').length).toBeGreaterThan(8);
  }
  for (const d of [0.039, 0.328, 0.382, 0.613]) {
    const q = entrance(d);
    const { u, v } = local(q.x, q.z);
    const step = new Raycaster(new Vector3(u, 1, v), new Vector3(0, -1, 0)).intersectObject(scene)[0];
    expect(step.object.name).toBe('Hermans_Steps');
    expect(site.base + step.point.y).toBeCloseTo(fittedFrontSteps(q.x, q.z)!, 3);
  }
});

it('keeps both pavements open and stops at the glass, street signs and parked bicycle', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    expect(clearPath(grid, { x: 1612.89, z: -604.62 }, p(0, 0.739), 0.032)).toBe(true);
    for (let i = 0; i <= 24; i++) {
      const d = 0.981 + i * 0.034;
      expect(clearPath(grid, side(0, d), side(16.19, d), 0.023), 'side ' + d).toBe(true);
      expect(clearPath(grid, p(left, d), p(right, d), 0.023), 'front ' + d).toBe(true);
      expect(clearPath(grid, p(left, d), entrance(d), 0.023)).toBe(true);
      expect(clearPath(grid, entrance(d), side(0, d), 0.023)).toBe(true);
      const u = -0.339 + i * 0.028;
      expect(clearPath(grid, entrance(0.344, u), entrance(2.181, u), 0.023)).toBe(true);
    }
    for (const q of [side(4.765, 0.324), side(7.819, 0.483), p(site.post[0], site.post[1]), entrance(0), p(0)])
      expect(grid.positionOpen(q)).toBe(false);
    for (let j = 0; j <= 161; j++) expect(grid.positionOpen(side(j * 0.1))).toBe(false);
  }
});

it('removes the old pitched roof only after loading and includes the projection above the service door', async () => {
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
    expect(uRoomCount.value).toBe(old + 2);
    const inside = (u: number, d: number) =>
      [old, old + 1].some((i) => {
        const frame = uRooms.value[i],
          size = uRoomSize.value[i];
        const { x, z } = p(u, d);
        const depth = (x - frame.x) * frame.z + (z - frame.y) * frame.w;
        return (
          Math.abs((x - frame.x) * frame.w - (z - frame.y) * frame.z) < size.x &&
          depth < 0.44 &&
          depth > -size.w &&
          size.z > 33.8125
        );
      });
    for (const [u, d] of [
      [left, 0],
      [right, 0],
      [-3.44, -1.59],
      [2.38, -8.46],
      [4.42, -16.37],
      [-0.15, -17.44],
      [-0.97, -16.34],
      [1.48, -15.98],
    ])
      expect(inside(u, d), [u, d].join(',')).toBe(true);
    for (const [u, d] of [
      [2.3, -1.1],
      [2.63, -8.46],
      [0.91, -17.5],
      [1.31, -19.16],
    ])
      expect(inside(u, d), [u, d].join(',')).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});
