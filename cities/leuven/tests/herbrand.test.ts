import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, herbrand, herbrandLocal } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const at = (u: number, d: number) => frontPoint(herbrand, u, d);
const { left, right, door, pole, edge, x, z, yaw, file } = herbrand;
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('matches Middelweg 52 to the main house and reserves its stepped driveway and low south wing', async () => {
  const centre = herbrandLocal(toX(4.69195468), toZ(50.8586333));
  expect(centre.u).toBeCloseTo(-0.47, 2);
  expect(centre.v).toBeCloseTo(-5.95, 2);
  for (const [u, d, x, z] of [[left, 0, -596.375, 2364.6875], [right, 0, -595, 2350.375],
    [7.56, -3.47, -598.1875, 2346.9375], [10.44, -7.01, -601.4375, 2343.6875]]) {
    const p = at(u, d);
    expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(0.07);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Middelweg')).toEqual([
      ['Apotheek Herbrand', 'Middelweg', 'pharmacy', x, z, yaw, 8.8],
    ]);
    for (const [u, d] of [[left, -7.1], [left, 0], [-4.3, 0], [door, 0], [right, -1.6], [7, -3.47], [9, -7]]) {
      const p = at(u, d);
      expect(hasDisplay(p.x, p.z)).toBe(true);
    }
    const p = at(14.79, 0.34);
    expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('fits two shutters behind the surrounds and turns the freestanding cross along the road', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [28.84, 9.29, 19.458], tolerance: 0.02,
    parts: {
      Herbrand_Render: 1, Herbrand_Eaves: 1, Herbrand_Brick: 1, Herbrand_Tile: 1, Herbrand_Frames: 1,
      Herbrand_Shutters: 1, Herbrand_Glass: 1, Herbrand_Cross: 1, Herbrand_Led: 1, Herbrand_Hoops: 1,
      Herbrand_Bed: 1, Herbrand_Privet: 1, Herbrand_Yard: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  const hit = (u: number, h: number) =>
    new Raycaster(new Vector3(u, h, 3), new Vector3(0, 0, -1)).intersectObject(scene)[0];
  for (const u of [-3.35, -0.5, 2.12, door, 3.8]) {
    expect(hit(u, 1.355).object.name).toBe('Herbrand_Shutters');
    expect(hit(u, 1.355).point.z).toBeLessThan(-0.03);
  }
  expect(hit(1.37, 1.355).point.z).toBeGreaterThan(0.09);
  for (const u of [-2.46, -0.3]) expect(hit(u, 0.763).object.name).toBe('Herbrand_Hoops');
  expect(hit(-5.71, 1.85).object.name).toBe('Herbrand_Glass');
  for (const u of [-3.2, -2.35, -0.71, 0.12, 2.31, 2.94, 3.51])
    expect(hit(u, 4.12).object.name).toBe('Herbrand_Glass');
  for (const side of [-1, 1]) {
    const cross = new Raycaster(new Vector3(pole + side, 3.106, 6.103), new Vector3(-side, 0, 0));
    expect(cross.intersectObject(scene)[0].object.name).toBe('Herbrand_Led');
  }
  const roof = (u: number) =>
    new Raycaster(new Vector3(u, 10, -5.05), new Vector3(0, -1, 0)).intersectObject(scene)[0];
  expect(roof(0).point.y).toBeGreaterThan(8.7);
  expect(roof(-8).point.y).toBeLessThan(roof(-6).point.y - 0.69);
});

it('cuts the old flat block when its model is ready and restores the wall on eviction', async () => {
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
    visit.shop.position.y = 47.653;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const frame = uRooms.value[old], size = uRoomSize.value[old];
    const centre = at(0.27, 0);
    expect(frame.x).toBeCloseTo(centre.x, 3);
    expect(frame.y).toBeCloseTo(centre.z, 3);
    expect(frame.w).toBeCloseTo(Math.cos(yaw), 4);
    expect(size.x).toBeGreaterThan(10.24);
    expect(size.x).toBeLessThan(14.4);
    expect(size.z).toBeGreaterThan(52.8125);
    expect(size.w).toBeGreaterThan(12.93);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('keeps the threshold and a continuous pavement open without walking through the hoops or pole', () => {
  const nav = playableGrid();
  const route = [at(-16.1, 6.43), at(-12.29, 9.77), at(-9.24, 6.43), at(-4.86, 2.37),
    at(-1.43, 2.6), at(door, 2.53), at(door, 0.87), at(door, 5.01), at(6.83, 4.49),
    at(5.11, 6.43), at(16.81, 6.43), at(12.12, 7.24), at(12.35, 10.45), at(0.01, 10.1),
    at(-8.98, 6.43), at(-16.3, 6.43)];
  for (const [i, p] of route.entries()) {
    expect(nav.positionOpen(p)).toBe(true);
    if (i) expect(clearPath(nav, route[i - 1], p)).toBe(true);
  }
  for (let k = 0; k <= 24; k++) {
    const d = 6.1 + k * 0.05;
    expect(clearPath(nav, at(-16.1, d), at(16.81, d))).toBe(true);
  }
  for (const [u, d] of [[-5.7, 0], [door, 0], [-2.46, 0.67], [-0.3, 0.67], [3.65, 1.26],
    [5.71, 0.02], [pole, edge], [9.56, 5.57], [10.1, 4], [-10.49, 5.21]])
    expect(nav.positionOpen(at(u, d))).toBe(false);
});
