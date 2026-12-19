import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3, type Object3D } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { fittedFrontFixtures, frontPoint, groeve } from '../../../shared/fittedFronts.ts';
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

it('places Optiek De Groeve on the white front of Mechelsesteenweg 478–480', () => {
  // The address point for number 478 lies behind the sign band.
  const shops = windows.filter(([name]) => name === 'Optiek De Groeve');
  const { x, z, yaw, left, right } = groeve;
  expect(shops).toEqual([['Optiek De Groeve', 'Mechelsesteenweg', 'optician', x, z, yaw, right - left]]);
  const p = frontPoint(groeve, -1.74, -5.91);
  expect(Math.hypot(p.x - toX(4.66885906), p.z - toZ(50.90682782))).toBeLessThan(0.1);
});

it('reserves the front from end to end and leaves the next doors alone', async () => {
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { hasDisplay } = await shopSites(new AbortController().signal);
    for (const site of [groeve]) {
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

it('builds the white front with its band, canopy and passage', async () => {
  const { scene } = await model(groeve.file);
  checkBlender(scene, {
    metres: [24.45, 11.51, 16.94],
    tolerance: 0.02,
    parts: Object.fromEntries(
      ['Display', 'Led', 'Letters', 'Pots', 'Render', 'ShopGlass', 'Tile', 'Trim', 'Window'].map((k) => ['Groeve_' + k, 1]),
    ),
  });
  const ray = flat(scene);
  // LOW VISION and DE GROEVE on the band, glass above and below it.
  const letters = (a: number, b: number, y: number, name: string) =>
    Array.from({ length: 60 }, (_, i) => ray(a + ((b - a) * i) / 59, y)).filter((n) => n === name).length;
  // Thin line lettering, as in the supplied model.
  const band = (a: number, b: number) =>
    [2.95, 3.0, 3.05, 3.1].reduce((n, y) => n + letters(a, b, y, 'Groeve_Letters'), 0);
  expect(band(-9.35, -5.9)).toBeGreaterThan(10);
  expect(band(-0.5, 3.0)).toBeGreaterThan(10);
  // The shop glass sits back from the band, with lit shelves behind it.
  const behind = new Raycaster(new Vector3(-0.6, 1.6, 4), new Vector3(0, 0, -1)).intersectObject(scene);
  expect(behind[0].object.name).toBe('Groeve_ShopGlass');
  expect(behind[0].point.z).toBeLessThan(-0.5);
  const shelves = [-4, -3.2, 6.6, 7.3].flatMap((u) =>
    [0.8, 1.6].flatMap((y) =>
      new Raycaster(new Vector3(u, y, 4), new Vector3(0, 0, -1)).intersectObject(scene).map((h) => h.object.name),
    ),
  );
  expect(shelves).toContain('Groeve_Display');
  expect(shelves).toContain('Groeve_Led');
  // The passage under LOW VISION stays open for at least 2 m.
  const hit = new Raycaster(new Vector3(-7.5, 1.2, 4), new Vector3(0, 0, -1)).intersectObject(scene)[0];
  expect(hit === undefined || hit.point.z < -2).toBe(true);
});

it('keeps the pavement in front of the shop open', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (const site of [groeve]) {
      const a = frontPoint(site, site.left + 0.5, 2.5), b = frontPoint(site, site.right - 0.5, 2.5);
      expect(clearPath(grid, a, b, 0.024)).toBe(true);
    }
  }
});
