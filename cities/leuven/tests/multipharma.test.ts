import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, multipharma, multipharmaLocal } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { left, right, door, posts, kerb, wall, x, z, yaw, file } = multipharma;
const at = (u: number, d: number) => frontPoint(wall, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('matches number 123 to the wall on the drive and reserves the adjoining shutters', async () => {
  const centre = multipharmaLocal(toX(4.7350154538), toZ(50.88129487167));
  expect(centre.u).toBeCloseTo(0.063, 2);
  expect(centre.v).toBeCloseTo(-6.949, 2);
  expect(at(left, 0).x).toBeCloseTo(2421.0625, 3);
  expect(at(left, 0).z).toBeCloseTo(-163.3125, 3);
  expect(at(right, 0).x).toBeCloseTo(2429.5, 3);
  expect(at(right, 0).z).toBeCloseTo(-157.75, 3);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Désiré Mellaertsstraat')).toEqual([
      ['Multipharma', 'Désiré Mellaertsstraat', 'pharmacy', x, z, yaw, 8.8],
    ]);
    const reserved = (u: number, d: number) => hasDisplay(at(u, d).x, at(u, d).z);
    for (const [u, d] of [[-14.967, -0.276], [-8.7, -0.13], [left, 0], [door, 0], [right, 0],
      [right, -1.927], [right, -6.5], [right, -12.64]]) expect(reserved(u, d)).toBe(true);
    expect(reserved(6.7, -4.13)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('fits two bays, a recessed door, a double-sided cross and a shared roof over eight paired windows', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [21.33, 10.456, 16.721], tolerance: 0.02,
    parts: {
      Multipharma_Brick: 1, Multipharma_Tile: 1, Multipharma_Roof: 1, Multipharma_Shutters: 1,
      Multipharma_Glass: 1, Multipharma_Drive: 1, Multipharma_Lime: 1, Multipharma_WestGlass: 1,
      Multipharma_Door: 1, Multipharma_Display: 1, Multipharma_Screen: 1, Multipharma_Sign: 1,
      Multipharma_Cross: 1, Multipharma_Led: 1, Multipharma_Footway: 1, Multipharma_Posts: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  scene.position.set(x, 0, z);
  scene.rotation.y = yaw;
  scene.updateMatrixWorld(true);
  const point = (u: number, y: number, d: number) => new Vector3(at(u, d).x, y, at(u, d).z);
  const hit = (u: number, y: number, d = 3, du = 0, dy = 0, dd = -1) => {
    const a = point(u, y, d), b = point(u + du, y + dy, d + dd);
    return new Raycaster(a, b.sub(a).normalize()).intersectObject(scene)[0];
  };
  expect(hit(-11.4, 1.3).object.name).toBe('Multipharma_Shutters');
  expect(hit(door, 1.367).object.name).toBe('Multipharma_Door');
  expect(hit(door, 1.367).distance).toBeCloseTo(3.2, 2);
  expect(hit(-2.978, 3.376).object.name).toBe('Multipharma_Sign');
  expect(hit(-1.001, 1.31).object.name).toBe('Multipharma_Screen');
  expect(hit(2.12, 1.14).object.name).toBe('Multipharma_Screen');
  expect(hit(0.639, 3.145).object.name).toBe('Multipharma_Cross');
  for (const side of [-1, 1])
    expect(hit(0.639 - side, 3.145, 0.889, side, 0, 0).object.name).toBe('Multipharma_Led');
  for (const u of [-11.989, -10.177, -8.378, -6.45, -3.35, -1.611, 0.06, 1.297])
    expect(hit(u, 4.5).object.name).toBe('Multipharma_Glass');
  expect(hit(7, 1.76, -1.898, -1, 0, 0).object.name).toBe('Multipharma_WestGlass');
  expect(hit(5.16, 11, -6.026, 0, -1, 0).object.name).toBe('Multipharma_Drive');
  for (const u of [-13.108, -4.727, 2.431])
    expect(hit(u, 11, -4.305, 0, -1, 0).object.name).toBe('Multipharma_Tile');
  for (const u of posts) {
    expect(hit(u, 0.425).object.name).toBe('Multipharma_Posts');
    expect(hit(u, 0.425).distance).toBeCloseTo(3 - kerb - 0.074, 2);
    expect(hit(u, 1, 1.06, 0, -1, 0).object.name).toBe('Multipharma_Footway');
  }
});

it('clears the two tile gables only while the shared roof is loaded', async () => {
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
    visit.shop.position.y = 36.179;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const frame = uRooms.value[old], size = uRoomSize.value[old];
    const centre = multipharmaLocal(frame.x, frame.y);
    expect(centre.v).toBeCloseTo(0, 3);
    expect(frame.w).toBeCloseTo(Math.cos(wall.yaw), 4);
    expect(centre.u - size.x).toBeLessThan(-14.97);
    expect(centre.u + size.x).toBeGreaterThan(5.125);
    expect(centre.u + size.x).toBeLessThan(5.28);
    expect(size.z).toBeGreaterThan(44.313);
    expect(size.w).toBeGreaterThan(13.972);
    expect(size.w).toBeLessThan(14.1);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('walks both ways behind the three posts, up to the glass door and around the driveway', () => {
  const nav = playableGrid();
  const route = [at(-17.42, 3.8), at(-11.46, 2.77), at(-6.57, 2.88), at(-2.81, 3.09), at(door, 3.23),
    at(3.75, 2.83), at(8.46, 2.7), at(9.22, -3.58), at(11.03, -6.66), at(12.68, 3.94),
    at(4.4, 6.17), at(0.4, 8.83), at(-3.61, 8.07), at(-8.37, 5.08), at(-14.6, 2.84),
    at(-9.74, 1.05), at(-3.48, 1.05), at(door, 1.05), at(6.5, 1.05), at(6.5, -4.58)];
  for (const [i, p] of route.entries()) {
    expect(nav.positionOpen(p)).toBe(true);
    if (i) expect(clearPath(nav, route[i - 1], p)).toBe(true);
  }
  for (let k = 0; k <= 19; k++) {
    const d = 0.65 + k * 0.05;
    expect(clearPath(nav, at(-14.35, d), at(5.96, d))).toBe(true);
    expect(clearPath(nav, at(right + d, 1.07), at(right + d, -6.7))).toBe(true);
  }
  for (const u of posts) expect(nav.positionOpen(at(u, kerb))).toBe(false);
  for (const u of [-14.45, -10.85, left, -2.57, door, 3.01, right - 0.29])
    expect(nav.positionOpen(at(u, Math.min(0, u - left) * 0.0279))).toBe(false);
  for (const d of [-0.25, -2.22, -5.73]) expect(nav.positionOpen(at(right, d))).toBe(false);
  for (const d of [-3.61, -4.55, -5.73, -6.21]) expect(nav.positionOpen(at(5.58, d))).toBe(false);
});
