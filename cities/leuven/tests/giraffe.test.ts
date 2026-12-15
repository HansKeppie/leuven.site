import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, giraffe, giraffeLocal } from '../../../shared/fittedFronts.ts';
import { boardingPoint, streetRoute } from '../../../web/src/game/busTrip.ts';
import type { BusRoute } from '../../../web/src/game/routes.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const at = (u: number, d: number) => frontPoint(giraffe, u, d);
const { left, right, door, front, side, depth, file } = giraffe;
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('anchors number 60 on the enclosed kiosk and reserves both edges of the L-shaped canopy', async () => {
  const centre = giraffeLocal(toX(4.7295778792), toZ(50.8788035763));
  expect(centre.u).toBeCloseTo((side + right) / 2, 1);
  expect(centre.v).toBeCloseTo((front - depth) / 2, 1);
  for (const [u, d, x, z] of [[left, 0, 2039.6875, 110.0625], [right, 0, 2045.1875, 116.625],
    [side, front, 2041.8125, 110.125], [side, -depth, 2046.5625, 106.125]]) {
    const p = at(u, d);
    expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(0.06);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Prins-Regentplein')).toEqual([
      ['Frituur Giraffe', 'Prins-Regentplein', 'fast_food', giraffe.x, giraffe.z, giraffe.yaw, 8.38],
    ]);
    for (const [u, d] of [[left, door], [side, door], [1, front], [1, 0], [1, -depth], [right, front]]) {
      const p = at(u, d);
      expect(hasDisplay(p.x, p.z)).toBe(true);
    }
    const p = at(right + 1.65, front);
    expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('turns the sign and glazed door to the court and the bench and windbreak to the bus lane', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [17.604, 4.236, 10.859], tolerance: 0.02,
    parts: {
      Giraffe_Brick: 1, Giraffe_Bench: 1, Giraffe_Roof: 1, Giraffe_Door: 1, Giraffe_Sign: 1,
      Giraffe_Led: 1, Giraffe_Counter: 1, Giraffe_Screen: 1, Giraffe_Terrace: 1, Giraffe_Stop: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  const street = (u: number, y: number) =>
    new Raycaster(new Vector3(u, y, 4), new Vector3(0, 0, -1)).intersectObject(scene)[0];
  const court = (d: number, y: number) =>
    new Raycaster(new Vector3(-7.22, y, d), new Vector3(1, 0, 0)).intersectObject(scene)[0];
  expect(court(door, 1.293).object.name).toBe('Giraffe_Screen');
  expect(court(door, 1.293).point.x).toBeCloseTo(side + 0.018, 2);
  expect(court(-4.68, 2.869).object.name).toBe('Giraffe_Sign');
  expect(court(-4.68, 2.869).point.x).toBeLessThan(left);
  expect(street(0.8, 0.72).object.name).toBe('Giraffe_Bench');
  expect(street(-1.37, 1.47).object.name).toBe('Giraffe_Screen');
  expect(street(3.592, 2.417).object.name).toBe('Giraffe_Stop');
  expect(street(0.7, 2.941).object.name).toBe('Giraffe_Roof');
  for (const [u, d] of [[2.69, -0.29], [-4.07, door]]) {
    const canopy = new Raycaster(new Vector3(u, 1.66, d), new Vector3(0, 1, 0)).intersectObject(scene)[0];
    expect(canopy.object.name).toBe('Giraffe_Roof');
    expect(canopy.point.y).toBeGreaterThan(2.5);
  }
});

it('cuts away the ridge and low street canopy while preserving the upper storey next door', async () => {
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
    visit.shop.position.y = 38.867;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 2);
    const cut = (u: number, d: number, h: number) => [old, old + 1].some((i) => {
      const frame = uRooms.value[i], dims = uRoomSize.value[i];
      const centre = giraffeLocal(frame.x, frame.y);
      return Math.abs(u - centre.u) < dims.x && d - centre.v > -dims.w && h + visit.shop.position.y < dims.z;
    });
    expect(cut(left, -depth + 0.02, 3.325)).toBe(true);
    expect(cut(2.268, -4.671, 4.383)).toBe(true);
    expect(cut(right - 0.005, -1.578, 3.321)).toBe(true);
    expect(cut(4.232, -4.71, 3.44)).toBe(false);
    expect(cut(4.252, -1.598, 4.17)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('walks from line 3 to the shop door and shelter from both directions without crossing the furniture', () => {
  const nav = playableGrid();
  const routes: BusRoute[] = JSON.parse(readFileSync(dir + 'buses.json', 'utf8'));
  const route = streetRoute(routes.find(r => r.line === '3' && r.destination === 'Herent Keierveld')!);
  const index = route.stops.findIndex(([, name]) => name === 'Kessel-Lo Prins Regentlaan');
  const stop = boardingPoint({ route, index }, p => nav.positionOpen(p))!;
  expect(stop.x).toBeCloseTo(2035.749, 2);
  expect(stop.z).toBeCloseTo(110.171, 2);
  const path = [at(-17.42, 3.55), at(-10.5, 2.77), stop, at(-7.08, -1.47), at(-7.22, door),
    at(-4.13, door), at(-7.22, door), at(-7.22, -8.17), at(-7.22, -5.86), at(-6.98, 2.8),
    at(-1.28, 3.08), at(2.43, 2.8), at(2.676, -0.244), at(2.43, 2.8), at(5.41, 2.72),
    at(12.35, 2.72), at(15.75, 4.4), at(2.43, 5.17), at(0.24, 8.48), at(-4.7, 5.63), at(-10.8, 2.81)];
  for (const [i, p] of path.entries()) {
    expect(nav.positionOpen(p)).toBe(true);
    if (i) expect(clearPath(nav, path[i - 1], p)).toBe(true);
  }
  // Keep the 15 m strip between the yellow stop pole and the glass
  // clear, and check the direct view from the court across to the shop.
  for (let k = 0; k <= 18; k++) {
    const d = 0.65 + k * 0.05;
    expect(clearPath(nav, at(-7.3, d), at(7.7, d))).toBe(true);
  }
  for (const d of [-5.98, door, -4.68, -3.43]) {
    expect(nav.positionOpen(at(-8.87, d))).toBe(true);
    expect(clearPath(nav, at(-8.87, d), at(-4.13, d))).toBe(true);
  }
  for (const [u, d] of [[0.862, -1.08], [-1.57, -0.13], [side, door], [-3.11, -2.709],
    [-10.87, -3.61], [-10.87, -6.68], [-8.61, -2.181], [-11.3, -1.437], [3.592, 1.957]]) {
    expect(nav.positionOpen(at(u, d))).toBe(false);
  }
});
