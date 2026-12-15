import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, pharmacare, pharmacareLocal } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { left, right, doorU, doorD, rack, pole, depth, x, z, yaw, file } = pharmacare;
const at = (u: number, d: number) => frontPoint(pharmacare, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('matches number 2D and reserves the full width and both returns of the sloping site', async () => {
  const centre = pharmacareLocal(toX(4.63966845959725), toZ(50.893686785385313));
  expect(centre.u).toBeCloseTo(2.552, 2);
  expect(centre.v).toBeCloseTo(-7.904, 2);
  for (const [u, d, wx, wz] of [[left, 0, -4285.75, -1554.25], [right, 0, -4291.1875, -1541.875],
    [right, -depth, -4278.1875, -1536.125], [left, -depth, -4272.6875, -1548.5625]]) {
    expect(Math.hypot(at(u, d).x - wx, at(u, d).z - wz)).toBeLessThan(0.062);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Termerestraat')).toEqual([
      ['Pharmacare', 'Termerestraat', 'pharmacy', x, z, yaw, 8.41],
    ]);
    const reserved = (u: number, d: number) => hasDisplay(at(u, d).x, at(u, d).z);
    for (const [u, d] of [[left, -3.1], [left, -10.85], [left, 0], [1.08, 0], [8.14, 0], [right, doorD],
      [right, -6.5], [right, -12.64], [3.974, -depth]]) expect(reserved(u, d)).toBe(true);
    expect(reserved(14.7, 1.21)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('fits the lettering, glass and solid panels, high cross, stepped roof and two separate entrances', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [20.345, 9.842, 22.924], tolerance: 0.02,
    parts: {
      Pharmacare_Brick: 1, Pharmacare_Roof: 1, Pharmacare_Glass: 1, Pharmacare_House: 1,
      Pharmacare_Frames: 1, Pharmacare_Stock: 1, Pharmacare_Screen: 1, Pharmacare_Sign: 1,
      Pharmacare_Cross: 1, Pharmacare_Led: 1, Pharmacare_Door: 1,
      Pharmacare_Forecourt: 1, Pharmacare_Racks: 1, Pharmacare_Posts: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  scene.updateMatrixWorld(true);
  const hits = (u: number, y: number, d = 3, du = 0, dy = 0, dd = -1) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(du, dy, dd)).intersectObject(scene);
  for (let i = 0; i < 10; i++) {
    const panel = hits(pharmacare.window + (i + 0.5) * 0.8012, 1.83);
    const solid = [2, 3, 4, 6].includes(i);
    expect(panel[0].object.name).toBe(solid ? 'Pharmacare_Frames' : 'Pharmacare_Screen');
    if (!solid) expect(panel[2].object.name).toBe('Pharmacare_Stock');
  }
  expect(hits(4.158, 3.98)[0].object.name).toBe('Pharmacare_Sign');
  expect(hits(-4.097, 6.359)[0].object.name).toBe('Pharmacare_Cross');
  for (const side of [-1, 1])
    expect(hits(-4.097 - side, 6.359, 0.881, side, 0, 0)[0].object.name).toBe('Pharmacare_Led');
  const door = hits(11.3, 1.853, doorD - 0.162, -1, 0, 0)[0];
  expect(door.object.name).toBe('Pharmacare_Door');
  expect(door.point.x).toBeCloseTo(doorU + 0.035, 2);
  expect(hits(-5.66, 1.341, -5.569, 1, 0, 0)[0].object.name).toBe('Pharmacare_House');
  expect(hits(-5.66, 5.384, -1.42, 1, 0, 0)[0].object.name).toBe('Pharmacare_Glass');
  for (const [u, d, roof] of [[-3.038, -1, 7.05], [5.214, -1, 4.524], [5.214, -5, 6.85], [5.214, -13, 4.524]]) {
    const top = hits(u, 10, d, 0, -1, 0)[0];
    expect(top.object.name).toBe('Pharmacare_Roof');
    expect(top.point.y).toBeCloseTo(roof, 2);
  }
  for (const u of rack) expect(hits(u, 0.23, 6)[0].object.name).toBe('Pharmacare_Racks');
  expect(hits(pole, 1.733, 8.808)[0].object.name).toBe('Pharmacare_Posts');
  for (const [u, d, level] of [[2.227, 4.836, 0.138], [9.912, -1.763, 0.875], [8.627, -1.763, 0.772]]) {
    const surface = hits(u, 1.674, d, 0, -1, 0)[0];
    expect(surface.object.name).toBe('Pharmacare_Forecourt');
    expect(surface.point.y).toBeCloseTo(level, 2);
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
    visit.shop.position.y = 45.302;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const frame = uRooms.value[old], size = uRoomSize.value[old];
    const centre = pharmacareLocal(frame.x, frame.y);
    expect(centre.v).toBeCloseTo(0, 3);
    expect(frame.w).toBeCloseTo(Math.cos(yaw), 4);
    expect(centre.u - size.x).toBeLessThan(-4.3);
    expect(centre.u + size.x).toBeGreaterThan(9.3);
    expect(centre.u + size.x).toBeLessThan(9.42);
    expect(size.z).toBeGreaterThan(49.69);
    expect(size.w).toBeGreaterThan(14.26);
    expect(size.w).toBeLessThan(14.4);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('walks both approaches and enters the porch, keeping the five cycle racks and retaining walls solid', () => {
  const nav = playableGrid();
  const route = [at(-17.46, 10.06), at(-11.26, 9.78), at(-5.735, 8.205), at(-1.533, 8.449),
    at(2.25, 9.773), at(5.512, 4.14), at(8.014, 2.382), at(11.723, 2.173), at(12.046, -1.873),
    at(8.421, doorD), at(11.88, doorD), at(12.121, -5.063), at(11.813, -2.36), at(10.49, 3.54),
    at(10.398, 8.814), at(18.54, 10.148), at(9.391, 10.426), at(5.662, 7.072), at(1.417, 2.983),
    at(-3.283, 2.183), at(-7.779, 2.462), at(-10.017, -2.421), at(-14.45, 7.14)];
  for (const [i, p] of route.entries()) {
    expect(nav.positionOpen(p)).toBe(true);
    if (i) expect(clearPath(nav, route[i - 1], p)).toBe(true);
  }
  for (let k = 0; k <= 24; k++) {
    const d = 0.875 + k * 0.05;
    expect(clearPath(nav, at(-7.71, d), at(10.47, d))).toBe(true);
    expect(clearPath(nav, at(right + d, -6.41), at(right + d, 6.41))).toBe(true);
    expect(clearPath(nav, at(8.26, -0.995 - k * 0.05), at(11.37, -0.995 - k * 0.05))).toBe(true);
  }
  expect(clearPath(nav, at(-7.8, -3.117), at(-2.1, -3.117))).toBe(true);
  for (const u of rack) expect(nav.positionOpen(at(u, 3.439))).toBe(false);
  for (const [u, d] of [[pole, 7.082], [-5.463, 6.307], [-6.85, -0.03], [-7.62, -6.86],
    [0, 0], [right, -0.14], [doorU, doorD], [8.12, -4]]) expect(nav.positionOpen(at(u, d))).toBe(false);
});
