import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import {
  frontPoint as front, hermansLocal, pharmanema,
} from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender, type BlenderSpec } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = (file: string) => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('puts the single Pharmanema pin on the wall at number nine and reserves the full perimeter', async () => {
  const local = hermansLocal(pharmanema);
  // Flemish address points for 7, 9 and 11 are inside the three buildings.
  const centre = local(toX(4.701604457647592), toZ(50.8961046241309));
  expect(centre.u).toBeCloseTo(-1.001, 3);
  expect(centre.v).toBeCloseTo(-6.236, 3);
  expect(local(toX(4.701709025223754), toZ(50.896237551049836)).u).toBeLessThan(pharmanema.left);
  expect(local(toX(4.701516324330923), toZ(50.89592391632252)).u).toBeGreaterThan(pharmanema.right);
  for (const [u, x, z] of [[pharmanema.left, 73.8125, -1820.1875], [pharmanema.right, 68.9375, -1809.8125]]) {
    const pt = front(pharmanema, u, 0);
    expect(Math.hypot(pt.x - x, pt.z - z)).toBeLessThan(0.05);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    const { x, z, yaw, right, left } = pharmanema;
    const records = shops.filter(([name]) => name === 'Pharmanema');
    expect(records).toEqual([['Pharmanema', 'Albert Woutersstraat', 'pharmacy', x, z, yaw,
      pharmanema.shopEnd - left]]);
    for (let u = left; u <= right; u += 0.188) {
      const pt = front(pharmanema, u, 0.16);
      expect(hasDisplay(pt.x, pt.z)).toBe(true);
    }
    for (const u of [left, right]) {
      for (const d of [-0.74, -3.4, -10.51, -pharmanema.depth]) {
        const pt = front(pharmanema, u, d);
        expect(hasDisplay(pt.x, pt.z)).toBe(true);
      }
    }
    for (const u of [left - 1.03, right + 1.03]) {
      const pt = front(pharmanema, u, 0.02);
      expect(hasDisplay(pt.x, pt.z)).toBe(false);
    }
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

it('fits the entrance, garage, both balconies and projecting cross to their respective bays', async () => {
  const hit = await inspect(pharmanema.file, {
    metres: [20.59, 10.548, 19.095], tolerance: 0.012,
    parts: {
      Pharmanema_Door: 1, Pharmanema_ShopGlass: 1, Pharmanema_Fascia: 1, Pharmanema_Led: 1,
      Pharmanema_Balconies: 1, Pharmanema_Cross: 1, Pharmanema_Cross_Led: 1, Pharmanema_Chair: 1,
      Pharmanema_Garage: 1, Pharmanema_Joinery: 1, Pharmanema_Roof: 1, Pharmanema_Brick: 1,
      Pharmanema_Steps: 1, Pharmanema_Topiary: 1, Pharmanema_Privet: 1, Pharmanema_Shelves: 1,
      Pharmanema_Forecourt: 1, Pharmanema_Footway: 1,
    },
  });
  const { door, front, garage, garageBack, cross } = pharmanema;
  expect(hit(door, 1.63).object.name).toBe('Pharmanema_ShopGlass');
  expect(hit(door, 1.63).distance).toBeCloseTo(3 - front, 3);
  expect(hit(door, 2.49).object.name).toBe('Pharmanema_Door');
  expect(hit(-1.88, 1.33, -0.148).object.name).toBe('Pharmanema_Shelves');
  expect(hit(0.78, 2.934).object.name).toBe('Pharmanema_Fascia');
  expect(hit(garage, 1.113).object.name).toBe('Pharmanema_Garage');
  expect(hit(garage, 1.113).distance).toBeCloseTo(3 - garageBack - 0.024, 2);
  expect(hit(4.79, 2.617).object.name).toBe('Pharmanema_Privet');
  expect(hit(5.947, 0.65).object.name).toBe('Pharmanema_Chair');
  for (const side of [-1, 1])
    expect(hit(cross[0] + side * 0.9, 4.054, cross[1] + 0.944, -side, 0, 0).object.name).toBe('Pharmanema_Cross_Led');
  for (const h of [4.031, 6.986]) expect(hit(-3.118, h).object.name).toBe('Pharmanema_Balconies');
  for (const h of [4.392, 7.243]) expect(hit(0.194, h).object.name).toBe('Pharmanema_Joinery');
  expect(hit(0.74, 9.041).object.name).toBe('Pharmanema_Roof');
});

it('removes the low gable and side walls only inside the detached plot after loading the model', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const loader = vi.spyOn(assets, 'modelFile').mockResolvedValueOnce(await model(pharmanema.file));
  const openings = new Set<() => void>();
  const display = fittedDisplay(pharmanema.file, openings);
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    display.shop.position.y = 31.534;
    uRoomCount.value = 0;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(1);
    const origin = uRooms.value[0], size = uRoomSize.value[0];
    const centre = hermansLocal(pharmanema)(origin.x, origin.y);
    expect(centre.u - size.x).toBeCloseTo(pharmanema.left - 0.33, 3);
    expect(centre.u + size.x).toBeCloseTo(pharmanema.right + 0.33, 3);
    expect(centre.v).toBeCloseTo(0, 3);
    expect(size.w).toBeGreaterThan(pharmanema.depth);
    expect(size.w).toBeLessThan(13);
    expect(size.z).toBeGreaterThan(37.19);
    expect(size.z).toBeLessThan(40.61);
  } finally {
    display.dispose();
    loader.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('leaves the full pavement and the approaches to the two recessed entrances open', () => {
  const nav = playableGrid();
  const at = (u: number, d: number) => front(pharmanema, u, d);
  for (const d of [5.6, 5.95, 6.28]) {
    const start = at(-9.36, d), end = at(12.23, d);
    expect(clearPath(nav, start, end, 0.03), String(d)).toBe(true);
    expect(clearPath(nav, end, start, 0.03)).toBe(true);
  }
  const { door, front: glass, garage, garageBack, cross } = pharmanema;
  for (const [u, d] of [[door, glass], [garage, garageBack], [2.78, garageBack]]) {
    expect(clearPath(nav, at(u, 5.67), at(u, d + 0.884), 0.03), String(u)).toBe(true);
    expect(nav.positionOpen(at(u, d))).toBe(false);
  }
  for (const [u, d] of [cross, [-3.418, 0.1], [5.947, 0.05], [8.994, 0.24], [8.12, -0.03], [-5.24, 1.91]])
    expect(nav.positionOpen(at(u, d)), String(u)).toBe(false);
});
