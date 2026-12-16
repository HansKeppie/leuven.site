import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, allure, allureWall, hermansLocal } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { x, z, yaw, file } = allure;
const { width, cut, depth, arch, bollards } = allureWall;
const at = (u: number, d: number) => frontPoint(allureWall, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('matches number 29 to the corner and reserves both elevations for a single former salon', async () => {
  const local = hermansLocal(allureWall);
  const pin = local(toX(4.723449106971656), toZ(50.875790753116924));
  expect(pin.u).toBeCloseTo(6.507, 2);
  expect(pin.v).toBeCloseTo(-4.616, 2);
  for (const [u, d, wx, wz] of [[0, 0, 1613.1875, 453.75], [width, 0, 1623.125, 445.25],
    [0, -depth, 1607.3125, 446.875], [width, -depth, 1617.25, 438.375]]) {
    expect(Math.hypot(at(u, d).x - wx, at(u, d).z - wz)).toBeLessThan(0.006);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Peter Benoitlaan')).toEqual([
      ['Allure', 'Peter Benoitlaan', 'hairdresser', x, z, yaw, width - cut],
    ]);
    const reserved = (u: number, d: number) => hasDisplay(at(u, d).x, at(u, d).z);
    for (const [u, d] of [[0, -depth], [0, -3.318], [cut / 2, -cut / 2], [4.531, 0],
      [arch, 0], [11.218, 0], [width, 0], [width / 2, -depth]]) expect(reserved(u, d)).toBe(true);
    expect(reserved(0, -11.082)).toBe(false);
    expect(reserved(width + 2.82, 0)).toBe(false);
    expect(reserved(pin.u, pin.v)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('faces the two signs down different streets with a hood between them and an open arch to the right', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [16.289, 9.779, 18.79], tolerance: 0.02,
    parts: {
      Allure_Diagonal: 1, Allure_Tile: 1, Allure_Eaves: 1, Allure_Glass: 1, Allure_Trim: 1, Allure_Garage: 1,
      Allure_Door: 1, Allure_Canopy: 1, Allure_Signs: 1, Allure_Display: 1, Allure_Screen: 1,
      Allure_Street: 1, Allure_Privet: 1, Allure_Footway: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  // Put the GLB in the same frame as the map survey for sightline checks.
  const pin = hermansLocal(allureWall)(x, z);
  scene.position.set(pin.u, 0, pin.v);
  scene.rotation.y = yaw - allureWall.yaw;
  scene.updateMatrixWorld(true);
  const hits = (u: number, y: number, d = 4, du = 0, dy = 0, dd = -1) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(du, dy, dd).normalize()).intersectObject(scene);
  const diagonal = (y: number) => hits(-0.223, y, 0.223, 1, 0, -1);
  expect(hits(4.577, 3.012)[0].object.name).toBe('Allure_Signs');
  expect(hits(-2, 2.994, -3.381, 1, 0, 0)[0].object.name).toBe('Allure_Signs');
  expect(hits(-2, 3.64, -1.961, 1, 0, 0)[0].object.name).toBe('Allure_Signs');
  for (const view of [hits(4.097, 1.357), hits(-2, 1.751, -6.782, 1, 0, 0), hits(-2, 1.357, -3.271, 1, 0, 0)])
    expect(view.slice(0, 2).map(hit => hit.object.name)).toEqual(['Allure_Screen', 'Allure_Display']);
  expect(diagonal(1.044)[2].object.name).toBe('Allure_Door');
  expect(diagonal(2.701)[0].object.name).toBe('Allure_Canopy');
  expect(diagonal(4.73)[0].object.name).toBe('Allure_Glass');
  expect(hits(arch, 1.343)[0].point.z).toBeLessThan(-1.72);
  expect(hits(11.252, 1.11)[0].object.name).toBe('Allure_Garage');
  expect(hits(11.332, 7.53)[0].object.name).toBe('Allure_Tile');
  expect(hits(-0.276, 0.612)[0].object.name).toBe('Allure_Privet');
  expect(hits(-0.074, 0.523)[0].object.name).toBe('Allure_Street');
  for (const [u, d] of [[4.3, 0.42], [-2, -0.334]])
    expect(hits(u, 1.42, d, 0, -1, 0)[0].object.name).toBe('Allure_Footway');
});

it('clips the old square corner only after loading and keeps the neighbouring terraces', async () => {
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
    visit.shop.position.y = 40.09;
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
    for (const [u, d] of [[0, 0], [width, 0], [width, -depth], [0, -depth], [arch, -1.631]])
      expect(hidden(u, d)).toBe(true);
    expect(hidden(0, -depth - 0.124)).toBe(false);
    expect(hidden(width + 0.128, -1.016)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('walks both approaches and the arch and keeps the pots, two bollards, signs and door solid', () => {
  const nav = playableGrid();
  const route = [
    at(-6.839, -15.335), at(-6.802, -10.181), at(-6.605, -4.889), at(-5.94, 0.072),
    at(-6.194, 4.27), at(-6.642, 8.255), at(-2.157, 7.992), at(3.746, 7.479),
    at(8.407, 7.66), at(12.839, 7.674), at(17.016, 7.557), at(15.244, 3.717),
    at(11.177, 3.13), at(8.183, 2.923), at(4.717, 2.896), at(2.314, 2.861),
    at(0.721, 1.779), at(-0.772, 1.326), at(-1.445, -0.626), at(-2.299, -1.908),
    at(-2.612, -3.851), at(-2.776, -6.857), at(-3.174, -8.156), at(-3.672, -10.68),
    at(-3.684, -13.471), at(-3.845, -8.489), at(-3.92, -3.522), at(-3.798, 1.099),
    at(-2.356, 2.758), at(-0.922, 1.153), at(0.2, -0.174),
    at(-0.818, 1.168), at(1.411, 1.514), at(4.337, 1.518), at(arch, 1.525),
    at(arch, -0.323), at(arch, 1.313), at(11.603, 1.425),
  ];
  for (const [i, p] of route.entries()) {
    expect(nav.positionOpen(p)).toBe(true);
    if (i) expect(clearPath(nav, route[i - 1], p, 0.05)).toBe(true);
  }
  for (let k = 0; k <= 20; k++) {
    const u = -2.05 + k * 0.056, d = 0.995 + k * 0.053;
    expect(clearPath(nav, at(u, -8.231), at(u, 0.321), 0.05)).toBe(true);
    expect(clearPath(nav, at(0.987, d), at(12.682, d), 0.05)).toBe(true);
  }
  for (const [u, d] of [[0, -6.274], [0, -3.62], [cut / 2, -cut / 2], [4.172, 0], [arch, -1.78],
    [11.52, 0], [-0.276, -1.185], [1.185, 0.276], ...bollards, [-2.656, -10.387], [-2.987, -13.492]])
    expect(nav.positionOpen(at(u, d))).toBe(false);
});
