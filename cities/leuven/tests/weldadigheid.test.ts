import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, weldadigheid, weldadigheidLocal } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const at = (u: number, d: number) => frontPoint(weldadigheid, u, d);
const { left, right, door, depth, house, file } = weldadigheid;
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('keeps the supermarket and the separate stepped entrance on the same surveyed wall', async () => {
  const start = at(left, 0), end = at(right, 0);
  expect(Math.hypot(start.x - 249.6875, start.z - 1030.5)).toBeLessThan(0.13);
  expect(Math.hypot(end.x - 256.9375, end.z - 1038.75)).toBeLessThan(0.05);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Weldadigheidsstraat')).toEqual([
      ['Carrefour Express', 'Weldadigheidsstraat', 'convenience', weldadigheid.x, weldadigheid.z, weldadigheid.yaw, 8.8],
    ]);
    const covered = (u: number) => {
      const p = at(u, 0);
      return hasDisplay(p.x, p.z);
    };
    expect([left + 0.1, door, house, right - 0.1].map(covered)).toEqual([true, true, true, true]);
    expect(covered(left - 1.24)).toBe(false);
    expect(covered(right + 1.24)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('sets the sliding doors behind the sign, leaving the neighbouring steps and upper windows in place', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [11.023, 10.726, 12.269], tolerance: 0.02,
    parts: {
      Weldadigheid_Brick: 1, Weldadigheid_Front: 1, Weldadigheid_Vestibule: 1, Weldadigheid_Glass: 1,
      Weldadigheid_Mural: 1, Weldadigheid_Trolleys: 1, Weldadigheid_Banners: 1, Weldadigheid_Letters: 1,
      Weldadigheid_Screen: 1, Weldadigheid_Led: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  const hit = (u: number, y: number) =>
    new Raycaster(new Vector3(u, y, 3), new Vector3(0, 0, -1)).intersectObject(scene)[0];
  for (const du of [-0.38, 0.38]) {
    const slide = hit(door + du, 1.81);
    expect(slide.object.name).toBe('Weldadigheid_Screen');
    expect(slide.point.z).toBeCloseTo(-depth, 1);
  }
  expect(hit(door, 3.92).point.z).toBeGreaterThan(0.3);
  expect(hit(house, 0.1).point.z).toBeGreaterThan(0.48);
  for (const y of [5.36, 8.34]) expect(hit(door + 0.39, y).object.name).toBe('Weldadigheid_Glass');
  const rack = new Raycaster(new Vector3(door, 0.91, -1.78), new Vector3(-1, 0, 0)).intersectObject(scene);
  expect(rack.some(part => part.object.name === 'Weldadigheid_Trolleys')).toBe(true);
});

it('opens only the covered entry when its model is ready and restores the wall on eviction', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model());
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const visit = fittedDisplay(file, openings);
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visit.shop.position.y = 37.913;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const frame = uRooms.value[old], size = uRoomSize.value[old];
    const centre = weldadigheidLocal(frame.x, frame.y);
    expect(centre.u).toBeCloseTo(door, 3);
    expect(centre.v).toBeCloseTo(0, 3);
    expect(size.x).toBeGreaterThan(2.48);
    expect(size.x).toBeLessThan(door - left);
    expect(size.z).toBeLessThan(visit.shop.position.y + 3.5);
    expect(size.w).toBeGreaterThan(depth);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('walks both pavements and the tiled entry without clipping through the trolleys or doors', () => {
  const nav = playableGrid();
  const route = [at(-13.1, 4.5), at(-9.11, 2.28), at(door, 2.13), at(door, -1.97),
    at(door, 2.13), at(house, 2.14), at(11.02, 2.2), at(8.27, 4.24), at(-0.88, 8.45),
    at(door, 5.39), at(-5.27, 2.48), at(-12.2, 2.41)];
  for (const [i, p] of route.entries()) {
    expect(nav.positionOpen(p)).toBe(true);
    if (i) expect(clearPath(nav, route[i - 1], p)).toBe(true);
  }
  for (const p of [at(door, -depth), at(-5.52, -1.57), at(house, 0.32), at(-1.28, 0.32), at(0.8, -1.64)]) {
    expect(nav.positionOpen(p)).toBe(false);
  }
});
