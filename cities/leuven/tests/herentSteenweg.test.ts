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
    metres: [24.43, 10.53, 17.4],
    tolerance: 0.02,
    parts: Object.fromEntries(
      ['Brick', 'Display', 'Frames', 'Led', 'Letters', 'Pots', 'Render', 'ShopGlass', 'Tile', 'Trim', 'Window'].map((k) => ['Groeve_' + k, 1]),
    ),
  });
  const ray = flat(scene);
  // LOW VISION and DE GROEVE on the band, glass above and below it.
  const letters = (a: number, b: number, y: number, name: string) =>
    Array.from({ length: 60 }, (_, i) => ray(a + ((b - a) * i) / 59, y)).filter((n) => n === name).length;
  expect(letters(-9.2, -5.9, 3.17, 'Groeve_Letters')).toBeGreaterThan(10);
  expect(letters(-0.8, 3.4, 3.17, 'Groeve_Letters')).toBeGreaterThan(10);
  // The shop glass sits 1.5 m back, with frames and lit shelves behind it.
  const behind = new Raycaster(new Vector3(-0.6, 1.6, 4), new Vector3(0, 0, -1)).intersectObject(scene);
  expect(behind[0].object.name).toBe('Groeve_ShopGlass');
  expect(behind[0].point.z).toBeLessThan(-1.4);
  expect(behind.map((h) => h.object.name)).toContain('Groeve_Display');
  // The passage is open to glazed doors 2.2 m in.
  const hit = new Raycaster(new Vector3(-7.5, 1.2, 4), new Vector3(0, 0, -1)).intersectObject(scene)[0];
  expect(hit.object.name).toBe('Groeve_Window');
  expect(hit.point.z).toBeLessThan(-2);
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
