import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { rosetta as site, fittedFrontFixtures, frontPoint } from '../../../shared/fittedFronts.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const p = (u: number, d: number) => frontPoint(site, u, d);
const entrance = { ...p(site.doorU, site.doorD), yaw: site.yaw + site.doorAngle };
const door = (across: number, out: number) => frontPoint(entrance, across, out);

it('fits the July 2023 open door and its lettering between three glazed café windows', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer,
    '',
  );
  const parts = [
    'Door',
    'Render',
    'Timber',
    'Glass',
    'Screen',
    'Counter',
    'Letters',
    'Garden',
    'Boards',
    'Led',
    'Terrace',
  ];
  checkBlender(scene, {
    metres: [16.08, 10.814, 9.559],
    tolerance: 0.012,
    parts: Object.fromEntries(parts.map((k) => [site.file + '_' + k, 1])),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const ray = (x: number, y: number, d: number, dx: number, dz: number) =>
    new Raycaster(new Vector3(x, y, d), new Vector3(dx, 0, dz).normalize()).intersectObject(scene);
  const front = (x: number, y: number) => ray(x, y, 3, 0, -1)[0].object.name;
  const side = (d: number, y: number) => ray(-9, y, d, 1, 0)[0].object.name;
  const bevel = (y: number) => ray(site.doorU - 2, y, site.doorD + 2, 1, -1)[0];
  expect(bevel(1.76).object.name).toBe('Rosetta_Counter');
  expect(bevel(1.76).point.z).toBeLessThan(-5);
  expect(bevel(7.44).object.name).toBe('Rosetta_Render'); // Half-drawn blind on the top floor.
  for (const height of [4.57, 7.07]) {
    expect(bevel(height).object.name).toBe('Rosetta_Glass');
    for (const z of [-5.203, -3.316]) expect(side(z, height)).toBe('Rosetta_Glass');
    const lights = [-2.9, -0.96, 1.016, 2.896, 4.708, 6.51, 8.302].map((x) => front(x, height));
    expect(lights.filter((name) => name === 'Rosetta_Glass')).toHaveLength(height < 5 ? 7 : 6);
    if (height > 5) expect(lights[3]).toBe('Rosetta_Render');
  }
  expect(side(-0.201, 1.623)).toBe('Rosetta_Door');
  expect(side(-0.48, 1.623)).toBe('Rosetta_Screen');
  expect(side(-3.62, 1.225)).toBe('Rosetta_Screen');
  for (const x of [-2.495, 1.198]) expect(front(x, 1.734)).toBe('Rosetta_Screen');
  for (const x of [-0.641, 3.54, 5.48, 7.56]) expect(front(x, 1.734)).toBe('Rosetta_Timber');
  const painted = (f: (u: number) => string) =>
    Array.from({ length: 56 }, (_, i) => f(i * 0.012)).filter((name) => name === 'Rosetta_Letters').length;
  expect(painted((t) => side(-0.952 + t, 1.796))).toBeGreaterThan(6);
  expect(painted((t) => side(-3.383 + t, 1.929))).toBeGreaterThan(6);
  for (const x of [-2.45, 1.174]) expect(painted((t) => front(x - 0.328 + t, 1.957))).toBeGreaterThan(6);
});

it('keeps the approach between the boards clear and blocks both counters and the terrace furniture', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let i = -12; i <= 12; i++) {
      const delta = i * 0.05;
      expect(clearPath(grid, p(-8.1 + delta, -9.6), p(-8.1 + delta, 3.8), 0.05)).toBe(true);
      expect(clearPath(grid, p(-8.2, 3.91 + delta), p(10, 3.91 + delta), 0.05)).toBe(true);
      expect(clearPath(grid, door(delta, 3.8), door(delta, 1.45), 0.05)).toBe(true);
    }
    expect(clearPath(grid, door(0.12, 1.45), door(0.12, 1), 0.05)).toBe(true);
    expect(grid.positionOpen({ x: 791.41, z: 191.77 })).toBe(true);
    for (const [u, d] of [
      [-6.678, -1.789],
      [-4.784, 1.452],
      [-6.081, -0.301],
      [-5.66, -3.73],
      [-2.465, -0.24],
      [1.121, -0.588],
      [-2.283, 1.05],
      [0.751, 0.758],
      [2.37, 0.653],
      [-2.16, 2.165],
      [4.99, 1.599],
    ])
      expect(grid.positionOpen(p(u, d)), [u, d].join(',')).toBe(false);
  }
});

it('reserves the original corner and the short return for a single period display', async () => {
  const { shopSites } = await import('../../../web/src/game/shopSites.ts');
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Jozef II-straat').map(([name]) => name)).toEqual([
      'Rosetta (July 2023)',
    ]);
    for (const point of [p(-5.84, -5.7), p(-5.84, -1.96), p(-4.81, 0), p(0.87, 0), p(5.42, -0.982), p(8.92, -1.28)])
      expect(hasDisplay(point.x, point.z)).toBe(true);
    for (const next of [p(-5.5, -8.1), p(10.49, -1.41)]) expect(hasDisplay(next.x, next.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});
