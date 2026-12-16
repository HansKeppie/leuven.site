import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, gloria, hermansLocal } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { x, z, yaw, file, left, right, door, column, inset, hall, rearLeft, rearRight } = gloria;
const at = (u: number, d: number) => frontPoint(gloria, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('locates both entrances within one address block and reserves the angled corner returns', async () => {
  const local = hermansLocal(gloria);
  const pin = local(toX(4.713799812662585), toZ(50.877563995938765));
  expect(pin.u).toBeCloseTo(-2.478, 2);
  expect(pin.v).toBeCloseTo(-8.096, 2);
  for (const [u, d, wx, wz] of [[left, -0.006, 940.75, 230.1875], [right, 0.024, 917.5625, 258.5],
    [rearLeft, -14.566, 952.8125, 238.4375], [rearRight, -16.296, 932.5625, 265.9375]]) {
    expect(Math.hypot(at(u, d).x - wx, at(u, d).z - wz)).toBeLessThan(0.005);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Arnould Nobelstraat')).toEqual([
      ['Gloria', 'Arnould Nobelstraat', 'restaurant', x, z, yaw, 10.823],
    ]);
    const reserved = (u: number, d: number) => hasDisplay(at(u, d).x, at(u, d).z);
    for (const [u, d] of [[left, 0], [right, 0], [0, -15.636], [door, 0], [hall, 0], [column, 0],
      [rearRight, -16.296], [rearLeft, -14.566], [15.094, -7.266], [-20.928, -12.79]])
      expect(reserved(u, d)).toBe(true);
    for (const [u, d] of [[pin.u, pin.v], [-27.808, 0.216], [24.62, 0.06], [door, 1.216]])
      expect(reserved(u, d)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('fits two recessed thresholds and the double-sided roundel under both zinc rails', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [50.974, 10.647, 19.462], tolerance: 0.02,
    parts: {
      Gloria_Panels: 1, Gloria_Slab: 1, Gloria_Door: 1, Gloria_Screen: 1, Gloria_Hall: 1, Gloria_Glass: 1,
      Gloria_Board: 1, Gloria_Plaque: 1, Gloria_Blade: 1, Gloria_Star: 1, Gloria_Frieze: 1, Gloria_Goblet: 1,
      Gloria_Metal: 1, Gloria_Cycle: 1, Gloria_Menu: 1, Gloria_Return: 1, Gloria_Footway: 1, Gloria_Tables: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  scene.updateMatrixWorld(true);
  const hit = (u: number, y: number, d = 3, du = 0, dy = 0, dd = -1) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(du, dy, dd)).intersectObject(scene)[0];
  expect(hit(door, 1.52).object.name).toBe('Gloria_Door');
  expect(hit(hall, 1.52).object.name).toBe('Gloria_Hall');
  for (const u of [door, hall]) {
    expect(hit(u, 1.52).point.z).toBeCloseTo(-inset, 1);
    expect(hit(u, 0.381).point.z).toBeLessThan(-1.789);
    for (const d of [-0.181, -0.831, -1.446])
      expect(hit(u + 0.124, 1.756, d, 0, -1, 0).point.y).toBeLessThan(0.31);
  }
  for (const [u, y, name] of [
    [-11.785, 1.4, 'Board'], [6.38, 1.903, 'Plaque'], [column, 1.762, 'Blade'], [2.393, 0.788, 'Menu'],
    [-7.718, 2.136, 'Star'], [-4.749, 1.07, 'Frieze'], [-5.149, 1.825, 'Screen'], [8.49, 1.81, 'Goblet'],
    [3.17, 6.829, 'Panels'], [-13.124, 7.526, 'Panels'],
  ] as const) expect(hit(u, y).object.name).toBe('Gloria_' + name);
  for (const s of [-1, 1]) expect(hit(column + s * 2, 2.824, 0.533, -s, 0, 0).object.name).toBe('Gloria_Blade');
  expect(hit(-0.807, 1.833, 1.846, 0, -1, 0).object.name).toBe('Gloria_Footway');
  expect(hit(17.893, 1.575, -2.671, -1, 0, 0).object.name).toBe('Gloria_Return');
  expect(hit(-21.511, 1.575, -2.671, 1, 0, 0).object.name).toBe('Gloria_Return');
});

it('cuts the old roof and front wall after loading, keeping the houses on both sides', async () => {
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
    visit.shop.position.y = 35.897;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    function hidden(u: number, d: number) {
      const p = at(u, d);
      for (let i = old; i < uRoomCount.value; i++) {
        const frame = uRooms.value[i], size = uRoomSize.value[i];
        const a = p.x - frame.x, b = p.z - frame.y, depth = a * frame.z + b * frame.w;
        if (depth < 0.44 && depth > -size.w && Math.abs(a * frame.w - b * frame.z) < size.x) return true;
      }
      return false;
    }
    for (const [u, d] of [[left, -0.006], [right, 0.024], [rearLeft, -14.566], [rearRight, -16.296],
      [door, 0], [hall, 0]]) expect(hidden(u, d)).toBe(true);
    expect(hidden(-27.808, 0.216)).toBe(false);
    expect(hidden(24.62, 0.06)).toBe(false);
    expect(uRoomSize.value[old].z).toBeGreaterThan(45.063);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('keeps the entire pavement, both doorways and the two side paths clear of solid fixtures', () => {
  const nav = playableGrid();
  const route = [
    at(-24.608, 5.436), at(-17.011, 5.589), at(-12.28, 5.403), at(-9.42, 5.382),
    at(-6.471, 5.532), at(-3.917, 5.61), at(0.445, 5.497), at(5.203, 5.516),
    at(9.699, 5.567), at(14.368, 5.477), at(18.95, 5.458), at(20.275, 2.025),
    at(16.071, 1.971), at(11.004, 1.994), at(6.36, 1.924), at(3.58, 1.955),
    at(3.509, -1.127), at(3.58, 1.955), at(1.227, 1.915), at(-1.126, 1.977),
    at(-3.537, 1.985), at(-6.536, 2.046), at(-9.738, 2.001), at(-12.117, 2.005),
    at(-16.744, 1.923), at(-20.791, 1.958), at(-22.417, 1.87), at(-19.198, 1.929),
    at(-14.024, 2.134), at(-11.771, 2.21), at(-9.781, 2.087), at(-9.795, 0.845),
    at(-9.795, -1.163),
  ];
  for (const [i, p] of route.entries()) {
    expect(nav.positionOpen(p)).toBe(true);
    if (i) expect(clearPath(nav, route[i - 1], p, 0.05)).toBe(true);
  }
  for (let k = 0; k <= 24; k++) {
    const d = 1.214 + k * 0.044;
    expect(clearPath(nav, at(-22.417, d), at(20.275, d), 0.05)).toBe(true);
    for (const entry of [door, hall]) {
      const u = entry - 0.227 + k * 0.019;
      expect(clearPath(nav, at(u, -1.288), at(u, 2.038), 0.05)).toBe(true);
    }
  }
  for (const u of [-21.832, -22.562, 17.966])
    expect(clearPath(nav, at(u, -9.668), at(u, -2.671), 0.05)).toBe(true);
  for (const [u, d] of [[door, -inset], [hall, -inset], [door - 0.703, -1.091], [hall + 0.702, -0.814],
    [-11.841, 0], [-4.061, 0.211], [column, 0], [2.393, 0.365], [-10.979, 0.85], [-19.664, 0.882],
    [16.368, 0.882], [18.219, -0.72], [-21.225, -0.72], [-25.438, -8.294], [21.738, -8.294]])
    expect(nav.positionOpen(at(u, d))).toBe(false);
});
