import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import {
  fietsenBram as site,
  fietsenBramLocal,
  fittedFrontFixtures,
  frontPoint,
} from '../../../shared/fittedFronts.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer, '');
const p = (u: number, d = 0) => frontPoint(site, u, d);

const { left, right, door, depth, sideAngle: s } = site;
const side = (x: number, d = 0) => p(right + x * Math.cos(s) + d * Math.sin(s), -x * Math.sin(s) + d * Math.cos(s));

it('reserves the 9.29 m frontage and angled west display, clearing the doors on the larger generated block', async () => {
  const corner = p(left);
  expect(Math.hypot(corner.x + 3810.125, corner.z + 2575.4375)).toBeLessThan(0.026);
  expect(right - left).toBeCloseTo(9.29, 3);
  // The mapped edge begins 3 cm ahead of the model's straightened fascia.
  const length = Math.hypot(3.55, 10.4);
  expect(Math.abs(length - 11.02)).toBeLessThan(0.035);
  const turn = side(length);
  const local = fietsenBramLocal(turn.x, turn.z);
  expect(local.u).toBeCloseTo(8.38, 2);
  expect(local.v).toBeCloseTo(-10.4, 2);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, , , x, z]) => x === site.x && z === site.z)).toEqual([
      ['Fietsen Bram', 'Vilvoordsebaan', 'bicycle', site.x, site.z, site.yaw, right - left],
    ]);
    for (const { x, z } of [
      corner,
      p(door, -depth),
      p(right),
      p(9.12),
      p(9.19, -8.8),
      p(-4.42, -3),
      p(-4.41, -16),
      side(7.5),
      p(0.27, -17.21),
    ])
      expect(hasDisplay(x, z)).toBe(true);
    for (const { x, z } of [p(left - 1.189), p(door, 1.31), p(11.462, -9.984)]) expect(hasDisplay(x, z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('has a deep left entrance, raked glass and two banners framing the separate display on the west', async () => {
  const { scene } = await model();
  const names =
    'Cycles Door Flags Frames Helmets Led Letters Lime Paving Plinths Posts Prints Privet Screen Soffit'.split(' ');
  checkBlender(scene, {
    metres: [20.364, 5.856, 24.995],
    tolerance: 0.011,
    parts: Object.fromEntries(names.map((k) => [site.file + '_' + k, 1])),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const hit = (u: number, y: number, d = 1.84, a = 0) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(-Math.sin(a), 0, -Math.cos(a))).intersectObject(scene);
  const part = (u: number, y: number) => hit(u, y)[0].object.name;
  expect(part(-4.137, 1.155)).toMatch(/FietsenBram_(Letters|Door)/);
  expect(part(-4.037, 3.825)).toBe('FietsenBram_Lime');
  expect(part(door, 1.217)).toBe('FietsenBram_Screen');
  expect(hit(door, 1.217)[0].point.z).toBeCloseTo(-depth, 2);
  expect(part(door, 2.23)).toBe('FietsenBram_Door');
  expect(part(-1.346, 2.417)).toBe('FietsenBram_Soffit');
  const inside = hit(-0.334, 2.986)[0],
    outside = hit(3.233, 2.986)[0];
  expect(inside.object.name).toBe('FietsenBram_Screen');
  expect(outside.object.name).toBe('FietsenBram_Screen');
  expect(outside.point.z - inside.point.z).toBeCloseTo(((3.233 + 0.334) * 2.154) / 4.984, 3);
  const west = (x: number, y: number) =>
    hit(right + x * Math.cos(s) + 2 * Math.sin(s), y, -x * Math.sin(s) + 2 * Math.cos(s), s);
  expect(west(3.174, 2.929)[0].object.name).toBe('FietsenBram_Prints');
  expect(west(7.371, 3.175)[0].object.name).toBe('FietsenBram_Screen');
  expect(hit(10.61, 2.157, -13, Math.PI / 2)[0].object.name).toBe('FietsenBram_Prints');
  const count = (sample: (i: number) => ReturnType<typeof hit>, name: string) =>
    Array.from({ length: 96 }, (_, i) => sample(i).some((h) => h.object.name === name)).filter(Boolean).length;
  expect(count((i) => west(6.43 + 0.042 * i, 1.723), 'FietsenBram_Cycles')).toBeGreaterThan(7);
  expect(count((i) => hit(-0.995 + 0.046 * i, 1.141), 'FietsenBram_Helmets')).toBeGreaterThan(9);
  expect(count((i) => hit(-3.704 + 0.018 * i, 5.192), 'FietsenBram_Letters')).toBeGreaterThan(15);
});

it('keeps 1.20 m of passage up to the entrance and past both displays as well as a clear roadside pavement', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    const link = { x: -3814.43, z: -2579.63 };
    expect(clearPath(grid, link, p(door, 1.804), 0.025)).toBe(true);
    for (let i = 0; i <= 24; i++) {
      const d = 1.167 + 0.05 * i,
        u = -3.382 + i * 0.05;
      expect(clearPath(grid, p(-4.59, d), p(5.299, d), 0.022), 'apron ' + d).toBe(true);
      expect(clearPath(grid, p(-9, d + 7), p(10, d + 7), 0.022), 'footway ' + d).toBe(true);
      expect(clearPath(grid, p(u, 3), p(u, -1.632), 0.022), 'recess ' + u).toBe(true);
      expect(clearPath(grid, side(0, d), side(10.592, d), 0.022), 'west ' + d).toBe(true);
    }
    for (const point of [
      p(door, -depth),
      p(-1.338),
      p(-1.742, -0.437),
      p(3.287, 0.414),
      p(1.322, 2.946),
      p(1.539, 4.266),
      p(2.264, 5.842),
      side(3.437),
      side(8.012),
      p(8.38, -10.4),
      p(9.21, -10.79),
    ])
      expect(grid.positionOpen(point)).toBe(false);
    for (let i = 0; i <= 50; i++)
      expect(grid.positionOpen(p(-1.104 + (i * 4.984) / 50, -depth + (i * 2.154) / 50))).toBe(false);
  }
});
it('removes the overlapping tile block and pitched roof only after the showroom loads', async () => {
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
    visit.shop.position.y = 31.312;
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
      [-4.46, -0.02],
      [9.12, 0.08],
      [9.27, -17.18],
      [-4.31, -17.29],
      [2.36, -4.79],
      [2.45, -12.42],
    ])
      expect(inside(u, d)).toBe(true);
    for (const [u, d] of [
      [left - 0.18, 0],
      [9.726, 0],
      [0, -17.871],
    ])
      expect(inside(u, d)).toBe(false);
    expect(size.z).toBeGreaterThan(35.625);
    expect(size.z).toBeLessThan(36);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});
