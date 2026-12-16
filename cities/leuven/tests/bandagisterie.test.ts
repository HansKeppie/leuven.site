import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import {
  frontPoint as front, hermansLocal, bandagisterie, vlinderPaving,
} from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender, type BlenderSpec } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const at = (u: number, d: number) => front(bandagisterie, u, d);
const model = (file: string) => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('puts the single Bandagisterie pin on the wall at number eighteen and reserves the full perimeter', async () => {
  const local = hermansLocal(bandagisterie);
  // Flemish address points for 16 and 18 coincide. Number 20 occupies the next house.
  const centre = local(toX(4.7454590176163425), toZ(50.86439751789353));
  expect(centre.u).toBeCloseTo(-1.402, 3);
  expect(centre.v).toBeCloseTo(-6.42, 3);
  expect(local(toX(4.745235721997548), toZ(50.86423885062417)).u).toBeLessThan(bandagisterie.left);
  for (const [u, x, z] of [[bandagisterie.left, 3163.5625, 1723.1875], [bandagisterie.right, 3174.8125, 1711.8125]]) {
    const pt = front(bandagisterie, u, 0);
    expect(Math.hypot(pt.x - x, pt.z - z)).toBeLessThan(0.05);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    const { x, z, yaw, right, left } = bandagisterie;
    const records = shops.filter(([name]) => name === 'Bandagisterie Leuven');
    expect(records).toEqual([['Bandagisterie Leuven', 'Vlinderlaan', 'medical_supply', x, z, yaw,
      bandagisterie.posters[1] - bandagisterie.posters[0] + 2.012]]);
    for (let u = left; u <= right; u += 0.188) {
      const pt = front(bandagisterie, u, 0.16);
      expect(hasDisplay(pt.x, pt.z)).toBe(true);
    }
    for (const u of [left, right]) {
      for (const d of [-0.74, -3.4, -7.521, -bandagisterie.depth]) {
        const pt = front(bandagisterie, u, d);
        expect(hasDisplay(pt.x, pt.z)).toBe(true);
      }
    }
    for (const u of [left - 1.03, right + 1.03]) {
      const pt = front(bandagisterie, u, 0.02);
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

it('preserves both poster bays, the centre display and the glass door below the gable', async () => {
  const hit = await inspect(bandagisterie.file, {
    metres: [23.92, 10.133, 18.412], tolerance: 0.012,
    parts: {
      Bandagisterie_Door: 1, Bandagisterie_ShopGlass: 1, Bandagisterie_Fascia: 1,
      Bandagisterie_DiagonalTile: 1, Bandagisterie_Gable: 1, Bandagisterie_Roof: 1, Bandagisterie_Diagonal: 1,
      Bandagisterie_Steps: 1, Bandagisterie_Topiary: 1, Bandagisterie_Display: 1,
      Bandagisterie_Posters: 1, Bandagisterie_Forecourt: 1, Bandagisterie_Footway: 1,
    },
  });
  const { door, front, posters } = bandagisterie;
  expect(hit(door, 1.677).object.name).toBe('Bandagisterie_ShopGlass');
  expect(hit(door, 1.677).distance).toBeCloseTo(3 - front - 0.147, 3);
  expect(hit(door, 2.447).object.name).toBe('Bandagisterie_Door');
  expect(hit(door, 3.722).object.name).toBe('Bandagisterie_Fascia');
  expect(hit(door, 5.522).object.name).toBe('Bandagisterie_Gable');
  expect(hit(door, 7.067).object.name).toBe('Bandagisterie_Diagonal');
  expect(hit(0.27, 7.612).object.name).toBe('Bandagisterie_Roof');
  for (const u of posters) {
    expect(hit(u, 1.912).object.name).toBe('Bandagisterie_Posters');
    expect(hit(u, 2.62).object.name).toBe('Bandagisterie_Posters');
  }
  expect(hit(-0.64, 1.924).object.name).toBe('Bandagisterie_ShopGlass');
  expect(hit(-0.581, 1.355, -0.22).object.name).toBe('Bandagisterie_Display');
  expect(hit(1.82, 1.614).object.name).toBe('Bandagisterie_Door');
  for (const [d, y] of [[1.81, 0.49], [2.561, 0.329], [2.986, 0.176]]) {
    const riser = hit(door, 3.67, d, 0, -1, 0);
    expect(riser.object.name).toBe('Bandagisterie_Steps');
    expect(riser.point.y).toBeCloseTo(y, 3);
  }
  const ramp = hit(1.331, 3.62, 4.611, 0, -1, 0);
  expect(ramp.object.name).toBe('Bandagisterie_Forecourt');
  const p = at(1.331, 4.611);
  expect(vlinderPaving(p.x, p.z, 0, 0)).toBeCloseTo(ramp.point.y, 3);
});

it('removes the low gable and side walls only inside the detached plot after loading the model', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const loader = vi.spyOn(assets, 'modelFile').mockResolvedValueOnce(await model(bandagisterie.file));
  const openings = new Set<() => void>();
  const display = fittedDisplay(bandagisterie.file, openings);
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    display.shop.position.y = 46.382;
    uRoomCount.value = 0;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(1);
    const origin = uRooms.value[0], size = uRoomSize.value[0];
    const centre = hermansLocal(bandagisterie)(origin.x, origin.y);
    expect(centre.u - size.x).toBeCloseTo(bandagisterie.left - 0.33, 3);
    expect(centre.u + size.x).toBeCloseTo(bandagisterie.right + 0.33, 3);
    expect(centre.v).toBeCloseTo(0, 3);
    expect(size.w).toBeGreaterThan(bandagisterie.depth);
    expect(size.w).toBeLessThan(9.46);
    expect(size.z).toBeGreaterThan(49.44);
    expect(size.z).toBeLessThan(55.4);
  } finally {
    display.dispose();
    loader.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('rises to the same level from the steps or the marked bays and returns to terrain off the terrace', () => {
  const { door, top, landing } = bandagisterie;
  const height = (u: number, d: number, terrain = 46.5) => {
    const p = at(u, d);
    return vlinderPaving(p.x, p.z, 46.382, terrain);
  };
  for (const u of [door, 1.511]) {
    expect(height(u, 1.31)).toBeCloseTo(46.382 + top, 4);
    let last = height(u, landing);
    for (let d = landing; d <= 7.72; d += 0.02) {
      const current = height(u, d);
      expect(Math.abs(current - last)).toBeLessThan(0.012);
      expect(current).toBeLessThanOrEqual(last + 1e-6);
      last = current;
    }
  }
  expect(height(door, 3.56)).toBe(46.5);
  expect(height(1.511, 4.667)).toBeGreaterThan(46.65);
  for (const [u, d] of [[-11, 0], [8, 1.76], [-2, 8.22], [3, -3.64]])
    expect(height(u, d, 43.02)).toBe(43.02);
});

it('keeps the pavement and both routes to the door open and respects the retaining walls', () => {
  const nav = playableGrid();
  for (const d of [7.89, 8.32, 8.86]) {
    const start = at(-14.79, d), end = at(13.33, d);
    expect(clearPath(nav, start, end, 0.03), String(d)).toBe(true);
    expect(clearPath(nav, end, start, 0.03)).toBe(true);
  }
  const { door, front, steps } = bandagisterie;
  for (const u of [door, 1.492]) {
    expect(clearPath(nav, at(u, 8.156), at(u, 1.32), 0.03)).toBe(true);
    expect(clearPath(nav, at(u, 1.32), at(door, 1.32), 0.03)).toBe(true);
  }
  expect(clearPath(nav, at(door, 1.32), at(door, front + 0.73), 0.03)).toBe(true);
  for (const [u, d] of [[door, front], [steps[0], 2.9], [7.27, 5.617], [-7.43, 2.32], [1.73, 0.01]])
    expect(nav.positionOpen(at(u, d)), String(u)).toBe(false);
});
