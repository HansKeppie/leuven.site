import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, moeys, moeysLocal } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { left, right, door, gate, sign, x, z, yaw, file } = moeys;
const at = (u: number, d: number) => frontPoint(moeys, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('uses the whole 20.54 m wall at number 13 and keeps the address pin separate from the entrance', async () => {
  const pin = moeysLocal(toX(4.632059220694494), toZ(50.86234035483958));
  expect(pin.u).toBeCloseTo(-16.764, 2);
  expect(pin.v).toBeCloseTo(5.689, 2);
  for (const [u, d, wx, wz] of [[left, 0, -4809.3125, 1947], [right, 0, -4803.0625, 1966.5625],
    [right, -12, -4791.625, 1962.9375], [left, -12, -4797.875, 1943.375]]) {
    expect(Math.hypot(at(u, d).x - wx, at(u, d).z - wz)).toBeLessThan(0.04);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Paardenstraat')).toEqual([
      ['Moeys', 'Paardenstraat', 'glaziery', x, z, yaw, right - left],
    ]);
    const reserved = (u: number, d: number) => hasDisplay(at(u, d).x, at(u, d).z);
    for (const u of [left, -5, door, 6, right]) {
      expect(reserved(u, 0)).toBe(true);
      expect(reserved(u, -12)).toBe(true);
    }
    for (const u of [left, right]) expect(reserved(u, -6.117)).toBe(true);
    expect(reserved(right + 1.8, 0)).toBe(false);
    expect(reserved(pin.u, pin.v)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('folds each of the four bays around samples and wraps and places a diamond on the gate and entrance', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [27.425, 8.464, 22.438], tolerance: 0.02,
    parts: {
      Moeys_Pebble: 1, Moeys_Roof: 1, Moeys_Glass: 1, Moeys_Frames: 1, Moeys_Screen: 1,
      Moeys_Samples: 1, Moeys_Wraps: 1, Moeys_Portal: 1, Moeys_Door: 1, Moeys_Directory: 1,
      Moeys_Footway: 1, Moeys_Forecourt: 1, Moeys_Privet: 1, Moeys_Parking: 1, Moeys_Gate: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  scene.updateMatrixWorld(true);
  const hits = (u: number, y: number, d = 3, du = 0, dy = 0, dd = -1) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(du, dy, dd)).intersectObject(scene);
  for (const offset of [-8, -4, 4, 8]) {
    const u = door + offset;
    for (const delta of [-1.1, 0, 1.1]) {
      const [pane, print] = hits(u + delta, 4.78);
      expect(pane.object.name).toBe('Moeys_Screen');
      expect(pane.point.z).toBeCloseTo(delta ? 0.182 : 0.289, 2);
      expect(print.object.name).toBe('Moeys_Wraps');
    }
    for (const delta of [-1.68, -0.56, 0.56, 1.68])
      expect(hits(u + delta, 4.78)[0].object.name).toBe('Moeys_Frames');
    const top = hits(u, 9.18, -6.03, 0, -1, 0)[0];
    expect(top.object.name).toBe('Moeys_Roof');
    expect(top.point.y).toBeCloseTo(7.804, 2);
  }
  expect(hits(5.342, 1.33)[1].object.name).toBe('Moeys_Samples');
  expect(hits(door, 7.352)[0].object.name).toBe('Moeys_Portal');
  for (const direction of [-1, 1]) {
    const leaf = hits(door + 0.41 * direction, 1.26)[0];
    expect(leaf.object.name).toBe('Moeys_Door');
    expect(leaf.point.z).toBeCloseTo(-0.622, 1);
    expect(hits(door - direction * 2, 2.833, sign, direction, 0, 0)[0].object.name).toBe('Moeys_Directory');
  }
  expect(hits(13.74, 2, -1)[0].object.name).toBe('Moeys_Gate');
  expect(hits(11.3, 4, -3, -1, 0, 0)[0].object.name).toBe('Moeys_Pebble');
  expect(hits(4, 2, 4, 0, -1, 0)[0].object.name).toBe('Moeys_Privet');
  for (const [u, d, h] of [[4.23, 7.24, -0.01], [-4.23, 7.24, -0.147], [0.4, 2, 0.005], [14.5, -3.429, 0.449]]) {
    const surface = hits(u, 2, d, 0, -1, 0)[0];
    expect(surface.object.name).toBe(u > right ? 'Moeys_Forecourt' : 'Moeys_Footway');
    expect(surface.point.y).toBeCloseTo(h, 2);
  }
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
    visit.shop.position.y = 38.322;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const frame = uRooms.value[old], size = uRoomSize.value[old];
    const centre = moeysLocal(frame.x, frame.y);
    expect(centre.v).toBeCloseTo(0, 3);
    expect(frame.w).toBeCloseTo(Math.cos(yaw), 4);
    expect(centre.u - size.x).toBeLessThan(left);
    expect(centre.u + size.x).toBeGreaterThan(right);
    expect(centre.u + size.x).toBeLessThan(right + 0.16);
    expect(size.z).toBeGreaterThan(46.063);
    expect(size.w).toBeGreaterThan(12.03);
    expect(size.w).toBeLessThan(12.2);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('walks on either side of the directory, between the beds to the threshold and up the service drive', () => {
  const nav = playableGrid();
  const route = [at(-17.18, 10.837), at(-12.868, 10.12), at(-8.349, 9.54), at(-5.701, 12.494),
    at(-1.203, 12.307), at(3.231, 12.321), at(7.643, 12.402), at(13.463, 10.15), at(18.225, 9.752),
    at(15.136, 6.108), at(13.974, -0.18), at(13.208, -4.773), at(14.056, 1.387), at(12.974, 7.654),
    at(9.682, 9.661), at(6.571, 6.852), at(6.615, 4.853), at(3.254, 4.997), at(1.615, 5.772),
    at(0.256, 3.985), at(0.241, 1.225), at(door, 0.385), at(0.337, 4.643), at(-2.441, 5.727),
    at(-5.133, 4.735), at(-8.662, 6.247), at(-5.83, 6.82), at(-2.287, 7.735), at(-2.196, 9.637),
    at(2.774, 9.785), at(5.3, 9.522)];
  for (const [i, p] of route.entries()) {
    expect(nav.positionOpen(p)).toBe(true);
    if (i) expect(clearPath(nav, route[i - 1], p)).toBe(true);
  }
  for (let k = 0; k <= 24; k++) {
    const u = door - 0.5 + k / 24, d = 9.229 + k * 0.05, lane = 12.58 + k * 0.1;
    expect(clearPath(nav, at(u, 0.783), at(u, 5.092))).toBe(true);
    expect(clearPath(nav, at(-12.191, d), at(18.47, d))).toBe(true);
    expect(clearPath(nav, at(lane, -5.24), at(lane, 6.771))).toBe(true);
  }
  for (const [u, d] of [[left, 0], [right, 0], [door, -0.622], [door, sign], [12, gate], [15.4, gate],
    [16.78, 4.889], [10.96, 4.284], [-4, 3.54], [7.63, 3.89], [-5, 1.254], [5, 1.254]])
    expect(nav.positionOpen(at(u, d)), u + ', ' + d).toBe(false);
});
