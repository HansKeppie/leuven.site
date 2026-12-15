import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, parkpoort } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const at = (u: number, d: number) => frontPoint(parkpoort, u, d);
const { left, right, door, join, steps, yaw, file } = parkpoort;
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('keeps the pin at number 193 but puts the pharmacy door below the balcony at 191', async () => {
  // Published address centroids constrain the houses, not the door positions.
  const along = (x: number, z: number) => (x - parkpoort.x) * Math.cos(yaw) - (z - parkpoort.z) * Math.sin(yaw);
  const a = along(toX(4.707878037), toZ(50.868807861));
  const b = along(toX(4.707821701), toZ(50.868757503));
  const c = along(toX(4.707741644), toZ(50.868747038));
  expect(a).toBeCloseTo(0, 1);
  expect(a).toBeLessThan(join);
  expect(b).toBeGreaterThan(steps);
  expect(b).toBeLessThan(door);
  expect(c).toBeGreaterThan(right);
  for (const [u, x, z] of [[left, 519.3125, 1217.0625], [join, 514.4375, 1219.6875], [right, 508.625, 1222.625]]) {
    const p = at(u, 0);
    expect(Math.hypot(x - p.x, z - p.z)).toBeLessThan(0.17);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Erasme Ruelensvest')).toEqual([
      ['Apotheek Parkpoort', 'Erasme Ruelensvest', 'pharmacy', parkpoort.x, parkpoort.z, yaw, 5.38],
    ]);
    const covered = (u: number) => {
      const p = at(u, 0);
      return hasDisplay(p.x, p.z);
    };
    expect([left + 0.1, join, steps, door, right - 0.1].map(covered)).toEqual([true, true, true, true, true]);
    expect(covered(right + 1.24)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('fits two legible sides of the blade, a separate raised door and a recessed pharmacy threshold', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [11.982, 9.517, 10.7], tolerance: 0.02,
    parts: {
      Parkpoort_Brick: 1, Parkpoort_Flats: 1, Parkpoort_Gate: 1, Parkpoort_Display: 1,
      Parkpoort_Screen: 1, Parkpoort_Frames: 1, Parkpoort_Balcony: 1, Parkpoort_Cross: 1,
      Parkpoort_Led: 1, Parkpoort_Mansard: 1, Parkpoort_Glass: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  const hit = (u: number, y: number) =>
    new Raycaster(new Vector3(u, y, 3), new Vector3(0, 0, -1)).intersectObject(scene)[0];
  expect(hit(0, 1.47).object.name).toBe('Parkpoort_Glass');
  expect(hit(1.64, 1.41).point.z).toBeLessThan(-0.2);
  expect(hit(steps, 0.21).object.name).toBe('Parkpoort_Gate');
  expect(hit(steps, 2.92).object.name).toBe('Parkpoort_Led');
  expect(hit(door, 1.44).object.name).toBe('Parkpoort_Screen');
  expect(hit(door, 1.44).point.z).toBeCloseTo(-0.31, 2);
  expect(hit(door, 3.63).object.name).toBe('Parkpoort_Balcony');
  expect(hit(door, 3.63).point.z).toBeGreaterThan(0.9);
  // Looking up from inside the residential recesses must hit a lintel,
  // even where the generated building has been cut away.
  for (const [u, top] of [[1.64, 2.154], [steps, 3.236]]) {
    const recess = new Raycaster(new Vector3(u, 1.9, -0.21), new Vector3(0, 1, 0));
    expect(recess.intersectObject(scene)[0].point.y).toBeCloseTo(top, 2);
  }
  for (const u of [steps, door]) {
    expect(hit(u + 0.23, 5.37).object.name).toBe('Parkpoort_Glass');
    expect(hit(u, 7.68).object.name).toBe('Parkpoort_Glass');
  }
  for (const side of [-1, 1]) {
    const cross = new Raycaster(new Vector3(5.347 + side, 5.29, 0.91), new Vector3(-side, 0, 0));
    expect(cross.intersectObject(scene)[0].object.name).toBe('Parkpoort_Led');
  }
});

it('opens only the three ground-floor doors when its model is ready and restores the wall on eviction', async () => {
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
    const centre = (frame.x - parkpoort.x) * Math.cos(yaw) - (frame.y - parkpoort.z) * Math.sin(yaw);
    expect(centre - size.x).toBeGreaterThan(0.8);
    expect(centre - size.x).toBeLessThan(1.06);
    expect(centre + size.x).toBeGreaterThan(door + 0.77);
    expect(centre + size.x).toBeLessThan(right - 1.19);
    expect(size.z).toBeLessThan(visit.shop.position.y + 3.38);
    expect(size.w).toBeGreaterThan(1.86);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('walks both approaches and reaches the pharmacy while keeping all three doors solid', () => {
  const nav = playableGrid();
  const route = [at(-9.2, 4.2), at(-3.4, 2.1), at(0.2, 2.1), at(steps, 2.14), at(door, 2.12),
    at(door, 1.26), at(10.61, 1.87), at(17.71, 2.19), at(15.48, 5.97), at(6.1, 7.17),
    at(2.67, 9.56), at(door, 4), at(-3.1, 2.2)];
  for (const [i, p] of route.entries()) {
    expect(nav.positionOpen(p)).toBe(true);
    if (i) expect(clearPath(nav, route[i - 1], p)).toBe(true);
  }
  for (const u of [1.64, steps, door]) expect(nav.positionOpen(at(u, 0.08))).toBe(false);
});
