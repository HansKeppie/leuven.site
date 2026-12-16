import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, hermansLocal, deBlick, deBlickSide, postKruidvat, postSide } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender, type BlenderSpec } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const front = (u: number, d: number) => frontPoint(deBlick, u, d);
const tower = (u: number, d: number) => frontPoint(postKruidvat, u, d);
const model = (file: string) => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('registers the two address points and all four surveyed edges without moving the original keys', async () => {
  for (const [lat, lon, u, d] of [
    [50.88043138728187, 4.700735223928952, -3.384, -11.566],
    [50.88042233179512, 4.701043793844824, 14.847, -23.41],
  ]) {
    const pin = hermansLocal(deBlick)(toX(lon), toZ(lat));
    expect(pin.u).toBeCloseTo(u, 3);
    expect(pin.v).toBeCloseTo(d, 3);
  }
  for (const [p, x, z] of [
    [frontPoint(deBlickSide, -8.529, 0), 10.4375, -70.8125],
    [front(deBlick.left, 0), 4.625, -64.5625], [front(deBlick.join, 0), 11.25, -59.8125],
    [front(deBlick.right, -0.01), 13.875, -57.9375], [tower(postKruidvat.left, -0.01), 13.875, -57.9375],
    [tower(postKruidvat.right, -0.02), 33.25, -44.3125], [frontPoint(postSide, 38.699, 0), 58.375, -73.75],
  ] as const) {
    expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(0.032);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    const records = shops.filter(([, street]) => street === 'Jodenstraat');
    expect(records).toHaveLength(2);
    expect(records).toContainEqual(['De Blick', 'Jodenstraat', expect.any(String),
      12.56, -58.87, -0.6225, expect.closeTo(11.38, 3)]);
    expect(records).toContainEqual(['Kruidvat', 'Jodenstraat', 'chemist',
      29.6, -46.86, -0.6131, expect.closeTo(4.659, 3)]);
    for (const p of [front(deBlick.door, 0), front(deBlick.left, 0), front(deBlick.join, 0),
      frontPoint(deBlickSide, -8.523, 0), frontPoint(deBlickSide, -2.054, 0), tower(postKruidvat.steps, 0.076),
      tower(postKruidvat.door, 0.148), tower(-7.829, 0), frontPoint(postSide, postKruidvat.side, 0),
      frontPoint(postSide, postKruidvat.end, 0)]) expect(hasDisplay(p.x, p.z)).toBe(true);
    for (const p of [frontPoint(deBlickSide, -10.21, 0), frontPoint(postSide, 17.174, 0)])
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

it('turns the clothing display around the corner but retains the entrance at the far end of the shorter awning', async () => {
  const hit = await inspect(deBlick.file, {
    metres: [11.632, 15.287, 10.121], tolerance: 0.02,
    parts: {
      DeBlick_Door: 1, DeBlick_Awning: 1, DeBlick_Trim: 1, DeBlick_Eaves: 1, DeBlick_Screen: 1,
      DeBlick_Glass: 1, DeBlick_Return: 1, DeBlick_Diagonal: 1, DeBlick_Brick: 1,
    },
  });
  expect(hit(deBlick.door, 1.34).object.name).toBe('DeBlick_Screen');
  expect(hit(0.263, 1.48).object.name).toBe('DeBlick_Door');
  expect(hit(0.02, 3.33).distance).toBeCloseTo(1.615, 2);
  expect(hit(-5.641, 3.162).distance).toBeCloseTo(1.357, 2);
  for (const u of [-8.724, -6.314, -4.436, -2.726, -0.503])
    expect(hit(u, 1.332).object.name).toBe('DeBlick_Screen');
  expect(hit(-11, 1.242, -1.021, 1, 0, 0).object.name).toBe('DeBlick_Screen');
  expect(hit(-11, -0.112, -1.021, 1, 0, 0).object.name).toBe('DeBlick_Return');
  expect(hit(-4.321, 5.19).object.name).toBe('DeBlick_Glass');
  expect(hit(-5.51, 9.34).object.name).toBe('DeBlick_Brick');
});

it('keeps both Kruidvat signs and arches clear, with the raised door at number 2 to the west', async () => {
  const hit = await inspect(postKruidvat.file, {
    metres: [25.65, 27.038, 16.978], tolerance: 0.02,
    parts: {
      PostKruidvat_Door: 1, PostKruidvat_Portals: 1, PostKruidvat_Screen: 1, PostKruidvat_Masonry: 1,
      PostKruidvat_Steps: 1, PostKruidvat_Glass: 1, PostKruidvat_Tower: 1, PostKruidvat_Roof: 1,
      PostKruidvat_Bikes: 1, PostKruidvat_Displays: 1, PostKruidvat_Drum_Brick: 1,
    },
  });
  const side = (y: number) => hit(7, y, -2.561, -1, 0, 0);
  expect(hit(2.31, 3.173).object.name).toBe('PostKruidvat_Portals');
  expect(side(3.137).object.name).toBe('PostKruidvat_Portals');
  expect(hit(postKruidvat.door, 13.599).object.name).toBe('PostKruidvat_Tower');
  expect(side(13.599).object.name).toBe('PostKruidvat_Tower');
  expect(hit(postKruidvat.door, 1.334).distance).toBeCloseTo(6.658, 2);
  expect(side(1.487).object.name).toBe('PostKruidvat_Screen');
  expect(side(1.487).distance).toBeCloseTo(6.029, 2);
  expect(hit(7, 1.487, -2.511, -1, 0, 0).object.name).toBe('PostKruidvat_Door');
  expect(hit(2.291, 1.61, -2.16, 0, -1, 0).distance).toBeCloseTo(1.487, 2);
  expect(hit(postKruidvat.steps, 1.729).object.name).toBe('PostKruidvat_Steps');
  expect(hit(-8.574, 2.911).object.name).toBe('PostKruidvat_Glass');
  for (const u of [0.405, 3.951]) expect(hit(u, 0.893).object.name).toBe('PostKruidvat_Displays');
});

it('replaces only the loaded parts of each old wall behind the two shops and their returns', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValueOnce(await model(deBlick.file))
    .mockResolvedValueOnce(await model(postKruidvat.file));
  const blick = fittedDisplay(deBlick.file, openings);
  const post = fittedDisplay(postKruidvat.file, openings);
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    blick.shop.position.y = 22.146;
    post.shop.position.y = 22.611;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 4);
    function hidden(p: ReturnType<typeof front>) {
      for (let i = old; i < uRoomCount.value; i++) {
        const frame = uRooms.value[i], size = uRoomSize.value[i];
        const a = p.x - frame.x, b = p.z - frame.y, depth = a * frame.z + b * frame.w;
        if (depth < 0.44 && depth > -size.w && Math.abs(a * frame.w - b * frame.z) < size.x) return true;
      }
      return false;
    }
    for (const p of [front(-6.737, -1.241), front(-2.78, 0), frontPoint(deBlickSide, -8.455, 0),
      tower(postKruidvat.left, -0.01), tower(2.115, -3.817), frontPoint(postSide, postKruidvat.end, 0)])
      expect(hidden(p)).toBe(true);
    for (const p of [frontPoint(deBlickSide, -9.321, 0), front(0, -3.091), tower(-9.012, -5.638),
      frontPoint(postSide, postKruidvat.end + 0.5, 0)]) expect(hidden(p)).toBe(false);
  } finally {
    blick.dispose();
    post.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('walks both pavements through the lane and steps into both arches around the corner pier', () => {
  const nav = playableGrid();
  function walk(route: ReturnType<typeof front>[]) {
    for (const [i, p] of route.entries()) {
      expect(nav.positionOpen(p)).toBe(true);
      if (i) expect(clearPath(nav, route[i - 1], p, 0.05)).toBe(true);
    }
  }
  walk([
    front(-13.29, -7.219), front(-13.453, -3.499), front(-13.272, 1.596), front(-12.914, 4.914),
    front(-10.149, 5.668), front(-7.647, 5.536), front(-5.26, 5.615), front(-2.439, 5.729),
    front(0.027, 3.719), front(-0.023, 1.692), front(-4.39, 1.736), front(-8.132, 1.75),
    front(-4.702, 4.84), front(1.928, 4.906), front(4.787, 4.625), front(6.224, 4.981),
    front(8.227, 5.213), front(11.876, 5.021), front(14.229, 2.138), tower(-4.897, 4.949),
    tower(-0.734, 5.07), tower(1.682, 4.768), tower(2.151, 2.329), tower(4.919, 2.287),
    tower(7.784, 3.387), tower(8.669, -2.478), tower(9.414, -6.638), tower(11.735, -8.288),
    tower(12.225, -2.728), tower(12.296, 4.225), tower(11.31, 9.24), tower(11.695, 13.328),
    tower(9.212, 9.732), tower(8.34, 6.569), tower(5.51, 3.815), tower(1.28, 1.804),
    tower(-4.063, 1.824), tower(-9.218, 1.837), tower(-14.769, 1.716), front(1.817, 1.711),
    front(0.674, 1.661), front(deBlick.door, 0.78),
  ]);
  walk([tower(postKruidvat.door, 2.329), tower(postKruidvat.door, -2.985),
    frontPoint(postSide, postKruidvat.side, -3.093), frontPoint(postSide, postKruidvat.side, 1.34)]);
  for (let k = 0; k <= 22; k++) {
    const d = 1.24 + k * 0.025;
    walk([frontPoint(deBlickSide, -8.51, d), frontPoint(deBlickSide, 0, d),
      front(deBlick.left, d), front(deBlick.right, d), tower(postKruidvat.left, d), tower(postKruidvat.right, d),
      frontPoint(postSide, 0, d), frontPoint(postSide, postKruidvat.end, d)]);
  }
  for (const p of [front(deBlick.door, 0), front(-2.611, 0.387),
    frontPoint(deBlickSide, -1.681, 0), tower(postKruidvat.steps, 0.403), tower(-3.728, 0.614),
    tower(3.911, 0.502), tower(3.443, -1.201), tower(postKruidvat.door, -3.84),
    frontPoint(postSide, 0.612, 0.514), frontPoint(postSide, 4.128, 0.446)])
    expect(nav.positionOpen(p)).toBe(false);
});
