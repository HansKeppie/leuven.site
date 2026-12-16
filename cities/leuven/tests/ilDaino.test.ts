import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { fittedFrontFixtures, frontPoint, ilDaino as site } from '../../../shared/fittedFronts.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer, '');
const p = (u: number, d = 0) => frontPoint(site, u, d);
const { left, right, door, sign, outline } = site;

it('fits GRB 739894 and corrects the name at number 74 without renaming the other Waversebaan site', async () => {
  const corners = [
    [-2168.137, 4036.281],
    [-2167.291, 4024.366],
    [-2175.411, 4023.61],
    [-2179.169, 4023.65],
    [-2179.538, 4031.704],
    [-2175.982, 4031.714],
    [-2176.181, 4035.576],
  ];
  for (const [i, [x, z]] of corners.entries()) {
    const [u, d] = outline[i];
    const q = p(u, d);
    expect(Math.hypot(q.x - x, q.z - z), String(i)).toBeLessThan(0.002);
  }
  expect(right - left).toBeCloseTo(11.944, 3);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, , , x, z]) => x === site.x && z === site.z)).toEqual([
      ['Il Daino', 'Waversebaan', 'restaurant', site.x, site.z, site.yaw, right - left],
    ]);
    expect(shops.some(([name, street]) => street === 'Waversebaan' && name === 'FØMAR')).toBe(true);
    for (const [u, d] of [
      [-6.02, 0.01],
      [0, 0],
      [6.08, 0.03],
      [6.127, -5.918],
      [6.17, -11.89],
      [-5.93, -11.96],
      [-5.966, -7.703],
      [0, -11.941],
    ]) {
      const q = p(u, d);
      expect(hasDisplay(q.x, q.z), u + ',' + d).toBe(true);
    }
    for (const q of [p(0, 3.126), p(13.955, 0.912), p(-13.306, -1.648)]) expect(hasDisplay(q.x, q.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('keeps the pizza hatch below the lean-to, distinct from the timber door, window boxes and projecting name', async () => {
  const { scene } = await model();
  const names =
    'Brick Dining Entrance FineGravel Footway Gable Garden Glass Hatch Joinery Led Lighting Lime Privet Rear Screen Screens Signs Table Terrace Tile'.split(
      ' ',
    );
  checkBlender(scene, {
    metres: [16.317, 9.269, 21.489],
    tolerance: 0.005,
    parts: Object.fromEntries(names.map((k) => [site.file + '_' + k, 1])),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const ray = (x: number, y: number, d = 3, s = 0) =>
    new Raycaster(new Vector3(x, y, d), new Vector3(s, 0, s ? 0 : -1)).intersectObject(scene);
  const photo = (...args: Parameters<typeof ray>) => ray(...args)[0].object.name;
  expect(photo(door, 0.592)).toBe('IlDaino_Entrance');
  expect(photo(door, 2.724)).toBe('IlDaino_Screen');
  expect(photo(0.965, 1.477)).toBe('IlDaino_Hatch');
  expect(photo(-3.872, 1.543)).toBe('IlDaino_Hatch');
  expect(photo(-3.872, 2.675)).toBe('IlDaino_Lime');
  for (const u of [-0.411, 4.353]) {
    expect(photo(u, 1.019)).toBe('IlDaino_Garden');
    expect(photo(u, 4.726)).toBe('IlDaino_Glass');
  }
  const inside = ray(3.811, 1.747).map((r) => r.object.name);
  expect(inside[0]).toBe('IlDaino_Screen');
  expect(inside).toContain('IlDaino_Dining');
  expect(photo(4.343, 0.767)).toBe('IlDaino_Table');
  expect(photo(5.823, 0.412)).toBe('IlDaino_Screens');
  for (const s of [-1, 1]) {
    for (const h of [3.27, 4.47, 5.91]) {
      const hit = ray(sign + 4 * s, h, 0.861, -s)[0];
      expect(hit.object.name).toBe('IlDaino_Signs');
      expect(hit.distance).toBeCloseTo(3.9, 1);
    }
    expect(photo(-4.291 + 2 * s, 2.671, 0.418, -s)).toBe('IlDaino_Signs');
  }
  expect(photo(9.934, 7.649, -4.032, -1)).toBe('IlDaino_Gable');
  expect(photo(9.934, 2.146, -4.032, -1)).toBe('IlDaino_Lime');
  expect(photo(-8.895, 1.45, -6.293, 1)).toBe('IlDaino_Joinery');
});

it('lets walkers pass both windbreaks, visit the menu and circle the restaurant and terrace', () => {
  const nav = playableGrid(),
    bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let i = 0; i < 25; i++) {
      const v = 2.788 + 0.042 * i,
        x = door + 0.02 * (i - 12),
        drive = -7.278 - 0.093 * i,
        street = 7.288 + 0.077 * i,
        yard = -19.122 - 0.054 * i;
      expect(clearPath(grid, p(-8.248, v), p(9.317, v), 0.023), 'pavement ' + v).toBe(true);
      expect(clearPath(grid, p(x, 4.268), p(x, 0.867), 0.023), 'door ' + x).toBe(true);
      expect(clearPath(grid, p(drive, 2.983), p(drive, -19.785), 0.023), 'drive ' + drive).toBe(true);
      expect(clearPath(grid, p(street, 4.223), p(street, -19.727), 0.023), 'side ' + street).toBe(true);
      expect(clearPath(grid, p(-9.141, yard), p(8.788, yard), 0.023), 'yard ' + yard).toBe(true);
    }
    expect(clearPath(grid, { x: -2163.72, z: 4030.6 }, p(0.966, 0.798), 0.023)).toBe(true);
    for (const [u, d] of [
      ...outline,
      [door, 0.217],
      [-3.91, 0.094],
      [3.763, 0.866],
      [4.451, 0.838],
      [5.139, 0.839],
      [-5.891, 1.279],
      [5.823, 1.275],
      [-5.982, 2.266],
      [-5.574, 1.385],
      [-5.73, -14.25],
      [0, -17.937],
      [5.681, -16.45],
    ])
      expect(grid.positionOpen(p(u, d)), u + ',' + d).toBe(false);
  }
});

it('opens only the old building under the two slopes, once the new model is ready', async () => {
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
    visit.shop.position.y = 47.702;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const frame = uRooms.value[old],
      size = uRoomSize.value[old];
    const inside = (u: number, d: number) => {
      const { x, z } = p(u, d);
      const back = (x - frame.x) * frame.z + (z - frame.y) * frame.w;
      return Math.abs((x - frame.x) * frame.w - (z - frame.y) * frame.z) < size.x && back < 0.44 && back > -size.w;
    };
    expect(size.y).toBeLessThan(43.4375);
    expect(size.z).toBeGreaterThan(51.5625);
    for (const [u, d] of [
      [-5.93, -11.96],
      [6.17, -11.89],
      [6.08, 0.03],
      [-6.02, 0.01],
      [-2.56, -6],
      [2.77, -5.94],
    ])
      expect(inside(u, d)).toBe(true);
    for (const [u, d] of [
      [-13.302, -1.649],
      [13.945, 0.916],
      [-7.43, 0],
      [0, -12.63],
      [7.1, -1.726],
    ])
      expect(inside(u, d)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});
