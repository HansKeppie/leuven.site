import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, sar, sarLocal } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const at = (u: number, d: number) => frontPoint(sar, u, d);
const { left, right, door, house, board, x, z, yaw, file } = sar;
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('matches Gemeenteplein 10 to the house between the two party walls and reserves both entrances', async () => {
  const centre = sarLocal(toX(4.72963372755), toZ(50.89087758962));
  expect(centre.u).toBeCloseTo(0.033, 2);
  expect(centre.v).toBeCloseTo(-7.11, 2);
  for (const [u, d, x, z] of [[left, -0.019, 2056.1875, -1227.5625], [right, 0.026, 2057.9375, -1232.125],
    [-9.642, -1.326, 2052.4375, -1221.25], [7.729, -0.002, 2059.75, -1237.0625]]) {
    const p = at(u, d);
    expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(0.01);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Gemeenteplein')).toEqual([
      ['Sar Minimarket', 'Gemeenteplein', 'supermarket', x, z, yaw, 4.74],
    ]);
    for (const u of [left, door, 0, board, house, right]) {
      const p = at(u, 0);
      expect(hasDisplay(p.x, p.z)).toBe(true);
    }
    const p = at(4.92, 0);
    expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('faces the display and the recessed door onto the square below two partially lowered shutters', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [17.484, 9.478, 16.212], tolerance: 0.02,
    parts: {
      Sar_Brick: 1, Sar_Casements: 1, Sar_Tile: 1, Sar_Glass: 1, Sar_Joins_Brick: 1, Sar_North: 1,
      Sar_South: 1, Sar_Entrance: 1, Sar_Stock: 1, Sar_Screen: 1, Sar_Led: 1, Sar_Fascia: 1, Sar_Posters: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  const hit = (u: number, h: number) =>
    new Raycaster(new Vector3(u, h, 3), new Vector3(0, 0, -1)).intersectObject(scene);
  for (const u of [door, -0.391, 0.37]) {
    const glass = hit(u, 1.41);
    expect(glass[0].object.name).toBe('Sar_Screen');
    expect(glass.find((p) => p.object.name !== 'Sar_Screen')?.object.name).toBe('Sar_Stock');
    expect(hit(u, 3.126)[0].object.name).toBe('Sar_Fascia');
  }
  expect(hit(door, 1.41)[0].point.z).toBeLessThan(-0.1);
  expect(hit(house, 1.41)[0].object.name).toBe('Sar_Entrance');
  expect(hit(board, 0.67)[0].object.name).toBe('Sar_Posters');
  for (const u of [-1.526, -0.935, 0.681, 1.276]) {
    expect(hit(u, 4.264)[0].object.name).toBe('Sar_Glass');
    expect(hit(u, 4.992)[0].object.name).toBe('Sar_Casements');
  }
  for (const side of [-1, 1]) {
    const sign = new Raycaster(new Vector3(-2.282 + side, 3.724, 0.72), new Vector3(-side, 0, 0));
    const blade = sign.intersectObject(scene)[0];
    expect(blade.object.name).toBe('Sar_Fascia');
    expect(blade.distance).toBeCloseTo(0.9, 1);
  }
  for (const u of [door, board]) {
    const overhead = new Raycaster(new Vector3(u, 1.3, 0.894), new Vector3(0, 1, 0));
    expect(overhead.intersectObject(scene)[0].point.y).toBeGreaterThan(2.35);
  }
  expect(hit(-5.62, 4.5)[0].point.z).toBeLessThan(0);
  expect(hit(6.35, 4.5)[0].point.z).toBeGreaterThan(0.63);
});

it('opens only behind the loaded shop window and leaves the separate shutter intact', async () => {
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
    visit.shop.position.y = 25.788;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const frame = uRooms.value[old], size = uRoomSize.value[old];
    const centre = sarLocal(frame.x, frame.y);
    expect(centre.v).toBeCloseTo(0, 3);
    expect(frame.w).toBeCloseTo(Math.cos(yaw), 4);
    expect(centre.u - size.x).toBeLessThan(door - 0.43);
    expect(centre.u - size.x).toBeGreaterThan(left);
    expect(centre.u + size.x).toBeGreaterThan(1.13);
    expect(centre.u + size.x).toBeLessThan(house - 0.4);
    expect(size.z - visit.shop.position.y).toBeCloseTo(2.398, 2);
    expect(size.w).toBeGreaterThan(3.44);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('connects the two approaches and doormat, keeping the board and both closed doors solid', () => {
  const nav = playableGrid();
  const route = [at(-11.12, 3.29), at(-6.34, 3.16), at(door, 2.693), at(door, 0.78), at(door, 2.693),
    at(-0.02, 2.613), at(house, 2.791), at(5.18, 3.06), at(10.21, 3.04), at(6.32, 7.24),
    at(0.01, 7.84), at(-5.41, 7.12), at(-10.93, 3.09)];
  for (const [i, p] of route.entries()) {
    expect(nav.positionOpen(p)).toBe(true);
    if (i) expect(clearPath(nav, route[i - 1], p)).toBe(true);
  }
  for (let k = 0; k <= 24; k++) {
    const d = 2.26 + k * 0.05;
    expect(clearPath(nav, at(-11.12, d), at(10.21, d))).toBe(true);
  }
  for (const [u, d] of [[left, 0], [door, 0], [0, 0], [board, 0.37], [house, 0], [1.5, -0.6], [right, 0]])
    expect(nav.positionOpen(at(u, d))).toBe(false);
});
