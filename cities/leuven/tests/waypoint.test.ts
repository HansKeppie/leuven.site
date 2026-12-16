import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { fittedFrontFixtures, frontPoint, waypoint as site } from '../../../shared/fittedFronts.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer, '');
const p = (u: number, d = 0) => frontPoint(site, u, d);

it('follows the stone corner and both GRB wings without adding extra shops', async () => {
  const corners = [
    [-1251.877, 334.095],
    [-1252.664, 331.954],
    [-1244.594, 328.953],
    [-1234.321, 325.133],
    [-1228.144, 322.837],
    [-1228.383, 322.084],
    [-1223.829, 320.416],
    [-1226.256, 313.46],
    [-1226.016, 313.374],
    [-1228.061, 307.537],
    [-1231.492, 297.75],
  ];
  for (const [i, [x, z]] of corners.entries()) {
    const [u, d] = site.walls[i];
    const q = p(u, d);
    expect(Math.hypot(q.x - x, q.z - z), String(i)).toBeLessThan(0.002);
  }
  expect(site.right - site.left).toBeCloseTo(7.367, 3);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, , , x, z]) => x === site.x && z === site.z)).toEqual([
      ['Waypoint', 'Herestraat', 'gps_and_communication', site.x, site.z, site.yaw, site.right - site.left],
    ]);
    // Wall anchors in the source tile include a second display on the entrance,
    // a mailbox on the sports panel and an old doorway in the projected wall.
    for (const [u, d] of [
      [-3.8, -2.4],
      [-4.87, -17.93],
      [-7.34, -24.16],
      [8.29, 0.21],
      [-3.68, 0],
      [3.705, 0],
      [-4.64, -11.89],
      [-4.82, -20.47],
    ]) {
      const q = p(u, d);
      expect(hasDisplay(q.x, q.z), u + ',' + d).toBe(true);
    }
    for (const q of [p(0, 3.126), p(14, 0.31), p(-7.58, -34.13), p(-5.96, -2.364)])
      expect(hasDisplay(q.x, q.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('puts the pull handle on Tervuursesteenweg, with a continuous picture window and no central door on Herestraat', async () => {
  const { scene } = await model();
  const names =
    'Annex Athletes Balconies Cladding Crossing Entrance Flag FlatRoof Glass Letters Screen Shop Sports Stonework'.split(
      ' ',
    );
  checkBlender(scene, {
    metres: [27.731, 18.862, 34.21],
    tolerance: 0.005,
    parts: Object.fromEntries(names.map((k) => [site.file + '_' + k, 1])),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const ray = (x: number, y: number, d = 4, s = 0) =>
    new Raycaster(new Vector3(x, y, d), new Vector3(s, 0, s ? 0 : -1)).intersectObject(scene);
  const photo = (...args: Parameters<typeof ray>) => ray(...args)[0].object.name;
  expect(photo(-2.63, 1.37)).toBe('Waypoint_Athletes');
  expect(photo(2.65, 2.613)).toBe('Waypoint_Athletes');
  expect(
    ray(0, 0.44)
      .slice(0, 2)
      .map((h) => h.object.name),
  ).toEqual(['Waypoint_Screen', 'Waypoint_Shop']);
  expect(photo(-3.362, 3.329)).toBe('Waypoint_Letters');
  expect(
    ray(2.566, 4.478)
      .slice(0, 2)
      .map((h) => h.object.name),
  ).toEqual(['Waypoint_Screen', 'Waypoint_Glass']);
  expect(photo(-0.07, 8.203)).toBe('Waypoint_Glass');
  expect(photo(2.182, 8.427)).toBe('Waypoint_Stonework');
  const handle = ray(-7, 1.365, -0.59, 1)[0];
  expect(handle.object.name).toBe('Waypoint_Entrance');
  expect(handle.point.x).toBeCloseTo(-3.884, 2);
  expect(photo(-7, 1.31, site.door, 1)).toBe('Waypoint_Screen');
  expect(photo(-7, 2.479, -2.523, 1)).toBe('Waypoint_Sports');
  expect(photo(-7, 3.421, -2.185, 1)).toBe('Waypoint_Letters');
  expect(photo(-7, 1.811, -19.167, 1)).toBe('Waypoint_Athletes');
  expect(photo(-7, 2.126, -14.498, 1)).toBe('Waypoint_Screen');
  expect(photo(5.671, 1.44)).toBe('Waypoint_Flag');
  // From beside the cyclist, the 25 cm step in the wall should close
  // against the metal frame all the way down to the footway.
  for (const height of [0.145, 0.513, 1.63, 2.879]) {
    const jamb = ray(3.43, height, 0.157, 1)[0];
    expect(jamb.object.name).toBe('Waypoint_Entrance');
    expect(jamb.point.x).toBeCloseTo(site.right - 0.009, 3);
  }
});

it('opens both existing blocks only after loading and preserves the brick walls at either end', async () => {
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
    visit.shop.position.y = 40.551;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 2);
    const inside = (u: number, d: number) => {
      const { x, z } = p(u, d);
      return [old, old + 1].some((i) => {
        const f = uRooms.value[i],
          size = uRoomSize.value[i];
        const back = (x - f.x) * f.z + (z - f.y) * f.w;
        return (
          size.y < 36.5 &&
          size.z > 51.625 &&
          Math.abs((x - f.x) * f.w - (z - f.y) * f.z) < size.x &&
          back < 0.44 &&
          back > -size.w
        );
      });
    };
    for (const [u, d] of [
      [-3.69, 0.02],
      [20.27, 0.22],
      [20.09, -14.67],
      [10.24, -14.52],
      [-4.51, -4.84],
      [-7.12, -16.93],
      [-7.26, -24.13],
      [10.08, -24.51],
      [-7.34, -30.92],
      [-7.39, -31.395],
    ])
      expect(inside(u, d), u + ',' + d).toBe(true);
    for (const [u, d] of [
      [-7.52, -36.86],
      [-7.44, -31.44],
      [-18.93, 2.92],
      [20.39, 0.22],
      [-7.03, -4.86],
    ])
      expect(inside(u, d)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('keeps the approach between the crossing and the window clear round to the side handle and the second display', () => {
  const nav = playableGrid(),
    bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let i = 0; i < 25; i++) {
      const d = 0.815 + i * 0.043,
        u = -5.511 - i * 0.024,
        end = -5.669 - i * 0.033,
        door = site.door + (i - 12) * 0.032;
      expect(clearPath(grid, p(3.806, d), p(u, d), 0.023), 'front ' + d).toBe(true);
      expect(clearPath(grid, p(u, d), p(u, -6.041), 0.023), 'corner ' + u).toBe(true);
      expect(clearPath(grid, p(u, door), p(-4.417, door), 0.023), 'door ' + door).toBe(true);
      expect(clearPath(grid, p(end, -5.854), p(end, -30.176), 0.023), 'wing ' + end).toBe(true);
      expect(clearPath(grid, p(3.674, 1.917 + i * 0.018), p(8.771, 1.917 + i * 0.018), 0.023), 'flag ' + i).toBe(true);
    }
    for (const [u, d] of [
      ...site.walls,
      [-3.68, site.door],
      [-4.812, -19.718],
      [0, 0],
      [4.699, 1.185],
      [-6.507, 0.655],
      [2.095, 2.663],
      ...site.bollards.map((x) => [x, 2.612]),
    ])
      expect(grid.positionOpen(p(u, d)), u + ',' + d).toBe(false);
  }
});
