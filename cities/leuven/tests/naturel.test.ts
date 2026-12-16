import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, naturel, hermansLocal } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { x, z, yaw, file, left, right, door, depth } = naturel;
const at = (u: number, d: number) => frontPoint(naturel, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('keeps the salon left of the house containing the Pleinstraat 8 address point', async () => {
  const local = hermansLocal(naturel);
  const pin = local(toX(4.7239864799045677), toZ(50.911611810781167));
  expect(pin.u).toBeCloseTo(8.721, 2);
  expect(pin.v).toBeCloseTo(-5.586, 2);
  for (const [u, d, wx, wz] of [[left, -0.027, 1641.125, -3544.75], [right, -0.013, 1645.1875, -3539.6875],
    [3.294, -3.038, 1647.5625, -3541.5625], [-3.237, -3.004, 1643.4375, -3546.625],
    [6.14, 0.701, 1646.4375, -3537], [13.461, 0.581, 1651.125, -3531.375]]) {
    expect(Math.hypot(at(u, d).x - wx, at(u, d).z - wz)).toBeLessThan(0.005);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Pleinstraat')).toEqual([
      ['Naturel', 'Pleinstraat', 'hairdresser', x, z, yaw, right - left],
    ]);
    const reserved = (u: number, d: number) => hasDisplay(at(u, d).x, at(u, d).z);
    for (const [u, d] of [[left, -1.244], [right, -1.925], [0, -depth], [-1.141, 0], [door, 0],
      [6.13, -1.25], [8.244, 0.664], [13.43, -4.06], [6.179, -13.787], [4.53, -11.412]])
      expect(reserved(u, d)).toBe(true);
    expect(reserved(pin.u, pin.v)).toBe(false);
    expect(reserved(4.41, 0.088)).toBe(false);
    expect(reserved(-8.118, -7.351)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('fits four bays, a poster in the second and a pull on the last, next to the taller gable', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [32.809, 9.791, 25.249], tolerance: 0.02,
    parts: {
      Naturel_Cladding: 1, Naturel_Door: 1, Naturel_Screen: 1, Naturel_Poster: 1, Naturel_Display: 1,
      Naturel_Arcade: 1, Naturel_House: 1, Naturel_Glass: 1, Naturel_Gable: 1, Naturel_Tile: 1,
      Naturel_Wing: 1, Naturel_FineGravel: 1, Naturel_Footway: 1, Naturel_Boundary: 1, Naturel_Topiary: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  scene.updateMatrixWorld(true);
  const hits = (u: number, y: number, d = 3, dy = 0, dd = -1) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(0, dy, dd)).intersectObject(scene);
  for (const u of [-1.171, 0.139, 0.722, door]) expect(hits(u, 1.4)[0].object.name).toBe('Naturel_Screen');
  expect(hits(-1.171, 1.4)[1].object.name).toBe('Naturel_Display');
  expect(hits(0.139, 1.8)[1].object.name).toBe('Naturel_Poster');
  expect(hits(1.861, 1.264)[0].object.name).toBe('Naturel_Door');
  expect(hits(door, 0.284)[1].distance).toBeGreaterThan(4);
  expect(hits(0.42, 3.015)[0].object.name).toBe('Naturel_Cladding');
  expect(hits(8.245, 1.726)[0].object.name).toBe('Naturel_House');
  expect(hits(7.129, 3.429)[0].object.name).toBe('Naturel_Arcade');
  expect(hits(9.83, 6.83)[0].object.name).toBe('Naturel_Gable');
  expect(hits(9.83, 7.287)[0].object.name).toBe('Naturel_Glass');
  expect(hits(-10, 1.17, 11)[0].object.name).toBe('Naturel_Boundary');
  expect(hits(-7.828, 1.511, 11)[0].object.name).toBe('Naturel_Topiary');
  expect(hits(3.528, 1.541, 5, -1, 0)[0].object.name).toBe('Naturel_FineGravel');
  expect(hits(0.778, 1.555, 10.278, -1, 0)[0].object.name).toBe('Naturel_Footway');
  expect(hits(3.138, 6.1, -0.971, -1, 0)[0].object.name).toBe('Naturel_Cladding');
  expect(hits(11.427, 10.512, -0.957, -1, 0)[0].object.name).toBe('Naturel_Tile');
});

it('hides the old roof and both footprints only after loading, keeping the detached sheds', async () => {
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
    visit.shop.position.y = 19.472;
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
    for (const [u, d] of [[left, 0], [right, -depth], [6.14, 0.701], [13.461, 0.581], [4.485, -13.878],
      [5.125, -12.881], [12.82, -0.417]]) expect(hidden(u, d)).toBe(true);
    expect(hidden(12.958, -14.033)).toBe(false);
    expect(hidden(-7.194, -7.157)).toBe(false);
    expect(hidden(21.37, 2.62)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('crosses Pleinstraat’s frontage and reaches the salon without entering the trees, gates or steps', () => {
  const nav = playableGrid();
  const route = [
    at(-14.241, 10.832), at(-10.552, 10.713), at(-7.225, 10.602), at(-3.485, 10.595),
    at(0.023, 10.431), at(3.847, 10.389), at(6.963, 10.35), at(10.938, 10.194),
    at(15.24, 10.176), at(14.916, 8.883), at(16.633, 6.372), at(13.884, 4.893),
    at(9.351, 4.504), at(6.981, 4.162), at(4.663, 3.988), at(2.074, 5.388),
    at(-1.95, 4.936), at(-3.834, 3.224), at(-2.973, 2.95), at(-0.699, 2.721),
    at(0.611, 1.695), at(2.451, 1.744), at(2.386, 0.815), at(-0.187, 0.908),
    at(-3.124, 0.938),
  ];
  for (const [i, p] of route.entries()) {
    expect(nav.positionOpen(p)).toBe(true);
    if (i) expect(clearPath(nav, route[i - 1], p, 0.05)).toBe(true);
  }
  for (let k = 0; k <= 24; k++) {
    const u = -2.937 + k * 0.244, d = 0.751 + k * 0.05;
    expect(clearPath(nav, at(u, 0.751), at(u, 9.697), 0.05)).toBe(true);
    expect(clearPath(nav, at(-14.475, d + 8.97), at(17.344, d + 8.97), 0.05)).toBe(true);
    expect(clearPath(nav, at(-3.139, d), at(3.127, d), 0.05)).toBe(true);
  }
  for (const [u, d] of [[-2.85, 0], [0.148, 0.003], [door, 0], [-10, 8.879], [-7.831, 4.729],
    [8.225, 0.99], [13, 0.671], [9.911, 7.112], [-5.054, 0.947], [4.526, 0.88],
    [16.051, 8.942], [17.819, 3.951], [15, 0.502]]) expect(nav.positionOpen(at(u, d))).toBe(false);
});
