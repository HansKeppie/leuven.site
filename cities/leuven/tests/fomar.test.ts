import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import { fomar, fomarLamp, fomarLocal, frontPoint } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { left, join, right, door, side, garage, slope, stops, kerb, x, z, yaw, file } = fomar;
const at = (u: number, d: number) => frontPoint(fomar, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('replaces Malvaux at 199 with one FØMAR office around the corner at Wijngaardlaan 2C', async () => {
  const centre = fomarLocal(toX(4.6901255648713081), toZ(50.860222836652483));
  expect(centre.u).toBeCloseTo(-0.167, 2);
  expect(centre.v).toBeCloseTo(-8.091, 2);
  for (const [u, d, wx, wz] of [[left, -0.013, -735.0625, 2170.875], [join, 0, -738.5625, 2175.75],
    [right, -0.281, -741.75, 2180.6875], [left - 14.96 * slope, -14.972, -722.125, 2178.5]]) {
    expect(Math.hypot(at(u, d).x - wx, at(u, d).z - wz)).toBeLessThan(0.01);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(([name]) => name.includes('Malvaux'))).toBe(false);
    expect(shops.filter(([name]) => name === 'FØMAR')).toEqual([
      ['FØMAR', 'Waversebaan', 'office', x, z, yaw, join - left],
    ]);
    const reserved = (u: number, d: number) => hasDisplay(at(u, d).x, at(u, d).z);
    for (const [u, d] of [[left, 0], [join, 0], [door, 0], [left + slope * side, side], [-4.62, garage],
      [3.825, 0], [right, -0.28], [right, -6.877], [10.78, -12.07], [0.19, -15.1]])
      expect(reserved(u, d)).toBe(true);
    expect(reserved(12.81, -2.1)).toBe(false);
    expect(reserved(-8.652, -3.008)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('faces each sign towards its own street and fits the doors, two ridges, ramp and kerb furniture', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [30.604, 9.645, 18.242], tolerance: 0.02,
    parts: {
      Fomar_Lime: 1, Fomar_House: 1, Fomar_Tile: 1, Fomar_Roof: 1, Fomar_Glass: 1,
      Fomar_Window: 1, Fomar_Sign: 1, Fomar_Door: 1, Fomar_Entry: 1, Fomar_Garage: 1,
      Fomar_Neighbour: 1, Fomar_Posts: 1, Fomar_Parking: 1, Fomar_Footway: 1, Fomar_Privet: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  scene.updateMatrixWorld(true);
  const hits = (u: number, y: number, d = 3, du = 0, dy = 0, dd = -1) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(du, dy, dd)).intersectObject(scene);
  expect(hits(-0.071, 1.881)[0].object.name).toBe('Fomar_Window');
  expect(hits(1.039, 1.427)[0].object.name).toBe('Fomar_Door');
  expect(hits(door, 1.87)[0].object.name).toBe('Fomar_Glass');
  expect(hits(door, 1.87)[0].point.z).toBeCloseTo(-0.111, 2);
  expect(hits(-8, 4.311, -2.077, 1, 0, 0)[0].object.name).toBe('Fomar_Sign');
  const entry = hits(-8, 1.551, side, 1, 0, 0)[0];
  expect(entry.object.name).toBe('Fomar_Entry');
  expect(entry.point.x).toBeCloseTo(left + slope * side, 2);
  const shutter = hits(-7, 1.97, garage, 1, 0, 0)[0];
  expect(shutter.object.name).toBe('Fomar_Garage');
  expect(shutter.point.x).toBeCloseTo(-4.616, 2);
  const below = (u: number, d: number, y = 2) => hits(u, y, d, 0, -1, 0);
  for (const [u, d, level] of [[0, -5.172, 9.042], [6, -4.25, 9.093], [2, -13, 3.382]]) {
    const top = below(u, d, 11)[0];
    expect(top.object.name).toBe('Fomar_Roof');
    expect(top.point.y).toBeCloseTo(level, 2);
  }
  for (const [u, d, h] of [[4, 1.212, 0.02], [-8, -7, -0.232], [-12.6, -5, -0.469]]) {
    const surface = below(u, d)[0];
    expect(surface.object.name).toBe('Fomar_Footway');
    expect(surface.point.y).toBeCloseTo(h, 2);
  }
  const [shoe, ground] = below(-5.62, -5.22);
  expect(shoe.object.name).toBe('Fomar_Entry');
  expect(ground.object.name).toBe('Fomar_Footway');
  expect(Math.abs(shoe.point.y - ground.point.y)).toBeLessThan(0.012);
  expect(below(-4.52, -5.349)[0].point.y).toBeCloseTo(0.16, 2);
  expect(below(3.826, 0.356)[0].object.name).toBe('Fomar_Neighbour');
  const lamp = fomarLocal(fomarLamp.x, fomarLamp.z);
  expect(below(lamp.u, lamp.v, 7)[0].object.name).toBe('Fomar_Posts');
  for (const u of kerb) expect(below(u, -0.298)[0].object.name).toBe('Fomar_Parking');
  for (const d of stops) expect(below(-7.136 + slope * d, d)[0].object.name).toBe('Fomar_Parking');
});

it('replaces the full pitched roof on load and restores the original walls on eviction', async () => {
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
    visit.shop.position.y = 49.915;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const frame = uRooms.value[old], size = uRoomSize.value[old];
    const centre = fomarLocal(frame.x, frame.y);
    expect(centre.v).toBeCloseTo(0, 3);
    expect(frame.w).toBeCloseTo(Math.cos(yaw), 4);
    expect(centre.u - size.x).toBeLessThan(-4.44);
    expect(centre.u + size.x).toBeGreaterThan(10.935);
    expect(centre.u + size.x).toBeLessThan(11.13);
    expect(size.z).toBeGreaterThan(58.563);
    expect(size.w).toBeGreaterThan(15.151);
    expect(size.w).toBeLessThan(15.43);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('reaches both thresholds, circles the wheel stops and walks past 201 in both directions', () => {
  const nav = playableGrid();
  const route = [at(-19.06, 5.318), at(-11.638, 5.352), at(-7.96, 2.1), at(-4.18, 1.98),
    at(-1.643, 5.559), at(3.513, 6.037), at(8.442, 5.701), at(14.932, 3.396), at(16.071, 1.412),
    at(11.634, 1.38), at(7.473, 2.337), at(3.44, 2.655), at(1.712, 2.593), at(door, 0.813),
    at(-0.936, 2.531), at(-3.975, 1.778), at(-5.689, 0.902), at(-5.798, -2.129), at(-5.875, -5.773),
    at(-4.425, side), at(-5.999, -8.747), at(-5.989, -12.297), at(-8.75, -11.526), at(-10.621, -7.989),
    at(-11.72, -3.721), at(-10.49, -0.916), at(-9.842, 1.177), at(-6.488, 1.177), at(-3.84, 1.246),
    at(1.77, 1.273), at(4.687, 1.273), at(7.624, 1.273), at(9.974, 1.31), at(14.26, 1.238)];
  for (const [i, p] of route.entries()) {
    expect(nav.positionOpen(p)).toBe(true);
    if (i) expect(clearPath(nav, route[i - 1], p)).toBe(true);
  }
  for (let k = 0; k <= 24; k++) {
    const u = -6.434 + k * 0.05, d = 0.893 + k * 0.05, lane = -10.68 + k * 0.05;
    expect(clearPath(nav, at(u, -13.775), at(u, -0.983))).toBe(true);
    expect(clearPath(nav, at(-12.191, d), at(15.112, d))).toBe(true);
    expect(clearPath(nav, at(lane, -14.351), at(lane, -1.422))).toBe(true);
  }
  for (const u of kerb) expect(nav.positionOpen(at(u, -0.298))).toBe(false);
  for (const d of stops) expect(nav.positionOpen(at(-7.136 + slope * d, d))).toBe(false);
  for (const [u, d] of [[left, 0], [join, 0], [door, 0], [left + slope * side, side], [-4.628, garage],
    [-10.89, 0.072], [-13.093, -1.947], [3.599, 0.228], [8.688, 0.028], [-12.917, -7.928]])
    expect(nav.positionOpen(at(u, d)), u + ', ' + d).toBe(false);
});
