import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, hairConcept, hermansLocal } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { x, z, yaw, file, left, right, door, depth, corner, inset, house } = hairConcept;
const at = (u: number, d: number) => frontPoint(hairConcept, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('locates number 9 and reserves the salon, garage and recessed house in the same footprint', async () => {
  const local = hermansLocal(hairConcept);
  const pin = local(toX(4.6801269274479695), toZ(50.9023094962869));
  expect(pin.u).toBeCloseTo(2.562, 2);
  expect(pin.v).toBeCloseTo(-8.562, 2);
  for (const [u, d, wx, wz] of [[left, 0.025, -1442, -2510.25], [right, -0.02, -1442.8125, -2498.3125],
    [-3.016, -15.952, -1426.0625, -2509.125], [8.954, -15.935, -1426.9375, -2497.1875]]) {
    expect(Math.hypot(at(u, d).x - wx, at(u, d).z - wz)).toBeLessThan(0.005);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Heerstraat')).toEqual([
      ['AS HairConcept', 'Heerstraat', 'hairdresser', x, z, yaw, 2.248],
    ]);
    const reserved = (u: number, d: number) => hasDisplay(at(u, d).x, at(u, d).z);
    for (const [u, d] of [[left, -1.244], [right, -9.985], [0, -depth], [-1.141, 0], [door, 0], [1.328, 0],
      [corner, -1.912], [house, -inset], [left, -11.214], [7.05, -inset]]) expect(reserved(u, d)).toBe(true);
    expect(reserved(pin.u, pin.v)).toBe(false);
    expect(reserved(6.414, 0.088)).toBe(false);
    expect(reserved(-9.387, -1.794)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('distinguishes the frameless entrance and chair from the wooden garage and recessed house door', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [21.514, 7.459, 23.394], tolerance: 0.02,
    parts: {
      HairConcept_Brick: 1, HairConcept_Door: 1, HairConcept_Screen: 1, HairConcept_Garage: 1,
      HairConcept_Tile: 1, HairConcept_House: 1, HairConcept_Eaves: 1, HairConcept_Glass: 1,
      HairConcept_Boundary: 1, HairConcept_Salon: 1, HairConcept_Topiary: 1, HairConcept_Footway: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  scene.updateMatrixWorld(true);
  const hits = (u: number, y: number, d = 3, dy = 0, dd = -1) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(0, dy, dd)).intersectObject(scene);
  expect(hits(-1.987, 0.608).slice(0, 2).map(p => p.object.name)).toEqual(['HairConcept_Screen', 'HairConcept_Salon']);
  expect(hits(door, 0.624)[1].distance).toBeGreaterThan(4.79);
  expect(hits(-1.329, 1.923)[0].object.name).toBe('HairConcept_Door');
  expect(hits(door, 0.105)[0].point.z).toBeCloseTo(0.208);
  expect(hits(-1.61, 2.495)[0].object.name).toBe('HairConcept_House');
  expect(hits(1.369, 1.316)[0].object.name).toBe('HairConcept_Garage');
  expect(hits(1.367, 3.456)[0].object.name).toBe('HairConcept_Brick');
  expect(hits(0.143, 4.582)[0].object.name).toBe('HairConcept_House');
  expect(hits(house, 1.043)[0].point.z).toBeLessThan(-3.92);
  expect(hits(7.522, 2.012)[0].object.name).toBe('HairConcept_House');
  expect(hits(5.997, 0.581, 6.451)[0].object.name).toBe('HairConcept_Brick');
  expect(hits(-7.869, 0.672, 6.221)[0].object.name).toBe('HairConcept_Boundary');
  expect(hits(-4.53, 0.772, -1.784)[0].object.name).toBe('HairConcept_Boundary');
  expect(hits(4.989, 0.545, 6.702)[0].object.name).toBe('HairConcept_Topiary');
  expect(hits(-1.993, 1.455, 2.621, -1, 0)[0].object.name).toBe('HairConcept_Footway');
  expect(hits(4.601, 1.8, 6.743, -1, 0)[0].object.name).toBe('HairConcept_Footway');
  for (const [x, d] of [[1.744, -1.273], [7.214, -5.482]])
    expect(hits(x, 8.225, d, -1, 0)[0].object.name).toBe('HairConcept_Tile');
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
    visit.shop.position.y = 33.12;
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
    for (const [u, d] of [[left, 0], [right, -depth], [right, 0], [-3.016, -15.952],
      [corner, 0.036], [2.938, -15.941], [house, -inset]]) expect(hidden(u, d)).toBe(true);
    expect(hidden(-9.386, 0.045)).toBe(false);
    expect(hidden(14.932, 0.116)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('walks the pavement, driveway and house recess while keeping the gates and posts solid', () => {
  const nav = playableGrid();
  const route = [
    at(-11.934, 5.888), at(-8.976, 5.998), at(-5.21, 6.176), at(-2.975, 6.251),
    at(-0.107, 6.338), at(2.329, 6.466), at(5.074, 6.561), at(8.712, 6.692),
    at(12.271, 6.99), at(11.459, 4.087), at(10.747, 2.582), at(8.216, 2.631),
    at(7.271, 3.546), at(5.841, 4.117), at(4.292, 3.988), at(3.892, 2.911),
    at(3.484, 2.416), at(2.118, 2.836), at(0.521, 2.463), at(-1.761, 2.309),
    at(-3.525, 2.227), at(-4.496, -0.282), at(-4.671, -3.158), at(-4.877, -6.76),
    at(-4.467, -7.856), at(-4.845, -4.732), at(-4.451, -0.762), at(-3.73, 1.257),
    at(-1.735, 1.081), at(-0.812, 0.913), at(1.073, 1.162), at(3.757, 1.167),
    at(3.781, -1.295), at(3.742, -2.785),
  ];
  for (const [i, p] of route.entries()) {
    expect(nav.positionOpen(p)).toBe(true);
    if (i) expect(clearPath(nav, route[i - 1], p, 0.05)).toBe(true);
  }
  for (let k = 0; k <= 24; k++) {
    const u = -2.937 + k * 0.244, d = 0.751 + k * 0.05, a = 3.543 + k * 0.03;
    const pavement = (x: number) => at(x, 5.704 + 0.037 * x + 0.375 + k * 0.038);
    expect(clearPath(nav, at(u, 0.751), at(u, 4.351), 0.05)).toBe(true);
    expect(clearPath(nav, pavement(-9.551), pavement(11.637), 0.05)).toBe(true);
    expect(clearPath(nav, at(-3.139, d), at(3.127, d), 0.05)).toBe(true);
    expect(clearPath(nav, at(a, 1.237), at(a, -2.945), 0.05)).toBe(true);
  }
  for (const [u, d] of [[door, 0], [1.347, 0.003], [corner, -2.011], [house, -3.974], [6.342, -inset],
    [-6.554, -2.447], [-4.917, -8.817], [5.977, 5.248], [4.989, 2.337], [9.737, 5.879],
    [9.617, 4.478], [-2.733, 5.112], [6.453, 5.437], [8.347, 5.522], [10.251, 5.605]])
    expect(nav.positionOpen(at(u, d))).toBe(false);
});
