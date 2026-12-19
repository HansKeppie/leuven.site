import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3, type Object3D } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { fittedFrontFixtures, frontPoint, groeve, vleugelsHerent } from '../../../shared/fittedFronts.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { toX, toZ } from '../../../shared/geo.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
type Shop = [string, string, string, number, number, number, number];
const windows: Shop[] = JSON.parse(readFileSync(dir + 'windows.json', 'utf8'));
const model = (file: string) => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');
const flat = (scene: Object3D) => {
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  return (u: number, y: number, d = 4) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(0, 0, -1)).intersectObject(scene)[0]?.object.name;
};

it('replaces the closed shoe shop at Mechelsesteenweg 543 with Bakkerij Vleugels', () => {
  // Address register point for Mechelsesteenweg 543, 3020 Herent. The
  // mapped footprint behind it has a 12.4 m street wall.
  expect(windows.some(([name]) => name === '100Poot')).toBe(false);
  const shops = windows.filter(([name, street]) => name === 'Bakkerij Vleugels' && street === 'Mechelsesteenweg');
  const { x, z, yaw, left, right } = vleugelsHerent;
  expect(shops).toEqual([['Bakkerij Vleugels', 'Mechelsesteenweg', 'bakery', x, z, yaw, right - left]]);
  expect(Math.hypot(x - toX(4.6665096038341751), z - toZ(50.908730899156261))).toBeLessThan(6);
});

it('places Optiek De Groeve on the white front of Mechelsesteenweg 478–480', () => {
  // The address point for number 478 lies behind the sign band.
  const shops = windows.filter(([name]) => name === 'Optiek De Groeve');
  const { x, z, yaw, left, right } = groeve;
  expect(shops).toEqual([['Optiek De Groeve', 'Mechelsesteenweg', 'optician', x, z, yaw, right - left]]);
  const p = frontPoint(groeve, -1.74, -5.91);
  expect(Math.hypot(p.x - toX(4.66885906), p.z - toZ(50.90682782))).toBeLessThan(0.1);
});

it('reserves both fronts from end to end and leaves the next doors alone', async () => {
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { hasDisplay } = await shopSites(new AbortController().signal);
    for (const site of [groeve, vleugelsHerent]) {
      for (let k = 0; k <= 20; k++) {
        const { x, z } = frontPoint(site, site.left + 0.2 + (k / 20) * (site.right - site.left - 0.4), 0);
        expect(hasDisplay(x, z)).toBe(true);
      }
      const away = frontPoint(site, site.left - 3, 0);
      expect(hasDisplay(away.x, away.z)).toBe(false);
    }
  } finally {
    vi.unstubAllGlobals();
  }
});

it('builds the white front with its band, canopy and open passage', async () => {
  const { scene } = await model(groeve.file);
  checkBlender(scene, {
    metres: [24.43, 12.39, 17.35],
    tolerance: 0.02,
    parts: Object.fromEntries(
      ['Brick', 'Frames', 'Letters', 'Pots', 'Render', 'Tile', 'Trim', 'Window'].map((k) => ['Groeve_' + k, 1]),
    ),
  });
  const ray = flat(scene);
  // LOW VISION and DE GROEVE on the band, glass above and below it.
  const letters = (a: number, b: number, y: number, name: string) =>
    Array.from({ length: 60 }, (_, i) => ray(a + ((b - a) * i) / 59, y)).filter((n) => n === name).length;
  expect(letters(-8.0, -3.2, 3.57, 'Groeve_Letters')).toBeGreaterThan(10);
  expect(letters(2.7, 6.0, 3.57, 'Groeve_Letters')).toBeGreaterThan(10);
  expect(ray(-0.6, 1.6)).toBe('Groeve_Window');
  // Through the passage the first thing is the fence at the back.
  const hit = new Raycaster(new Vector3(-5.6, 1.2, 4), new Vector3(0, 0, -1)).intersectObject(scene)[0];
  expect(hit.object.name).toBe('Groeve_Render');
  expect(hit.point.z).toBeLessThan(-groeve.depth);
});

it('builds the bakery with a stocked window and three tall openings', async () => {
  const { scene } = await model(vleugelsHerent.file);
  checkBlender(scene, {
    metres: [13.1, 10.7, 10.13],
    tolerance: 0.02,
    parts: Object.fromEntries(
      ['Display', 'Frames', 'Letters', 'Render', 'Ridge', 'ShopGlass', 'Tile', 'Window', 'Zinc'].map((k) => [
        'VleugelsHerent_' + k,
        1,
      ]),
    ),
  });
  const ray = flat(scene);
  expect(ray(-4.4, 1.3)).toBe('VleugelsHerent_ShopGlass');
  const behind = new Raycaster(new Vector3(-4.4, 1.62, 4), new Vector3(0, 0, -1))
    .intersectObject(scene)
    .map((h) => h.object.name);
  expect(behind).toContain('VleugelsHerent_Display');
  for (const u of [-2.35, 1.25]) expect(ray(u, 1.5)).toBe('VleugelsHerent_Window');
  const letters = Array.from({ length: 60 }, (_, i) => ray(-5.2 + (2.4 * i) / 59, 4.23));
  expect(letters.filter((n) => n === 'VleugelsHerent_Letters').length).toBeGreaterThan(10);
});

it('keeps the pavement in front of both shops open', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (const site of [groeve, vleugelsHerent]) {
      const a = frontPoint(site, site.left + 0.5, 2.5), b = frontPoint(site, site.right - 0.5, 2.5);
      expect(clearPath(grid, a, b, 0.024)).toBe(true);
    }
  }
});
