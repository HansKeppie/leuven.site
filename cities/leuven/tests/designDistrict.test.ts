import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { designDistrict as site, fittedFrontFixtures, frontPoint } from '../../../shared/fittedFronts.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const p = (u: number, d = 0) => frontPoint(site, u, d);

it('fits two treads below the signed door and three two-storey windows around the corner', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer,
    '',
  );
  const names = ['Entrance', 'Bays', 'Render', 'Glass', 'Screen', 'Letters', 'Garden', 'Furniture', 'Studio', 'Led'];
  checkBlender(scene, {
    metres: [16.251, 19.71, 18.434],
    tolerance: 0.015,
    parts: Object.fromEntries(names.map((name) => [site.file + '_' + name, 1])),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const front = (u: number, y: number) =>
    new Raycaster(new Vector3(u, y, 2.4), new Vector3(0, 0, -1)).intersectObject(scene)[0];
  const side = (distance: number, y: number) =>
    new Raycaster(new Vector3(9, y, -distance), new Vector3(-1, 0, 0)).intersectObject(scene);

  for (const [d, top] of [
    [0.829, 0.167],
    [0.372, 0.333],
  ]) {
    const step = new Raycaster(new Vector3(site.door, 1, d), new Vector3(0, -1, 0)).intersectObject(scene)[0];
    expect(step.object.name).toBe('DesignDistrict_Entrance');
    expect(step.point.y).toBeCloseTo(top);
  }
  expect(front(site.door, 1.56).object.name).toBe('DesignDistrict_Screen');
  expect(front(site.door, 2.523).object.name).toBe('DesignDistrict_Entrance');
  expect(front(-5.71, 1.481).object.name).toBe('DesignDistrict_Screen');
  for (const [x, y] of [
    [-7.09, 5.45],
    [-4.37, 5.15],
    [-1.86, 6.46],
    [1.525, 8.34],
  ])
    expect(front(x, y).object.name).toBe('DesignDistrict_Glass');
  const letters = (sample: (u: number) => string) =>
    Array.from({ length: 50 }, (_, i) => sample(i * 0.023)).filter((n) => n === 'DesignDistrict_Letters').length;
  expect(letters((u) => front(site.door - 1 + u, 3.664).object.name)).toBeGreaterThan(5);
  for (const x of [2.335, 6.875, 11.415]) {
    for (const h of [1.51, 4.1]) expect(side(x + 0.3, h)[0].object.name).toBe('DesignDistrict_Screen');
    for (const h of [2.634, 5.4]) expect(side(x + 0.3, h)[0].object.name).toBe('DesignDistrict_Bays');
    expect(letters((u) => side(x + 0.71 + u, 2.212)[0].object.name)).toBeGreaterThan(5);
    const windows = [6.76, 9.49, 12.23, 14.95].map((h) => side(x + 0.3, h)[0]);
    for (const w of windows) expect(w.object.name).toBe('DesignDistrict_Glass');
    expect(windows[3].point.x - windows[2].point.x).toBeCloseTo(0.94);
  }
  expect(
    side(2.635, 0.7)
      .slice(0, 2)
      .map((h) => h.object.name),
  ).toEqual(['DesignDistrict_Screen', 'DesignDistrict_Furniture']);
});

it('keeps the inside lane, door approach and Ravenstraat pavement clear on both grids', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let i = 0; i <= 20; i++) {
      const d = 2.18 + i * 0.05;
      expect(clearPath(grid, p(-9, d), p(7.5, d), 0.05), 'front at ' + d).toBe(true);
      const u = 7.21 + i * 0.05;
      expect(clearPath(grid, p(u, 2.81), p(u, -14.5), 0.05), 'side at ' + u).toBe(true);
      const door = site.door - 0.5 + i * 0.05;
      expect(clearPath(grid, p(door, 3), p(door, 1.34), 0.05)).toBe(true);
    }
    expect(clearPath(grid, { x: 762.07, z: 17.69 }, p(site.door, 1.56))).toBe(true);
    for (let i = 0; i < 275; i++) expect(grid.positionOpen(p(site.right + 0.079, -i * 0.05))).toBe(false);
    for (const [u, d] of [
      [-5.73, 0.12],
      [site.door, 0.77],
      [4, 1.18],
      [5.3, 1.78],
      [-7.6, 3.99],
      [3.91, 3.99],
    ])
      expect(grid.positionOpen(p(u, d))).toBe(false);
  }
});

it('reserves the showroom for one display and leaves the next address alone', async () => {
  const { shopSites } = await import('../../../web/src/game/shopSites.ts');
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([name]) => name === 'Design District').map(([, street]) => street)).toEqual([
      'Justus Lipsiusstraat',
    ]);
    for (const pt of [p(site.left), p(site.door), p(site.right, -4.23), p(site.right, -site.depth)])
      expect(hasDisplay(pt.x, pt.z)).toBe(true);
    const next = p(site.right, -site.depth - 2.85);
    expect(hasDisplay(next.x, next.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});
