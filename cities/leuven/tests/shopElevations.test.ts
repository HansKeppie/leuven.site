import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { filosofia, frontPoint, lukemieke } from '../../../shared/fittedFronts.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

async function elevation(file: string, metres: [number, number, number], parts: string[]) {
  const bytes = readFileSync('cities/leuven/static/game/' + file + '.glb');
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '');
  checkBlender(scene, {
    metres, tolerance: 0.02,
    parts: Object.fromEntries(parts.map((part) => [file + '_' + part, 1])),
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  return (x: number, y: number) => new Raycaster(new Vector3(x, y, 3), new Vector3(0, 0, -1))
    .intersectObject(scene)[0]?.object.name;
}

it('puts the door at the left of Vlamingenstraat 55 below three arched lights', async () => {
  const ray = await elevation(lukemieke.file, [5.78, 9.38, 8.30],
    ['Brick', 'Arches', 'Glass', 'Joinery', 'Stone', 'Sign', 'Slate']);
  expect(ray(lukemieke.door, 0.84)).toBe('Lukemieke_Glass');
  for (const x of [0, 1.91]) expect(ray(x, 0.84)).toBe('Lukemieke_Brick');
  for (const x of [-1.91, 0, 1.91]) {
    expect(ray(x, 6.17)).toBe('Lukemieke_Glass');
    expect(ray(x, 6.48)).toBe('Lukemieke_Arches');
  }
  expect(ray(0.959, 5.65)).toBe('Lukemieke_Sign');
});

it('locates the restaurant at Parkstraat 2 and leaves the next house free', async () => {
  const { shopSites } = await import('../../../web/src/game/shopSites.ts');
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync('cities/leuven/static/game/windows.json', 'utf8')));
  try {
    const sites = await shopSites(new AbortController().signal);
    const rows = sites.shops.filter(([name]) => name === 'La Filosofia');
    expect(rows).toHaveLength(1);
    expect(rows[0].slice(3, 6)).toEqual([filosofia.x, filosofia.z, filosofia.yaw]);
    expect(sites.hasDisplay(-25.14, 631.54)).toBe(false);
    for (const u of [-4, 0, 4]) {
      const { x, z } = frontPoint(filosofia, u, 0);
      expect(sites.hasDisplay(x, z)).toBe(true);
    }
  } finally {
    vi.unstubAllGlobals();
  }
  const ray = await elevation(filosofia.file, [8.19, 7.79, 0.56], ['Brick', 'Joinery', 'Stone', 'Glass', 'Sign']);
  expect(ray(filosofia.door, 0.74)).toBe('Filosofia_Joinery');
  expect(ray(filosofia.door, 3.48)).toBe('Filosofia_Sign');
  for (const x of [-1.78, 1.46, 3.08]) expect(ray(x, 1.45)).toBe('Filosofia_Glass');
  expect(ray(0.14, 4.84)).toBe('Filosofia_Glass');
});

const nav = playableGrid();
for (const site of [lukemieke, filosofia]) {
  it('keeps both approaches and the door clear at ' + site.file, () => {
    const at = (u: number, d: number) => frontPoint(site, u, d);
    for (const depth of [1.6, 1.85, 2.1]) {
      const door = at(site.door, depth);
      for (const end of [site.left - 1, site.right + 1]) {
        expect(clearPath(nav, at(end, depth), door)).toBe(true);
        expect(clearPath(nav, door, at(end, depth))).toBe(true);
      }
      expect(clearPath(nav, door, at(site.door, 1.05))).toBe(true);
    }
  });
}
