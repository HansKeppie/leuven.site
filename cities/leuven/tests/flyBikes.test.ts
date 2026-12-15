import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { flyBikes as site, fittedFrontFixtures, frontPoint } from '../../../shared/fittedFronts.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer, '');
const p = (u: number, d = 0) => frontPoint(site, u, d);

const { left, right, door } = site;
it('keeps only the Fly bikes frontage and fits the party walls of number 46', async () => {
  const corner = p(left),
    end = p(right);
  expect(Math.hypot(corner.x + 2125.6875, corner.z + 2972.4375)).toBeLessThan(0.016);
  expect(Math.hypot(end.x + 2135.9375, end.z + 2970.3125)).toBeLessThan(0.016);
  expect(right - left).toBeCloseTo(10.46, 3);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, , , x, z]) => x === site.x && z === site.z)).toEqual([
      ['Fly bikes', 'Gebroeders Massantstraat', 'bicycle', site.x, site.z, site.yaw, right - left],
    ]);
    for (const { x, z } of [corner, end, p(door), p(-3.495), p(2.84)]) expect(hasDisplay(x, z)).toBe(true);
    for (const { x, z } of [p(left - 1.18), p(right + 1.1), p(door, 1.3)]) expect(hasDisplay(x, z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('has four cycles behind glass, a glazed door, three sashes and the central attic light', async () => {
  const { scene } = await model();
  const names = 'Cycles Door Footway Glass Led Letters Lime Piers Roof Room Sashes Screen Signs'.split(' ');
  checkBlender(scene, {
    metres: [10.46, 9.501, 10.159],
    tolerance: 0.003,
    parts: Object.fromEntries(names.map((k) => [site.file + '_' + k, 1])),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const hit = (u: number, y: number) =>
    new Raycaster(new Vector3(u, y, 1.87), new Vector3(0, 0, -1)).intersectObject(scene);
  const part = (u: number, y: number) => hit(u, y)[0].object.name;

  for (const u of [-3.476, -0.28, 2.916]) expect(part(u, 4.323)).toBe('FlyBikes_Glass');
  expect(part(-0.28, 7.631)).toBe('FlyBikes_Glass');
  expect(part(-0.28, 8.084)).toBe('FlyBikes_Roof');
  for (const u of [-4.311, -2.898, 1.485, 3.487]) {
    const hub = hit(u - 0.517, 1.208);
    expect(hub[0].object.name).toBe('FlyBikes_Screen');
    expect(hub.some((h) => h.object.name === 'FlyBikes_Cycles')).toBe(true);
    expect(part(u, 0.773)).toBe('FlyBikes_Lime');
  }
  expect(part(door, 0.747)).toBe('FlyBikes_Screen');
  expect(hit(door, 0.747)[0].point.z).toBeCloseTo(-0.113, 3);
  expect(part(-0.839, 1.091)).toBe('FlyBikes_Door');
  expect(part(0.294, 1.268)).toBe('FlyBikes_Piers');
  expect(part(-4.232, 3.511)).toBe('FlyBikes_Signs');
  expect(part(3.689, 3.248)).toBe('FlyBikes_Signs');
  for (const [low, high, y] of [
    [-4.148, -0.031, 3.33],
    [0.103, 3.567, 3.452],
    [-4.143, 3.598, 2.926],
  ]) {
    const letters = Array.from({ length: 110 }, (_, i) => part(low + ((high - low) * i) / 110, y));
    expect(letters.filter((k) => k === 'FlyBikes_Letters').length).toBeGreaterThan(12);
  }
  for (const x of [-4.896, -1.756, door, 2.147, 4.582]) {
    const kerb = new Raycaster(new Vector3(x, 1, 1.447), new Vector3(0, -1, 0)).intersectObject(scene)[0];
    expect(kerb.object.name).toBe('FlyBikes_Footway');
    expect(kerb.point.y).toBeCloseTo(0.035, 2);
  }
});

it('preserves the narrow footway past both displays and stops at the glass', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    expect(clearPath(grid, { x: -2131.91, z: -2975.23 }, p(door, 0.532), 0.035)).toBe(true);
    for (let i = 0; i <= 24; i++) {
      const d = 0.54 + 0.036 * i,
        u = door - 0.371 + 0.031 * i;
      expect(clearPath(grid, p(left, d), p(right, d), 0.024), 'footway ' + d).toBe(true);
      expect(clearPath(grid, p(u, 0.478), p(u, 3.12), 0.024), 'door ' + u).toBe(true);
    }
    expect(grid.positionOpen(p(left - 0.396, 0.091))).toBe(false);
    expect(grid.positionOpen(p(right + 0.557, -0.105))).toBe(false);
    for (let i = 0; i <= 209; i++) expect(grid.positionOpen(p(left + i * 0.05))).toBe(false);
  }
});

it('replaces only the shop to the original ridge after its model loads', async () => {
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
    visit.shop.position.y = 30.389;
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
      [-5.51, -8.62],
      [4.96, -8.6],
    ])
      expect(inside(u, d)).toBe(true);
    for (const [u, d] of [
      [left - 0.08, -1.86],
      [right + 0.08, 0],
      [0, -8.77],
    ])
      expect(inside(u, d)).toBe(false);
    expect(size.z).toBeGreaterThan(39.3125);
    expect(size.z).toBeLessThan(39.48);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});
