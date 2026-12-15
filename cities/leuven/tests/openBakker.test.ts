import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { openBakker as site, openBakkerLocal, fittedFrontFixtures, frontPoint } from '../../../shared/fittedFronts.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer, '');
const p = (u: number, d = 0) => frontPoint(site, u, d);

const { left, right, door } = site;
it('reserves the 11.56 m stepped frontage under one name, including the flats beside the shop', async () => {
  const corner = p(right);
  expect(Math.hypot(corner.x + 1709.6875, corner.z + 3014.5625)).toBeLessThan(0.026);
  expect(openBakkerLocal(corner.x, corner.z).u).toBeCloseTo(7.1, 3);
  expect(right - left).toBeCloseTo(11.56, 3);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, , , x, z]) => x === site.x && z === site.z)).toEqual([
      ['De Open Bakker · Au Flan Breton', 'Schoolstraat', 'bakery', site.x, site.z, site.yaw, right - site.shopLeft],
    ]);
    for (const { x, z } of [p(left, -0.241), p(-3.215), p(-1.793), p(door), p(4.706), p(6.669), corner])
      expect(hasDisplay(x, z)).toBe(true);
    for (const { x, z } of [p(left - 1.189), p(right + 1.207), p(door, 1.31)]) expect(hasDisplay(x, z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('has unequal glazed bays, a door between them and an illuminated counter behind the window', async () => {
  const { scene } = await model();
  const names =
    'Board Bread Brick Counter Door Frames Glass Led Letters Machine Paving Privet Roof Screen Shutters Signs Tables Trough'.split(
      ' ',
    );
  checkBlender(scene, {
    metres: [11.643, 8.97, 11.234],
    tolerance: 0.011,
    parts: Object.fromEntries(names.map((k) => [site.file + '_' + k, 1])),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const hit = (u: number, y: number, d = 1.84) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(0, 0, -1)).intersectObject(scene);
  const part = (u: number, y: number, d?: number) => hit(u, y, d)[0].object.name;
  for (const x of [-0.517, door, 3.54]) {
    expect(part(x, 1.367, 0.22)).toBe('OpenBakker_Screen');
    expect(hit(x, 1.367, 0.22)[0].point.z).toBeCloseTo(-0.157, 2);
  }
  for (const x of [1.777, 2.951]) expect(part(x, 1.367)).toBe('OpenBakker_Door');
  expect(part(door, 0.361)).toBe('OpenBakker_Screen');
  expect(part(door, 2.589)).toBe('OpenBakker_Door');
  expect(part(-3.332, 2.164)).toBe('OpenBakker_Glass');
  expect(part(-1.821, 2.314)).toBe('OpenBakker_Machine');
  expect(part(-2.163, 0.831)).toBe('OpenBakker_Screen');
  expect(hit(-2.163, 0.831).some((h) => h.object.name === 'OpenBakker_Bread')).toBe(true);
  expect(hit(0.174, 1.241, 0.326).some((h) => h.object.name === 'OpenBakker_Bread')).toBe(true);
  expect(hit(0.123, 1.452, 0.282).some((h) => h.object.name === 'OpenBakker_Led')).toBe(true);
  expect(part(1.004, 4.903)).toBe('OpenBakker_Signs');
  for (const k of [-1, 1]) {
    const blade = new Raycaster(new Vector3(1.004 + k, 5.181, 0.605), new Vector3(-k, 0, 0)).intersectObject(scene);
    expect(blade[0].object.name).toBe('OpenBakker_Letters');
    expect(blade.some((h) => h.object.name === 'OpenBakker_Signs')).toBe(true);
  }
  for (const [u, h] of [
    [-1.26, 4.715],
    [2.124, 5.067],
    [5.385, 5.211],
  ])
    expect(part(u, h)).toBe('OpenBakker_Glass');
  expect(part(-1.21, 4.595)).toBe('OpenBakker_Shutters');
  expect(hit(-1.21, 4.595)[0].point.z).toBeGreaterThan(0.35);
  expect(part(-1.21, 5.784)).toBe('OpenBakker_Shutters');
  expect(part(3.017, 4.364)).toBe('OpenBakker_Brick');
  expect(part(5.773, 0.816)).toBe('OpenBakker_Signs');
  expect(part(0.226, 0.254, 4.2)).toBe('OpenBakker_Trough');
  expect(part(3.874, 0.739, 3.61)).toBe('OpenBakker_Board');
});

it('keeps 1.20 m along Schoolstraat and another 1.20 m past the tables to the door on both grids', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    const link = { x: -1706.61, z: -3007.03 };
    expect(clearPath(grid, link, p(door, 3.81), 0.025)).toBe(true);
    for (let i = 0; i <= 24; i++) {
      const d = 2.384 + 0.05 * i,
        u = door - 0.6 + i * 0.05;
      expect(clearPath(grid, p(left - 0.913, d), p(right + 0.774, d), 0.022), 'paving at ' + d).toBe(true);
      expect(clearPath(grid, p(u, 3.824), p(u, 0.574), 0.022), 'entrance at ' + u).toBe(true);
    }
    for (const [u, d] of [
      [-1.793, 0.719],
      [0.084, 0.713],
      [0.024, 1.653],
      [3.874, 1.62],
      [5.061, 0.713],
    ])
      expect(grid.positionOpen(p(u, d))).toBe(false);
    for (let i = 0; i <= 115; i++) expect(grid.positionOpen(p(left + i * 0.1))).toBe(false);
  }
});
it('opens the tile after the bakery loads and keeps its neighbours and roof', async () => {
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
    visit.shop.position.y = 28.907;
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
      [-3.254, -0.248],
      [door, 0],
      [4.23, 0.024],
      [-1.28, -2.208],
    ])
      expect(inside(u, d)).toBe(true);
    for (const [u, d] of [
      [left - 0.12, 0],
      [right + 0.163, 0],
      [0, -4.894],
    ])
      expect(inside(u, d)).toBe(false);
    expect(size.z).toBeGreaterThan(33.938);
    expect(size.z).toBeLessThan(34.15);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});
