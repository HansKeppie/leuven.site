import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, sizoo } from '../../../shared/fittedFronts.ts';
import { elevation, type StreetWall } from '../../../web/src/game/winkelstraten.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const at = (u: number, d: number) => frontPoint(sizoo, u, d);
const angle = Math.atan2(1.67, 1.52),
  c = Math.cos(angle),
  s = Math.sin(angle);
const corner = (u: number, d: number) => at(5.01 + c * u + s * d, -0.365 - s * u + c * d);

it('indexes both walls of Sizoo and keeps the neighbouring house details', async () => {
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([name]) => name === 'Sizoo')).toHaveLength(1);
    // Centres of the original wall details in dressing.json.
    expect(hasDisplay(583.09, -112.92)).toBe(true);
    expect(hasDisplay(586.35, -120.03)).toBe(true);
    expect(hasDisplay(576.28, -107.86)).toBe(false);
    expect(hasDisplay(582.7, -124.47)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('removes the old loft trim only on the salon elevation', () => {
  const { Lepelstraat } = JSON.parse(readFileSync(dir + 'winkelstraten.json', 'utf8')) as Record<string, StreetWall[]>;
  const empty = Lepelstraat.filter((wall) => {
    const put = vi.fn();
    elevation(wall, 26.9, put);
    return !put.mock.calls.length;
  });
  expect(empty.map((wall) => wall.slice(0, 2))).toEqual([[583.03125, -113]]);
});

it('fits the name over the diagonal entrance between the shelf and the gold illustration', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + sizoo.file + '.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [14.656, 15.196, 7.82],
    tolerance: 0.02,
    parts: {
      Sizoo_Arches: 1,
      Sizoo_Bands: 1,
      Sizoo_Brick: 1,
      Sizoo_Diagonal: 1,
      Sizoo_Entrance: 1,
      Sizoo_Glass: 1,
      Sizoo_Poster: 1,
      Sizoo_Shelves: 1,
      Sizoo_Sign: 1,
      Sizoo_Upper: 1,
      Sizoo_Wing: 1,
    },
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = mat;
  });
  const west = new Box3().setFromObject(scene.getObjectByName('Sizoo_Diagonal')!);
  expect(west.min.x).toBeCloseTo(sizoo.left, 2);
  expect(west.max.x).toBeCloseTo(sizoo.right, 2);
  function ray(x: number, y: number, z: number, dx: number, dz: number) {
    return new Raycaster(new Vector3(x, y, z), new Vector3(dx, 0, dz)).intersectObject(scene)[0].object.name;
  }
  const face = (u: number, y: number) => ray(5.01 + c * u + 2 * s, y, -0.365 - s * u + 2 * c, -s, -c);
  expect(face(0, 1.7)).toBe('Sizoo_Entrance');
  expect(face(0.494, 1.29)).toBe('Sizoo_Entrance');
  // Each line of the three-line fanlight lettering sits in the same cut.
  for (const y of [2.813, 2.953, 3.092]) {
    const row = Array.from({ length: 69 }, (_, i) => face((i - 34) * 0.01, y));
    expect(row.filter((name) => name === 'Sizoo_Sign').length).toBeGreaterThan(4);
  }
  expect(face(0.3, 5.51)).toBe('Sizoo_Glass');
  expect(ray(1.25, 1.726, 3, 0, -1)).toBe('Sizoo_Shelves');
  expect(ray(-4.06, 1.34, 3, 0, -1)).toBe('Sizoo_Wing');
  expect(ray(9, 1.83, -2.62, -1, 0)).toBe('Sizoo_Poster');
  expect(ray(9, 1.45, -5.22, -1, 0)).toBe('Sizoo_Shelves');
  mat.dispose();
});

it('keeps both pavements open and all of the corner approach clear of the sills', () => {
  const nav = playableGrid();
  for (let d = 1.5; d <= 3.1; d += 0.05) expect(clearPath(nav, at(-8.46, d), at(7.5, d)), String(d)).toBe(true);
  for (let u = 6.4; u <= 8; u += 0.05) expect(clearPath(nav, at(u, -8.4), at(u, 2)), String(u)).toBe(true);
  for (let u = -0.66; u <= 0.66; u += 0.04) {
    expect(clearPath(nav, corner(u, 4.5), corner(u, 0.82)), String(u)).toBe(true);
    expect(nav.positionOpen(corner(u, 0.12))).toBe(false);
  }
});
