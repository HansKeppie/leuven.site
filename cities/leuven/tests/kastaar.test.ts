import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, kastaar, kastaarLocal } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { left, right, door, turn, x, z, yaw, file } = kastaar;
const at = (u: number, d: number) => frontPoint(kastaar, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('reserves one café spanning the road wall, chamfer, three terrace windows and garage join', async () => {
  const pin = kastaarLocal(toX(4.7488409190914611), toZ(50.894461298998955));
  expect(pin.u).toBeCloseTo(-1.485, 2);
  expect(pin.v).toBeCloseTo(-6.787, 2);
  for (const [u, d, wx, wz] of [[left, 0, 3406.125, -1636.9375], [right, 0, 3399.25, -1638.9375],
    [-5.633, -2.051, 3407.5, -1634.375], [-6.021, -13.278, 3404.6875, -1623.5],
    [6.87, 0.116, 3396.125, -1640]]) {
    expect(Math.hypot(at(u, d).x - wx, at(u, d).z - wz)).toBeLessThan(0.025);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Schoolbergenstraat')).toEqual([
      ['De Kastaar', 'Schoolbergenstraat', 'pub', x, z, yaw, right - left],
    ]);
    const reserved = (u: number, d: number) => hasDisplay(at(u, d).x, at(u, d).z);
    for (const [u, d] of [[left, 0], [right, 0], [door.u, door.d], [-5.633, -2.051], [-5.827, -7.665],
      [-6.021, -13.278], [-2.731, -14.41], [5.232, 0], [6.87, 0.116]]) expect(reserved(u, d)).toBe(true);
    expect(reserved(8.071, 0)).toBe(false);
    expect(reserved(pin.u, pin.v)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('faces both signs outwards and exposes the diagonal door and each frosted bay past the brickwork', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [24.1, 8.739, 17.662], tolerance: 0.02,
    parts: {
      Kastaar_Brick: 1, Kastaar_Roof: 1, Kastaar_Glass: 1, Kastaar_Frames: 1, Kastaar_Screen: 1,
      Kastaar_Door: 1, Kastaar_Led: 1, Kastaar_Brewery: 1, Kastaar_Details: 1, Kastaar_Footway: 1,
      Kastaar_Forecourt: 1, Kastaar_Terrace: 1, Kastaar_Cabinet: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  scene.updateMatrixWorld(true);
  const hit = (u: number, y: number, d = 3, du = 0, dy = 0, dd = -1) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(du, dy, dd)).intersectObject(scene)[0];
  const c = Math.cos(turn), s = Math.sin(turn);
  const entry = (u: number, y: number) => hit(door.u + c * u + 2 * s, y, door.d - s * u + 2 * c, -s, 0, -c);
  for (const t of [-1, 1]) {
    const leaf = entry(0.369 * t, 1.431);
    expect(leaf.object.name).toBe('Kastaar_Door');
    expect(leaf.distance).toBeCloseTo(2.292, 2);
    expect(entry(1.013 * t, 1.491).distance).toBeCloseTo(1.701, 2);
    expect(hit(0.174 + t, 3.728, 0.458, -t, 0, 0).object.name).toBe('Kastaar_Brewery');
  }
  expect(entry(0, 0.145).distance).toBeCloseTo(1.786, 2);
  expect(entry(0, 2.934).object.name).toBe('Kastaar_Led');
  expect(entry(0, 4.729).object.name).toBe('Kastaar_Glass');
  expect(hit(-1.727, 1.596).object.name).toBe('Kastaar_Screen');
  expect(hit(-1.733, 4.775).object.name).toBe('Kastaar_Glass');
  expect(hit(1.221, 1.481).object.name).toBe('Kastaar_Brick');
  expect(hit(5.3, 1.098).object.name).toBe('Kastaar_Details');
  expect(hit(-1, 8, -3.113, 0, -1, 0).object.name).toBe('Kastaar_Roof');
  for (const d of [-3.942, -7.664, -11.381]) {
    const pane = hit(-8.094, 1.463, d, 1, 0, 0);
    expect(pane.object.name).toBe('Kastaar_Screen');
    expect(pane.point.x).toBeCloseTo(-5.962 + (d + 7.664) * 0.03455, 2);
    expect(hit(-8.094, 4.775, d, 1, 0, 0).object.name).toBe('Kastaar_Glass');
  }
  expect(hit(-8.094, 3.519, -7.664, 1, 0, 0).object.name).toBe('Kastaar_Brewery');
  expect(hit(-7.05, 0.81, -12.912).object.name).toBe('Kastaar_Cabinet');
  for (const d of kastaar.picnics) expect(hit(-10.883, 3, d, 0, -1, 0).object.name).toBe('Kastaar_Terrace');
  expect(hit(-9.013, 3, -4.65, 0, -1, 0).object.name).toBe('Kastaar_Footway');
  expect(hit(-13.977, 3, -5.066, 0, -1, 0).object.name).toBe('Kastaar_Forecourt');
});

it('clears only the café ridge once loaded and restores it on eviction', async () => {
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
    visit.shop.position.y = 32.059;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const frame = uRooms.value[old], size = uRoomSize.value[old];
    const centre = kastaarLocal(frame.x, frame.y);
    expect(centre.v).toBeCloseTo(0, 3);
    expect(frame.w).toBeCloseTo(Math.cos(yaw), 4);
    expect(centre.u - size.x).toBeLessThan(-6.021);
    expect(centre.u + size.x).toBeGreaterThan(right);
    expect(centre.u + size.x).toBeLessThan(right + 0.16);
    expect(size.z).toBeGreaterThan(38.5);
    expect(size.w).toBeGreaterThan(15.545);
    expect(size.w).toBeLessThan(15.915);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('walks both approaches and the narrow path between seating areas, stopping at the steps', () => {
  const nav = playableGrid();
  const route = [at(-12.983, 4.236), at(-8.248, 4.765), at(-5.137, 5.471), at(-2.264, 5.242),
    at(1.562, 5.721), at(4.326, 5.817), at(7.568, 6.016), at(12.551, 6.196), at(9.006, 2.067),
    at(5.415, 1.951), at(2.607, 1.984), at(-1.331, 2.044), at(-4.885, 2.069), at(-7.291, 1.566),
    at(-8.102, -2.588), at(-8.711, -6.84), at(-8.451, -11.785), at(-8.668, -14.658), at(-11.514, -15.771),
    at(-15.225, -13.492), at(-18.611, -10.193), at(-17.77, -4.305), at(-15.123, 1.735), at(-11.187, 2.158),
    at(-8.171, 2.111), at(-6.301, 0.658), at(-5.156, -0.47)];
  for (const [i, p] of route.entries()) {
    expect(nav.positionOpen(p)).toBe(true);
    if (i) expect(clearPath(nav, route[i - 1], p)).toBe(true);
  }
  for (let k = 0; k <= 24; k++) {
    const u = -9.53 + 0.05 * k, d = 0.751 + 0.05 * k;
    expect(clearPath(nav, at(u, -13.775), at(u, 0.038))).toBe(true);
    expect(clearPath(nav, at(-12.191, d), at(6.361, d))).toBe(true);
  }
  for (const [u, d] of [[left, 0], [right, 0], [door.u, door.d], [-5.633, -2.051], [-6.021, -13.278],
    [-7.05, -14.684], [5.3, 0.018], ...kastaar.posts, ...kastaar.picnics.map(d => [-10.883, d]),
    ...kastaar.tables.map(d => [-6.942, d])]) expect(nav.positionOpen(at(u, d))).toBe(false);
});
