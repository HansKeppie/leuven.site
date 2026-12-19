import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { fittedFrontFixtures, frontPoint, vleugels as site } from '../../../shared/fittedFronts.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer, '');
const p = (u: number, d = 0) => frontPoint(site, u, d);
const entrance = { ...p(site.doorU, site.doorD), yaw: site.yaw + site.doorAngle };
const door = (across: number, out: number) => frontPoint(entrance, across, out);

it('fits one listing to the chamfer in GRB 5535606, including the Diestsevest wall of the old tile', async () => {
  for (const [t, x, z] of [
    [-1.019, 746.037, -534.039],
    [1.019, 746.281, -536.062],
  ]) {
    const end = door(t, 0);
    expect(Math.hypot(end.x - x, end.z - z)).toBeLessThan(0.01);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(
      // The Herent branch on Mechelsesteenweg is a separate listing.
      shops.filter(
        ([name, street]) =>
          (name === 'Bakkerij Vleugels' && street !== 'Mechelsesteenweg') || street === 'Jean-Baptiste Van Monsstraat',
      ),
    ).toEqual([['Bakkerij Vleugels', 'Jean-Baptiste Van Monsstraat', 'bakery', site.x, site.z, site.yaw, 8.8]]);
    for (const point of [p(site.left), p(2.07), p(4.46), p(4.61, -0.17), p(4.89, -3.04), p(5.13, -5.94), entrance])
      expect(hasDisplay(point.x, point.z)).toBe(true);
    for (const point of [p(site.left - 1), p(5.24, -7.2)]) expect(hasDisplay(point.x, point.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('has three black signs, two glazed displays and a door under three rows of corner windows', async () => {
  const { scene } = await model();
  const parts = [
    'Brick',
    'Counter',
    'Diagonal',
    'Door',
    'Frames',
    'Glass',
    'Led',
    'Letters',
    'Loaves',
    'Screen',
    'Signs',
    'Stonework',
    'Street',
    'Terrace',
  ];
  checkBlender(scene, {
    metres: [11.296, 15.792, 7.863],
    tolerance: 0.012,
    parts: Object.fromEntries(parts.map((kind) => [site.file + '_' + kind, 1])),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => {
    if (part instanceof Mesh) part.material = mat;
  });
  // Cast perpendicular to each of the three wall planes.
  const view = (u: number, d: number, yaw: number) => (t: number, height: number) => {
    const start = frontPoint({ x: u, z: d, yaw }, t, 2);
    return new Raycaster(new Vector3(start.x, height, start.z), new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)))
      .intersectObject(scene)
      .map((hit) => hit.object.name);
  };
  const window = view(2.1365, -0.222, -0.015);
  const passage = view(site.doorU, site.doorD, site.doorAngle);
  const bread = view(5.91, -3.62, Math.atan2(4.08, 0.32));
  for (const [wall, mid] of [
    [window, -0.526],
    [passage, 0],
    [bread, 0.516],
  ] as const) {
    expect(wall(mid + 0.514, 3.664)[0]).toBe('Vleugels_Signs');
    const ink = Array.from({ length: 67 }, (_, i) => wall(mid - 0.412 + i * 0.0125, 3.758)[0]);
    expect(ink.filter((n) => n === 'Vleugels_Letters').length).toBeGreaterThan(12);
  }
  for (const height of [5.19, 8.03, 10.87]) {
    for (const t of [-0.36, 0.36]) {
      expect(window(1.266 + t, height)[0]).toBe('Vleugels_Glass');
      expect(passage(t, height)[0]).toBe('Vleugels_Glass');
      expect(bread(-1.218 + t, height)[0]).toBe('Vleugels_Glass');
    }
  }
  expect(passage(-0.561, 1.091)[0]).toBe('Vleugels_Door');
  expect(passage(-0.177, 1.209)[0]).toBe('Vleugels_Door');
  expect(passage(0.353, 1.831)[0]).toBe('Vleugels_Screen');
  for (const wall of [window, bread]) {
    expect(wall(0, 1.816)[0]).toBe('Vleugels_Letters');
    expect(wall(0.786, 1.031)[0]).toBe('Vleugels_Screen');
    expect(wall(0.786, 1.031)).toContain('Vleugels_Counter');
  }
  expect(window(-1.639, 1.14)).toContain('Vleugels_Loaves');
  expect(bread(0.98, 1.305)).toContain('Vleugels_Loaves');
});

it('leaves room beside the cabinets and the bicycle on both streets and around the door', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    expect(grid.positionOpen({ x: 745.48, z: -528.09 })).toBe(true);
    for (let i = -12; i <= 12; i++) {
      const delta = i * 0.05;
      expect(clearPath(grid, p(-11.547, 2.25 + delta), p(9, 2.25 + delta), 0.05)).toBe(true);
      expect(clearPath(grid, p(8.67 + delta, 2.94), p(8.67 + delta, -12.688), 0.05)).toBe(true);
      expect(clearPath(grid, door(delta, 3.9), door(delta, 1.19), 0.05)).toBe(true);
    }
    for (const [u, d] of [
      [-2.552, 0.243],
      [-1.727, 0.243],
      [-0.903, 0.243],
      [3.966, 0.272],
      [6.53, -6.384],
      [2.07, -0.192],
      [5.91, -3.62],
      [site.right, -5.66],
    ])
      expect(grid.positionOpen(p(u, d)), [u, d].join(',')).toBe(false);
    for (let i = -9; i <= 9; i++) expect(grid.positionOpen(door(i * 0.1, 0))).toBe(false);
  }
});

it('replaces the short tile bevel only while the matching bakery is present', async () => {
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
    visit.shop.position.y = 21.242;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const frame = uRooms.value[old],
      size = uRoomSize.value[old];
    const inside = (x: number, z: number) => {
      const dx = x - frame.x,
        dz = z - frame.y;
      const d = dx * frame.z + dz * frame.w;
      return Math.abs(dx * frame.w - dz * frame.z) < size.x && d < 0.44 && d > -size.w;
    };
    expect(inside(746.3125, -534)).toBe(true);
    expect(inside(746.3125, -534.25)).toBe(true);
    expect(inside(744.6875, -536.625)).toBe(true);
    expect(inside(737.625, -526.6875)).toBe(false);
    const neighbour = p(5.13, -5.94);
    expect(inside(neighbour.x, neighbour.z)).toBe(false);
    expect(size.y).toBeLessThan(21);
    expect(size.z).toBeGreaterThan(36.5);
    expect(size.z).toBeLessThan(36.7);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});
