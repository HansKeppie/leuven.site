import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, delendeker } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const at = (u: number, d: number) => frontPoint(wall, u, d);
const { left, right, door, garage, home, wall, x, z, yaw, file } = delendeker;
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('aligns the garage, steps and pharmacy to the surveyed wall at Pakenstraat 3–5', async () => {
  // The regional address registry gives both numbers the same point,
  // six metres behind the front. The door positions come from photos.
  expect(toX(4.711561365)).toBeCloseTo(wall.x, 1);
  expect(toZ(50.862544448) - wall.z).toBeCloseTo(6.42, 1);
  expect(at(left, 0).x).toBeCloseTo(784.1875, 3);
  expect(at(right, 0).x).toBeCloseTo(772.875, 3);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Pakenstraat')).toEqual([
      ['Apotheek Delendeker', 'Pakenstraat', 'pharmacy', x, z, yaw, 8.8],
    ]);
    const covered = (u: number, d = 0) => {
      const p = at(u, d);
      return hasDisplay(p.x, p.z);
    };
    for (const u of [left + 0.1, garage, home, door, right - 0.1]) expect(covered(u)).toBe(true);
    expect(covered(left, -7.3)).toBe(true);
    expect(covered(right + 1.24)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('fits two bays around the glass leaf, a rising ramp, white upper windows and a two-sided cross', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [11.717, 11.502, 14.183], tolerance: 0.02,
    parts: {
      Delendeker_Brick: 1, Delendeker_Casements: 1, Delendeker_Roof: 1, Delendeker_Stone: 1,
      Delendeker_Garage: 1, Delendeker_Home: 1, Delendeker_Glass: 1, Delendeker_Shelves: 1,
      Delendeker_Shop: 1, Delendeker_Posters: 1, Delendeker_Screen: 1, Delendeker_Ramp: 1,
      Delendeker_Cross: 1, Delendeker_Led: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  scene.position.set(x, 0, z);
  scene.rotation.y = yaw;
  scene.updateMatrixWorld(true);
  const point = (u: number, y: number, d: number) => new Vector3(at(u, d).x, y, at(u, d).z);
  const hit = (u: number, y: number) =>
    new Raycaster(point(u, y, 3), new Vector3(0, 0, 1)).intersectObject(scene)[0];
  expect(hit(garage + 0.18, 1.47).object.name).toBe('Delendeker_Garage');
  expect(hit(home, 0.18).object.name).toBe('Delendeker_Home');
  expect(hit(home, 1.44).point.z - wall.z).toBeCloseTo(0.92, 2);
  for (const u of [0.19, door, 4.65]) expect(hit(u, 1.44).object.name).toBe('Delendeker_Screen');
  expect(hit(door, 1.44).point.z - wall.z).toBeCloseTo(0.6, 2);
  for (const d of [0.32, 0.06, -0.18, -0.48]) {
    const ramp = new Raycaster(point(door, 1, d), new Vector3(0, -1, 0)).intersectObject(scene)[0];
    expect(ramp.object.name).toBe('Delendeker_Ramp');
    expect(Math.abs(ramp.point.y - (0.125 + (0.393 - d) * 0.2))).toBeLessThan(0.012);
  }
  for (const side of [-1, 1]) {
    const cross = new Raycaster(point(0.19 + side, 3.38, 0.812), new Vector3(side, 0, 0));
    expect(cross.intersectObject(scene)[0].object.name).toBe('Delendeker_Led');
    expect(hit(2.42 * side, 5.13).object.name).toBe('Delendeker_Glass');
  }
  for (const u of [-3.75, -0.08, 3.57]) {
    expect(hit(u, 6.99).object.name).toBe('Delendeker_Glass');
    expect(hit(u, 9.71).object.name).toBe('Delendeker_Glass');
  }
});

it('opens only the ground floor when its model is ready and restores the wall on eviction', async () => {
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
    visit.shop.position.y = 30.211;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const frame = uRooms.value[old], size = uRoomSize.value[old];
    expect(frame.x).toBeCloseTo(wall.x, 3);
    expect(frame.y).toBeCloseTo(wall.z, 3);
    expect(frame.w).toBeCloseTo(-1, 4);
    expect(size.x).toBeGreaterThan(5.23);
    expect(size.x).toBeLessThan(right - 0.2);
    expect(size.z).toBeLessThan(visit.shop.position.y + 3.0);
    expect(size.w).toBeGreaterThan(2.37);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('keeps the pavement and ramp approach clear without walking through any doors', () => {
  const nav = playableGrid();
  const route = [at(-14.45, 3.8), at(-6.93, 2.1), at(garage, 2.15), at(home, 2.1), at(0.48, 2.14),
    at(door, 2.23), at(door, 1.31), at(5.41, 1.84), at(12.35, 2.2), at(15.75, 4.4),
    at(door, 4.17), at(0.24, 8.48), at(-4.7, 5.63), at(-10.8, 2.12)];
  for (const [i, p] of route.entries()) {
    expect(nav.positionOpen(p)).toBe(true);
    if (i) expect(clearPath(nav, route[i - 1], p)).toBe(true);
  }
  for (let k = 0; k <= 24; k++) {
    const d = 0.9 + k * 0.05;
    expect(clearPath(nav, at(-7.3, d), at(7.7, d))).toBe(true);
  }
  for (const u of [garage, home, door, 4.46]) expect(nav.positionOpen(at(u, 0.08))).toBe(false);
  for (const s of [-1, 1]) expect(nav.positionOpen(at(door + s * 0.582, 0.33))).toBe(false);
});
