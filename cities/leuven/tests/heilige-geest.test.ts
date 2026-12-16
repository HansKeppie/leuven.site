import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, hermansLocal, dewit, dewitSide, dewitChamfer, grotteke } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender, type BlenderSpec } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const salon = (u: number, d: number) => frontPoint(dewit, u, d);
const shop = (u: number, d: number) => frontPoint(grotteke, u, d);
const model = (file: string) => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('registers opposite houses 41 and 102 and reserves all three Dewit walls without moving either marker', async () => {
  for (const [site, lat, lon, u, d] of [
    [dewit, 50.87591573302744, 4.6889323785507315, -0.412, -6.004],
    [grotteke, 50.87589692940698, 4.688576190328947, 0.191, -7.226],
  ] as const) {
    const pin = hermansLocal(site)(toX(lon), toZ(lat));
    expect(pin.u).toBeCloseTo(u, 3);
    expect(pin.v).toBeCloseTo(d, 3);
  }
  for (const [p, x, z] of [
    [salon(dewit.left, 0.02), -819.9375, 429.9375], [salon(dewit.right, -0.03), -820.3125, 433.8125],
    [frontPoint(dewitSide, -9.923, 0), -808.1875, 430.375], [frontPoint(dewitChamfer, -2.472, 0), -817.9375, 428.5],
    [shop(grotteke.left, -0.02), -832.3125, 437.6875], [shop(grotteke.right, 0.19), -831.5625, 432.6875],
    [shop(grotteke.start, 0.08), -832.75, 442.6875], [shop(grotteke.end, 0.33), -830.6875, 425.8125],
  ] as const) {
    expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(0.032);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    const records = shops.filter(([, street]) => street === 'Heilige-Geeststraat');
    expect(records).toHaveLength(2);
    expect(records).toContainEqual(['Coiffeur Dewit', 'Heilige-Geeststraat', 'hairdresser',
      -820.13, 431.87, -1.6791, expect.closeTo(3.89, 3)]);
    expect(records).toContainEqual(['Frituur Het Grotteke', 'Heilige-Geeststraat', 'fast_food',
      -832.02, 435.16, 1.4641, expect.closeTo(5.05, 3)]);
    for (const p of [salon(dewit.door, 0), salon(dewit.end, 0.09), frontPoint(dewitChamfer, -1.236, 0.027),
      frontPoint(dewitSide, -9.922, 0), frontPoint(dewitSide, -2.054, 0), shop(grotteke.start, 0.076),
      shop(grotteke.door, 0.148), shop(grotteke.flat, 0.145), shop(grotteke.end, 0.334)])
      expect(hasDisplay(p.x, p.z)).toBe(true);
    for (const p of [salon(7.624, 0), frontPoint(dewitSide, -11.42, 0), shop(-8.774, 0), shop(10.73, 0.38)])
      expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

async function inspect(file: string, spec: BlenderSpec) {
  const { scene } = await model(file);
  checkBlender(scene, spec);
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  scene.updateMatrixWorld(true);
  return (u: number, y: number, d = 3, du = 0, dy = 0, dd = -1) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(du, dy, dd)).intersectObject(scene)[0];
}

it('wraps the frosted band around the corner but keeps the hairdresser’s door on Heilige-Geeststraat', async () => {
  const hit = await inspect(dewit.file, {
    metres: [11.84, 9.655, 14.178], tolerance: 0.02,
    parts: {
      Dewit_Door: 1, Dewit_Name: 1, Dewit_Lettering: 1, Dewit_Entry: 1, Dewit_Screen: 1,
      Dewit_Plates: 1, Dewit_Diagonal: 1, Dewit_BrickSide: 1, Dewit_Brick: 1, Dewit_Footway: 1,
    },
  });
  expect(hit(dewit.door, 1.132).object.name).toBe('Dewit_Door');
  expect(hit(dewit.door, 1.63).object.name).toBe('Dewit_Screen');
  expect(hit(-2.94, 1.72).object.name).toBe('Dewit_Screen');
  expect(hit(-6.11, 1.542, -3.497, 1, 0, 0).object.name).toBe('Dewit_Screen');
  const sideDoor = hit(-6.11, 1.552, -6.111, 1, 0, 0);
  expect(sideDoor.object.name).toBe('Dewit_Entry');
  expect(sideDoor.distance).toBeCloseTo(3.434, 2);
  expect(hit(dewit.cabinet, 0.711).distance).toBeCloseTo(2.45, 2);
  // From Bankstraat the arrow must be in front of its bracket.
  expect(hit(0.908, 3.443, 0.448, 1, 0, 0).distance).toBeCloseTo(0.961, 3);
  expect(hit(-0.432, 7.683).object.name).toBe('Dewit_Glass');
  expect(hit(-1.475, 1.921, 1.179, 0, -1, 0).object.name).toBe('Dewit_Footway');
});

it('keeps the cone on both sides of the blade and the lettering left of both doors', async () => {
  const hit = await inspect(grotteke.file, {
    metres: [17.336, 9.786, 5.269], tolerance: 0.02,
    parts: {
      Grotteke_Blade: 1, Grotteke_Door: 1, Grotteke_Logo: 1, Grotteke_Shutter: 1,
      Grotteke_Corner: 1, Grotteke_Neighbour: 1, Grotteke_Screen: 1, Grotteke_Footway: 1,
    },
  });
  for (const s of [-1, 1]) {
    const blade = hit(2.012 + s, 5.176, 0.879, -s, 0, 0);
    expect(blade.object.name).toBe('Grotteke_Blade');
    expect(blade.distance).toBeCloseTo(0.829, 2);
  }
  for (const x of [grotteke.door, grotteke.flat]) {
    expect(hit(x, 1.53).object.name).toBe('Grotteke_Screen');
    expect(hit(x - 0.338, 1.53).object.name).toBe('Grotteke_Door');
  }
  for (const y of [2.351, 1.812]) expect(hit(-0.61, y).object.name).toBe('Grotteke_Logo');
  expect(hit(-2.638, 0.713).object.name).toBe('Grotteke_Trim');
  expect(hit(3.615, 2.909, 0.599, -1, 0, 0).distance).toBeCloseTo(0.961, 3);
  expect(hit(-4.917, 5.235).object.name).toBe('Grotteke_Glass');
  expect(hit(8.35, 6.115).object.name).toBe('Grotteke_Bay_Brick');
  expect(hit(0.453, 1.624, 1.249, 0, -1, 0).object.name).toBe('Grotteke_Footway');
});

it('replaces only the loaded parts of each old wall at the Bankstraat corner', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValueOnce(await model(dewit.file))
    .mockResolvedValueOnce(await model(grotteke.file));
  const hair = fittedDisplay(dewit.file, openings);
  const chips = fittedDisplay(grotteke.file, openings);
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    hair.shop.position.y = 27.527;
    chips.shop.position.y = 27.896;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 2);
    function hidden(p: ReturnType<typeof salon>) {
      for (let i = old; i < uRoomCount.value; i++) {
        const frame = uRooms.value[i], size = uRoomSize.value[i];
        const a = p.x - frame.x, b = p.z - frame.y, depth = a * frame.z + b * frame.w;
        if (depth < 0.44 && depth > -size.w && Math.abs(a * frame.w - b * frame.z) < size.x) return true;
      }
      return false;
    }
    for (const p of [salon(-3.59, -1.82), salon(-2.78, -11.71), salon(1.95, 0), salon(6.323, 0.084),
      shop(grotteke.start, 0.08), shop(-2.52, 0.23), shop(2.215, -0.022), shop(grotteke.end, 0.33)])
      expect(hidden(p)).toBe(true);
    for (const p of [salon(-3.77, -1.831), salon(6.63, 0.1), salon(0, -12.06), shop(-7.71, 0.115),
      shop(0.615, -3.091), shop(9.522, -3.19)]) expect(hidden(p)).toBe(false);
  } finally {
    hair.dispose();
    chips.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('walks both pavements, turns the corner and reaches the thresholds without passing through the cabinets', () => {
  const nav = playableGrid();
  function walk(route: ReturnType<typeof salon>[]) {
    for (const [i, p] of route.entries()) {
      expect(nav.positionOpen(p)).toBe(true);
      if (i) expect(clearPath(nav, route[i - 1], p, 0.05)).toBe(true);
    }
  }
  walk([
    salon(-7.6, -10.51), salon(-7.77, -4.894), salon(-6.089, -2.548), salon(-6.164, 0.764),
    salon(-9.4, 5.265), salon(-5.01, 4.78), salon(-2.65, 4.97), salon(-0.103, 4.324),
    salon(4.72, 3.994), salon(9.263, 4.014), salon(6.25, 1.699), salon(3.41, 1.628),
    salon(-0.125, 1.579), salon(dewit.door, 0.83), salon(dewit.door, 1.579), salon(-2.435, 1.675),
    salon(0.941, 1.762), salon(5.876, 1.736), salon(9.714, 2.573), shop(-9.742, 7.556),
    shop(-6.31, 7.12), shop(-3.289, 6.148), shop(-0.361, 7.401), shop(2.52, 6.925),
    shop(6.834, 6.211), shop(9.632, 6.685), shop(8.812, 1.741), shop(4.811, 1.429),
    shop(1.935, 1.486), shop(0.651, 1.565), shop(-0.583, 1.717), shop(-2.441, 1.782),
    shop(-6.694, 1.662), shop(-0.886, 2.1), shop(0.766, 1.659), shop(grotteke.door, 0.828),
  ]);
  for (let k = 0; k <= 25; k++) {
    const d = 1.05 + k * 0.03;
    walk([frontPoint(dewitSide, -9.84, d), frontPoint(dewitSide, 0, d),
      frontPoint(dewitChamfer, -2.472, d), frontPoint(dewitChamfer, 0, d),
      salon(dewit.left, d), salon(dewit.end, d)]);
    walk([shop(grotteke.start, d), shop(grotteke.end, d)]);
  }
  for (const p of [salon(dewit.door, 0), salon(dewit.cabinet, 0.487),
    frontPoint(dewitChamfer, -1.236, 0), frontPoint(dewitSide, -1.681, 0), frontPoint(dewitSide, -4.189, 0.264),
    shop(grotteke.door, 0.106), shop(grotteke.flat, 0.158), shop(-2.635, 0.426), shop(4.99, 0.157)])
    expect(nav.positionOpen(p)).toBe(false);
});
