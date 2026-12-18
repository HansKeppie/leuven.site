import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { acco, filosofia, frontPoint, iceMonki, kaminsky, lukemieke, mediterranee } from '../../../shared/fittedFronts.ts';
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
  return (x: number, y: number, far = Infinity) => new Raycaster(new Vector3(x, y, 3), new Vector3(0, 0, -1), 0, far)
    .intersectObject(scene)[0]?.object.name;
}

it('puts the door at the left of Vlamingenstraat 55 below three arched lights', async () => {
  const ray = await elevation(lukemieke.file, [5.78, 9.38, 11.968],
    ['Brick', 'Arches', 'Glass', 'Joinery', 'Stone', 'Sign', 'Slate', 'Room', 'Door', 'Pane', 'ShopGlass', 'Led']);
  expect(ray(lukemieke.door, 0.84)).toBe('Lukemieke_Pane');
  for (const x of [0, 1.91]) expect(ray(x, 0.84)).toBe('Lukemieke_Brick');
  for (const x of [-1.91, 0, 1.91]) {
    expect(ray(x, 6.17)).toBe('Lukemieke_Glass');
    expect(ray(x, 6.48)).toBe('Lukemieke_Arches');
  }
  expect(ray(0.959, 5.65)).toBe('Lukemieke_Sign');
});

it('moves the grocer across Maria-Theresiastraat to number 52 between the fruit stands', async () => {
  const { shopSites } = await import('../../../web/src/game/shopSites.ts');
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync('cities/leuven/static/game/windows.json', 'utf8')));
  try {
    const sites = await shopSites(new AbortController().signal);
    const rows = sites.shops.filter(([name]) => name === 'Mediteranee');
    expect(rows).toHaveLength(1);
    expect(rows[0].slice(3, 6)).toEqual([mediterranee.x, mediterranee.z, mediterranee.yaw]);
    expect(sites.hasDisplay(776.14, 183.18)).toBe(false);
    expect(sites.hasDisplay(mediterranee.x, mediterranee.z)).toBe(true);
  } finally {
    vi.unstubAllGlobals();
  }
  const ray = await elevation(mediterranee.file, [4.33, 6.23, 5.41],
    ['Street', 'Canopy', 'Glass', 'Joinery', 'Sign', 'Trays', 'Produce']);
  expect(ray(0, 1.05)).toBe('Mediterranee_Glass');
  const at = (u: number, d: number) => frontPoint(mediterranee, u, d);
  for (const side of [-1, 1]) {
    expect(ray(side * 1.236, 0.831)).toBe('Mediterranee_Produce');
    expect(ray(side * 1.236, 1.843)).toBe('Mediterranee_Glass');
    expect(nav.positionOpen(at(side * 1.236, 0.87))).toBe(false);
  }
  expect(clearPath(nav, at(0, 2.5), at(0, 0.71))).toBe(true);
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

it('steps down beyond the third bay at Kaminsky and turns the glazing around the corner', async () => {
  const ray = await elevation(kaminsky.file, [17.59, 11.24, 14.91],
    ['Render', 'Frames', 'Relief', 'Glass', 'Corner_Glass', 'Alley_Glass', 'Sign']);
  expect(ray(kaminsky.door + 0.32, 1.82)).toBe('Kaminsky_Glass');
  for (const x of [-8.49, -5.04, -1.6]) {
    expect(ray(x + 0.28, 5.26)).toBe('Kaminsky_Glass');
    expect(ray(x + 0.28, 8.49)).toBe('Kaminsky_Glass');
  }
  expect(ray(2.36, 1.83)).toBe('Kaminsky_Glass');
  expect(ray(2.36, 5.26, 12)).toBeUndefined();
  expect(ray(2.36, 5.26)).toBe('Kaminsky_Render');
});

it('cuts only the upper wing while the Kaminsky replacement is on screen', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const bytes = readFileSync('cities/leuven/static/game/Kaminsky.glb');
  const model = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(model);
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const visit = fittedDisplay(kaminsky.file, openings);
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    expect(openings.size).toBe(1);
    visit.shop.position.y = 40;
    for (const reveal of openings) reveal();
    const centre = frontPoint(kaminsky, 2.72, 0);
    expect(uRooms.value[old].x).toBeCloseTo(centre.x, 4);
    expect(uRooms.value[old].y).toBeCloseTo(centre.z, 4);
    expect(uRoomSize.value[old].toArray()).toEqual([1.95, 44, 49, 9.13]);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('leaves room to pass the Ice Monki cone on the way to the middle bay', async () => {
  const ray = await elevation(iceMonki.file, [11.56, 6.50, 7.73], ['Brick', 'Glass', 'Joinery', 'Sign', 'Cone', 'Cafe', 'Led']);
  for (const x of [-3.55, -0.035, 3.48]) {
    const letters = Array.from({ length: 61 }, (_, i) => ray(x - 0.9 + i * 0.03, 2.82));
    expect(letters.filter(name => name === 'IceMonki_Sign').length).toBeGreaterThan(10);
    expect(ray(x + 0.31, 4.5)).toBe('IceMonki_Glass');
  }
  expect(ray(iceMonki.door, 1.33)).toBe('IceMonki_Joinery');
  const { u, d } = iceMonki.cone;
  const at = (u: number, d: number) => frontPoint(iceMonki, u, d);
  expect(nav.positionOpen(at(u, d))).toBe(false);
  for (const side of [-1, 1]) {
    const through = at(u + side * 0.94, d - 1);
    expect(clearPath(nav, at(u + side * 0.94, d + 1), through)).toBe(true);
    expect(clearPath(nav, through, at(iceMonki.door, 1.35))).toBe(true);
  }
});

it('flanks the double door at Acco with book displays and keeps the residential door distinct', async () => {
  const ray = await elevation(acco.file, [32.32, 16.165, 1.51],
    ['Brick', 'Street', 'Glass', 'Books', 'Apartments', 'Sign', 'Led']);
  for (const x of [acco.door - 0.41, acco.door + 0.41, 5.516]) {
    expect(ray(x, 1.41)).toBe('Acco_Glass');
  }
  for (const bay of [-5.76, 2.32]) {
    expect(ray(bay, 1.75)).toBe('Acco_Glass');
    for (const side of [-1, 1]) {
      expect(ray(bay + side * 1.193, 0.529)).toBe('Acco_Books');
    }
  }
  for (const x of [acco.door, 5.615]) {
    const strip = Array.from({ length: 60 }, (_, i) => ray(x - 1 + i / 30, 3.78));
    expect(strip.filter(name => name === 'Acco_Sign').length).toBeGreaterThan(6);
  }
  expect(ray(-3.765, 8.07)).toBe('Acco_Apartments');
});

const nav = playableGrid();
for (const site of [lukemieke, filosofia, kaminsky, iceMonki, acco, mediterranee]) {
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
