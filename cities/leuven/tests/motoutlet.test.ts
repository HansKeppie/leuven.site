import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, motoutlet, motoutletLocal } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { left, right, door, rails, boels, selekt, x, z, yaw, file } = motoutlet;
const at = (u: number, d: number) => frontPoint(motoutlet, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('places the Neringenweg record beside Boels and reserves both sides of the lane', async () => {
  // The operator route ends inside the shared block, well away from Volvo.
  const pin = motoutletLocal(toX(4.7187778), toZ(50.8482298));
  expect(pin.u).toBeCloseTo(-19.234, 2);
  expect(pin.v).toBeCloseTo(-17.129, 2);
  expect(Math.hypot(x - selekt.x, z - selekt.z)).toBeCloseTo(38.706, 2);
  for (const [site, u, d, wx, wz] of [
    [motoutlet, boels, 0, 1301, 3521.1875], [motoutlet, right, 0, 1313.75, 3494.25],
    [motoutlet, right, -10.01, 1304.6875, 3490], [motoutlet, boels, -9.98, 1292, 3516.875],
    [selekt, -10.497, 0.009, 1322.3125, 3473.0625], [selekt, 5.822, 0.007, 1314.25, 3458.875],
  ] as const) {
    const p = frontPoint(site, u, d);
    expect(Math.hypot(p.x - wx, p.z - wz)).toBeLessThan(0.05);
  }
  const source = readFileSync(dir + 'windows.json', 'utf8');
  expect(JSON.parse(source)).toContainEqual(['Motoutlet', 'Neringenweg', 'motorcycle', selekt.x, selekt.z, selekt.yaw, 8.8]);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(source));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Neringenweg')).toEqual([
      ['Motoutlet', 'Neringenweg', 'motorcycle', x, z, yaw, right - left],
    ]);
    for (const [site, u, d] of [
      [motoutlet, boels, 0], [motoutlet, left, 0], [motoutlet, door, -0.18], [motoutlet, right, 0],
      [motoutlet, right, -6.79], [motoutlet, 7.39, -19.3],
      [selekt, 0, 0], [selekt, -16.88, -9.07], [selekt, -10.497, 0], [selekt, 10.77, -3.58],
    ] as const) {
      const p = frontPoint(site, u, d);
      expect(hasDisplay(p.x, p.z)).toBe(true);
    }
    const lane = at(12.32, -4.31);
    expect(hasDisplay(lane.x, lane.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('fits two distinct signs and doors, cabinet glazing, railings and all three showroom walls', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [71.276, 7.331, 55.276], tolerance: 0.02,
    parts: {
      Motoutlet_Shell: 1, Motoutlet_Canopy: 1, Motoutlet_Sign: 1, Motoutlet_Door: 1,
      Motoutlet_Stock: 1, Motoutlet_Screen: 1, Motoutlet_Decals: 1, Motoutlet_Forecourt: 1,
      Motoutlet_Rails: 1, Motoutlet_Boels: 1, Motoutlet_Yard: 1, Motoutlet_Selekt: 1, Motoutlet_Glass: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  scene.updateMatrixWorld(true);
  const hits = (u: number, y: number, d = 3, du = 0, dy = 0, dd = -1) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(du, dy, dd)).intersectObject(scene);
  for (const [u, y] of [[-7.55, 1.722], [door, 3.732], [1.84, 3.956]]) {
    expect(hits(u, y)[0].object.name).toBe('Motoutlet_Sign');
  }
  expect(hits(-14.99, 4.237)[0].object.name).toBe('Motoutlet_Boels');
  const fascia = hits(door, 3.172)[0];
  expect(fascia.object.name).toBe('Motoutlet_Canopy');
  expect(fascia.point.z).toBeCloseTo(1.211, 2);
  for (const u of [door - 0.32, door + 0.32]) {
    const entry = hits(u, 1.4)[0];
    expect(entry.object.name).toBe('Motoutlet_Door');
    expect(entry.point.z).toBeCloseTo(-0.148, 2);
  }
  for (const u of [1.624, 7.512]) {
    const glass = hits(u, 1.288);
    expect(glass[0].object.name).toBe('Motoutlet_Screen');
    expect(glass[2].object.name).toBe('Motoutlet_Stock');
  }
  expect(hits(0.557, 1.63)[0].object.name).toBe('Motoutlet_Decals');
  for (const u of rails) expect(hits(u, 0.986)[0].object.name).toBe('Motoutlet_Rails');
  expect(hits(3.528, 0.192)[0].object.name).toBe('Motoutlet_Rails');
  expect(hits(10.759, 1.67, 12, 1, 0, 0)[0].object.name).toBe('Motoutlet_Yard');
  expect(hits(6.281, 4, 8.589, 0, -1, 0)[0].object.name).toBe('Motoutlet_Forecourt');
  expect(hits(2.753, 7, -4.754, 0, -1, 0)[0].point.y).toBeCloseTo(4.387, 2);
  const delta = selekt.yaw - yaw;
  for (const [u, d, angle] of [[-13.842, -4.731, -0.956], [0, 0, 0], [8.426, -1.856, 0.621]]) {
    const p = frontPoint(selekt, u, d);
    const local = motoutletLocal(p.x, p.z);
    const a = Math.sin(delta + angle), b = Math.cos(delta + angle);
    const edge = hits(local.u + a * 2, 2.935, local.v + b * 2, -a, 0, -b)[0];
    expect(edge.object.name).toBe('Motoutlet_Selekt');
    expect(edge.distance).toBeCloseTo(1.692, 1);
  }
});

it('cuts only the shared low bay and the showroom roof while the model is loaded', async () => {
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
    visit.shop.position.y = 55.066;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 2);
    const frame = uRooms.value[old], size = uRoomSize.value[old];
    const centre = motoutletLocal(frame.x, frame.y);
    expect(centre.v).toBeCloseTo(0, 3);
    expect(centre.u - size.x).toBeLessThan(boels);
    expect(centre.u + size.x).toBeGreaterThan(right);
    expect(size.w).toBeCloseTo(10.02);
    const apron = uRooms.value[old + 1], top = uRoomSize.value[old + 1];
    expect(apron.w).toBeCloseTo(Math.cos(selekt.yaw), 4);
    expect(top.y).toBeGreaterThan(58.362);
    expect(top.z).toBeGreaterThan(60.3125);
    expect(top.w).toBeLessThan(10);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('walks from the original marker to the striped rail gap, across the glass and along the lane', () => {
  const nav = playableGrid();
  const route = [at(40.691, -7.623), at(45.17, -1.47), at(36.28, 5.63), at(27.61, 8.61), at(24.48, 15.725),
    at(20.16, 21.5), at(13.491, 23.869), at(5.87, 24.46), at(-1.85, 24.129), at(-10.918, 24.216),
    at(-5.68, 19.718), at(-5.91, 11.218), at(-6.216, 5.614), at(-4.021, 3.737), at(door, 1.005),
    at(-4.021, 3.975), at(0.513, 3.121), at(4.617, 2.52), at(7.512, 4.471), at(11.066, 2.976),
    at(12.245, -3.491), at(12.486, -7.84), at(12.78, 1.841), at(12.137, 6.148), at(9.74, 11.82),
    at(8.167, 16.79), at(-1.178, 16.405)];
  for (const [i, p] of route.entries()) {
    expect(nav.positionOpen(p)).toBe(true);
    if (i) expect(clearPath(nav, route[i - 1], p)).toBe(true);
  }
  for (let k = 0; k <= 24; k++) {
    const u = door - 0.5 + k / 24, d = 0.828 + k * 0.05;
    expect(clearPath(nav, at(u, 0.783), at(u, 5.092))).toBe(true);
    expect(clearPath(nav, at(-8.191, 2.966 + d), at(10.47, 2.966 + d))).toBe(true);
    expect(clearPath(nav, at(right + d, -8.04), at(right + d, 6.771))).toBe(true);
    expect(clearPath(nav, at(-0.123, d + 0.699), at(8.19, d + 0.699))).toBe(true);
  }
  for (const [u, d] of [[door, 0], [rails[0], 1.763], [rails[1], 1.458], [0.224, 0.603],
    [-8.89, 12.188], [-12.729, 18.614], [16.174, 12.133], [17.76, 6.021], [15.87, 3.282],
    [right, -5.623], [8.32, -5.23]]) expect(nav.positionOpen(at(u, d))).toBe(false);
});
