import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, hermansLocal, ecoWash, excelsior } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender, type BlenderSpec } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const press = (u: number, d: number) => frontPoint(excelsior, u, d);
const laundry = (u: number, d: number) => frontPoint(ecoWash, u, d);
const model = (file: string) => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('matches the two registered buildings to their separate display spans, including the recessed doors', async () => {
  for (const [site, lat, lon, u, d] of [
    [excelsior, 50.862069495754895, 4.69717863262474, -1.944, -6.024],
    [ecoWash, 50.86119943009679, 4.697454769744276, 0.861, -21.475],
  ] as const) {
    const pin = hermansLocal(site)(toX(lon), toZ(lat));
    expect(pin.u).toBeCloseTo(u, 3);
    expect(pin.v).toBeCloseTo(d, 3);
  }
  for (const [p, wx, wz] of [
    [press(excelsior.left, 0.05), -240.5625, 1966.3125], [press(excelsior.right, -0.2), -238.75, 1980.0625],
    [press(excelsior.end, 0.41), -238.8125, 1984.875], [laundry(ecoWash.left, 0.24), -235.75, 2063.1875],
    [laundry(ecoWash.right, 0), -236.125, 2074.9375], [laundry(ecoWash.end, 0.4), -236.8125, 2080.4375],
  ] as const) {
    expect(Math.hypot(p.x - wx, p.z - wz)).toBeLessThan(0.032);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    const records = shops.filter(([, street]) => street === 'Groenstraat');
    expect(records).toHaveLength(2);
    expect(records).toContainEqual(['Mr Ecowash', 'Groenstraat', 'laundry', -235.72, 2067.25, -1.6234, 3.214]);
    expect(records).toContainEqual(['drukkerij uitgeverij excelsior n.v.', 'Groenstraat', 'printing',
      -239.52, 1975.06, -1.4575, expect.closeTo(13.907, 3)]);
    for (const p of [press(-8.824, 0), press(-4.182, -1.552), press(0.815, -1.552), press(6.291, 0),
      press(9.83, 0.408), laundry(ecoWash.start, 0.408), laundry(ecoWash.door, 0), laundry(ecoWash.flat, 0),
      laundry(ecoWash.academy, 0), laundry(ecoWash.end, 0.4)]) expect(hasDisplay(p.x, p.z)).toBe(true);
    for (const p of [press(-10.063, 0), press(11.032, 0.412), laundry(-9.396, 0.564), laundry(14.773, 0.598)])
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

it('sets the Excelsior doors back behind the steel posts and lettered blade', async () => {
  const hit = await inspect(excelsior.file, {
    metres: [18.661, 8.275, 13.102], tolerance: 0.02,
    parts: {
      Excelsior_Doors: 1, Excelsior_Office: 1, Excelsior_Blocks: 1, Excelsior_Blade: 1,
      Excelsior_Tile: 1, Excelsior_Footway: 1, Excelsior_Neighbour: 1, Excelsior_Brick: 1,
    },
  });
  for (const x of [excelsior.door, excelsior.second, excelsior.garage]) {
    expect(hit(x, 1.7).object.name).toBe('Excelsior_Doors');
    expect(hit(x, 1.7).distance).toBeGreaterThan(4.33);
  }
  for (const x of excelsior.posts) {
    expect(hit(x, 1.61).object.name).toBe('Excelsior_Office');
    expect(hit(x, 1.61).distance).toBeCloseTo(2.933, 2);
  }
  for (const s of [-1, 1]) expect(hit(-5.037 + s, 3.825, 0.627, -s, 0, 0).object.name).toBe('Excelsior_Blade');
  expect(hit(-2.871, 1.173).object.name).toBe('Excelsior_Blocks');
  expect(hit(-1.117, 4.562).object.name).toBe('Excelsior_Blocks');
  expect(hit(-6.911, 4.736).object.name).toBe('Excelsior_Office');
  expect(hit(5.773, 1.76).object.name).toBe('Excelsior_Neighbour');
  expect(hit(-3.127, 1.23, -0.637, 0, -1, 0).object.name).toBe('Excelsior_Footway');
  expect(hit(1.454, 10, -3.734, 0, -1, 0).object.name).toBe('Excelsior_Tile');
});

it('keeps WASSALON above the sliding doors and preserves the adjacent academy and flat entrances', async () => {
  const hit = await inspect(ecoWash.file, {
    metres: [21.414, 10.579, 42.679], tolerance: 0.02,
    parts: {
      EcoWash_Door: 1, EcoWash_Screen: 1, EcoWash_Machines: 1, EcoWash_Board: 1, EcoWash_Upper: 1,
      EcoWash_Brasa: 1, EcoWash_Roof: 1, EcoWash_Houses: 1, EcoWash_Footway: 1,
    },
  });
  expect(hit(ecoWash.door, 1.773).object.name).toBe('EcoWash_Door');
  expect(hit(ecoWash.door, 3.455).object.name).toBe('EcoWash_Board');
  expect(hit(ecoWash.door, 5.301).object.name).toBe('EcoWash_Upper');
  expect(hit(-3.175, 0.717, -0.121).object.name).toBe('EcoWash_Machines');
  expect(hit(1.932, 3.553).object.name).toBe('EcoWash_Brasa');
  expect(hit(ecoWash.academy, 0.121).object.name).toBe('EcoWash_Brasa');
  expect(hit(ecoWash.flat, 1.411).object.name).toBe('EcoWash_Screen');
  expect(hit(3.612, 8.17).object.name).toBe('EcoWash_Roof');
  expect(hit(3.612, 8.17).distance).toBeGreaterThan(4.297);
  expect(hit(ecoWash.door, 1.921, 1.179, 0, -1, 0).object.name).toBe('EcoWash_Footway');
});

it('replaces only the loaded parts of each old wall and the overlapping laundry roof', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValueOnce(await model(excelsior.file))
    .mockResolvedValueOnce(await model(ecoWash.file));
  const printer = fittedDisplay(excelsior.file, openings);
  const wash = fittedDisplay(ecoWash.file, openings);
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    printer.shop.position.y = 29.67;
    wash.shop.position.y = 31.263;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 3);
    function hidden(p: ReturnType<typeof press>) {
      for (let i = old; i < uRoomCount.value; i++) {
        const frame = uRooms.value[i], size = uRoomSize.value[i];
        const a = p.x - frame.x, b = p.z - frame.y, depth = a * frame.z + b * frame.w;
        if (depth < 0.44 && depth > -size.w && Math.abs(a * frame.w - b * frame.z) < size.x) return true;
      }
      return false;
    }
    for (const p of [press(-4.18, -1.51), press(6.29, 0), press(9.83, 0.41), laundry(-8.16, 0.4),
      laundry(1.76, -4.57), laundry(1.64, -36.61), laundry(13.2, 0.38)]) expect(hidden(p)).toBe(true);
    for (const p of [press(12, 0), press(-4, -2.72), laundry(-7.93, -5.031), laundry(10.645, -6.371)])
      expect(hidden(p)).toBe(false);
    expect(uRoomSize.value[old + 1].z).toBeGreaterThan(41);
  } finally {
    printer.dispose();
    wash.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('walks from the printing works to the washhouse on both grids, retaining posts and thresholds', () => {
  const nav = playableGrid();
  function walk(route: ReturnType<typeof press>[]) {
    for (const [i, p] of route.entries()) {
      expect(nav.positionOpen(p)).toBe(true);
      if (i) expect(clearPath(nav, route[i - 1], p, 0.05)).toBe(true);
    }
  }
  walk([
    press(-14.265, 4.511), press(-10.138, 4.318), press(-7.074, 3.271), press(-5.892, 4.628),
    press(-3.171, 4.813), press(-0.177, 5.165), press(2.655, 4.984), press(5.762, 4.776),
    press(8.871, 4.463), press(6.021, 1.66), press(3.441, 1.492), press(0.685, 1.345),
    press(-1.965, 1.746), press(-4.107, 1.738), press(-4.182, -0.75), press(0.815, -0.75),
    press(-4.182, -0.75), press(-4.182, 1.738), press(-6.824, 1.526), press(-8.772, 1.644),
    press(-4.086, 1.743), press(0.728, 1.472), press(4.938, 1.575), press(9.412, 1.792),
    press(15.623, 2.528), press(24.093, 3.241), press(35.326, 4.035), press(46.061, 4.876),
    laundry(-34.071, 4.543), laundry(-22.171, 4.515), laundry(-13.462, 4.425), laundry(-8.992, 4.756),
    laundry(-6.396, 4.421), laundry(-3.871, 4.784), laundry(-2.149, 5.096), laundry(0.047, 5.751),
    laundry(2.477, 6.228), laundry(4.763, 7.526), laundry(8.246, 7.861), laundry(11.183, 6.644),
    laundry(9.876, 3.179), laundry(6.836, 2.056), laundry(3.837, 1.964), laundry(0.791, 1.883),
    laundry(-2.296, 1.786), laundry(-5.613, 1.928), laundry(-7.769, 2.11), laundry(-3.321, 1.981),
    laundry(ecoWash.door, 0.828),
  ]);
  for (let k = 0; k < 24; k++) {
    // At the office join the last occupied corner cell reaches 0.81 m
    // into the pavement. The straight walking strip starts just beyond it.
    const d = 0.83 + k * 0.03, covered = -0.52 - k * 0.02;
    walk([press(-8.753, d), press(9.784, d)]);
    walk([laundry(-8.159, d), laundry(13.13, d)]);
    walk([press(excelsior.door, covered), press(excelsior.second, covered), press(excelsior.garage, covered)]);
  }
  for (const p of [press(excelsior.door, -1.552), press(excelsior.second, -1.552), press(excelsior.garage, -1.552),
    press(excelsior.reveal, -0.79), press(excelsior.right - 0.045, -0.922), press(-6.919, 0.038),
    ...excelsior.posts.map(u => press(u, -0.034)), laundry(ecoWash.door, 0.025), laundry(ecoWash.academy, 0.081),
    laundry(4.816, 0.258), laundry(-4.84, 0.419)]) expect(nav.positionOpen(p)).toBe(false);
});
