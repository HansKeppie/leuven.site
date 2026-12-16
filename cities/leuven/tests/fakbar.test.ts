import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import {
  frontPoint as front, hermansLocal, fakbar,
} from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender, type BlenderSpec } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = (file: string) => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('puts the single Fakbar pin at 11 between the adjacent houses', async () => {
  const local = hermansLocal(fakbar);
  // Flemish address points for 9, 11 and 13 are inside the three buildings.
  const centre = local(toX(4.708124701115406), toZ(50.877313138749564));
  expect(centre.u).toBeCloseTo(-0.341, 3);
  expect(centre.v).toBeCloseTo(-8.437, 3);
  expect(local(toX(4.708018762872015), toZ(50.877360550795004)).u).toBeLessThan(fakbar.left);
  expect(local(toX(4.708218051764478), toZ(50.877254166599876)).u).toBeGreaterThan(fakbar.right);
  for (const [u, x, z] of [[fakbar.left, 527.375, 279.875], [fakbar.right, 534.8125, 286.1875]]) {
    const pt = front(fakbar, u, 0);
    expect(Math.hypot(pt.x - x, pt.z - z)).toBeLessThan(0.018);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    const { x, z, yaw, right, left } = fakbar;
    const records = shops.filter(([name]) => /Fa[ck]bar Letteren/.test(name));
    expect(records).toEqual([['Fakbar Letteren', 'Blijde-Inkomststraat', 'pub', x, z, yaw, right - left]]);
    for (let u = left; u <= right; u += 0.188) {
      const pt = front(fakbar, u, 0.16);
      expect(hasDisplay(pt.x, pt.z)).toBe(true);
    }
    for (const u of [left - 1.03, right + 1.03]) {
      const pt = front(fakbar, u, 0.02);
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

it('keeps the round fanlight, paired grilles, separate balconies and projecting banner in view', async () => {
  const hit = await inspect(fakbar.file, {
    metres: [9.774, 16.915, 3.678], tolerance: 0.012,
    parts: {
      Fakbar_Door: 1, Fakbar_Fan: 1, Fakbar_Mouldings: 1, Fakbar_Banner: 1,
      Fakbar_Stone: 1, Fakbar_Sash: 1, Fakbar_ShopGlass: 1, Fakbar_Seal: 1,
      Fakbar_Grilles: 1, Fakbar_Iron: 1, Fakbar_Consoles: 1, Fakbar_Glass: 1,
      Fakbar_Cornice: 1, Fakbar_Brick: 1, Fakbar_Roof: 1,
    },
  });
  const { door, sign } = fakbar;
  expect(hit(door, 1.66).object.name).toBe('Fakbar_Door');
  expect(hit(door, 3.892).object.name).toBe('Fakbar_Fan');
  expect(hit(door, 4.873).object.name).toBe('Fakbar_Mouldings');
  for (const u of fakbar.windows) {
    expect(hit(u, 0.836).object.name).toBe('Fakbar_Grilles');
    expect(hit(u + 0.083, 2.521).object.name).toBe('Fakbar_ShopGlass');
  }
  expect(hit(2.917, 2.521, -0.02).object.name).toBe('Fakbar_Seal');
  for (const side of [-1, 1])
    expect(hit(sign + side * 0.69, 3.527, 0.838, -side, 0, 0).object.name).toBe('Fakbar_Banner');
  expect(hit(sign, 3.41).distance).toBeCloseTo(1.921, 2);
  expect(hit(door, 6.835).distance).toBeCloseTo(2.179, 2);
  expect(hit(-0.417, 6.835).distance).toBeCloseTo(2.017, 2);
  for (const u of [-3.093, -0.218, 2.554]) expect(hit(u, 11.67).object.name).toBe('Fakbar_Glass');
  expect(hit(2.71, 13.696).object.name).toBe('Fakbar_Cornice');
  expect(hit(2.523, 14.61).object.name).toBe('Fakbar_Roof');
});

it('clips only the street wall and lip of the roof after loading the model', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const loader = vi.spyOn(assets, 'modelFile').mockResolvedValueOnce(await model(fakbar.file));
  const openings = new Set<() => void>();
  const display = fittedDisplay(fakbar.file, openings);
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    display.shop.position.y = 37.516;
    uRoomCount.value = 0;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(1);
    const origin = uRooms.value[0], size = uRoomSize.value[0];
    const centre = hermansLocal(fakbar)(origin.x, origin.y);
    expect(centre.u - size.x).toBeCloseTo(fakbar.left, 3);
    expect(centre.u + size.x).toBeCloseTo(fakbar.right, 3);
    expect(centre.v).toBeCloseTo(0, 3);
    expect(size.w).toBeLessThan(0.8);
    expect(size.z).toBeGreaterThan(53.566);
    expect(size.z).toBeLessThan(55.9375);
  } finally {
    display.dispose();
    loader.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('preserves both walks along the pavement, under the sign and to the door', () => {
  const nav = playableGrid();
  const at = (u: number, d: number) => front(fakbar, u, d);
  for (const d of [1.01, 1.23, 1.52, 1.77, 2.04]) {
    const start = at(fakbar.left + 0.39, d), end = at(fakbar.right - 0.39, d);
    expect(clearPath(nav, start, end, 0.03), String(d)).toBe(true);
    expect(clearPath(nav, end, start, 0.03)).toBe(true);
  }
  for (const u of [fakbar.door, fakbar.door + 0.438, fakbar.door - 0.438]) {
    expect(clearPath(nav, at(u, 2.31), at(u, 0.701), 0.03)).toBe(true);
    expect(nav.positionOpen(at(u, fakbar.front))).toBe(false);
  }
  for (const u of fakbar.windows) expect(nav.positionOpen(at(u, 0.219))).toBe(false);
});
