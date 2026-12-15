import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { clearPath } from '../../../shared/game.ts';
import { canalAngle, quay, quayPromenade, warehousePoint, warehouseYaw } from '../../../shared/vaartkom.ts';
import { Path, type StreetRoute } from '../../../web/src/game/routes.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
it('keeps the café stairs, four shop doors and first floor windows in the two harbour meshes', async () => {
  const data = Uint8Array.from(readFileSync(dir + 'Haven.glb'));
  const { scene } = await new GLTFLoader().parseAsync(data.buffer, '');
  const material = new MeshBasicMaterial({ side: DoubleSide });
  const wall = (name: string) => {
    const mesh = scene.getObjectByName(name) as Mesh;
    mesh.material = material;
    return (u: number, y: number) =>
      new Raycaster(new Vector3(u, y, 2.45), new Vector3(0, 0, -1)).intersectObject(mesh)[0].point.z;
  };
  const cafe = wall('H_Entrepot');
  for (const x of [-1.29, 3.08]) {
    for (const [i, h] of [0.5, 0.65, 0.8, 0.91].entries()) expect(cafe(x - 0.08, h)).toBeCloseTo(1.891 - 0.334 * i, 3);
    for (const dx of [-0.124, 0.124]) expect(cafe(x + dx, 2.1)).toBeCloseTo(0.619, 3);
  }
  expect(cafe(7.45, 2)).toBeCloseTo(0.672, 3);
  const north = wall('H_Noord');
  // Bench, casements and handles below the pale blinds at HOP.
  expect(north(-88.431, 1.079)).toBeCloseTo(-17.4895, 3);
  expect(north(-88.43, 7.23)).toBeCloseTo(-18.11, 3);
  for (const dx of [-0.361, 0.361]) expect(north(-82.19 + dx, 1.81)).toBeCloseTo(-17.897, 3);
  // Double-leaf doors and the free-standing brick piers at 5 and 17A.
  for (const s of [-1, 1]) {
    expect(north(-14.516 + s * 0.51, 1.482)).toBeCloseTo(-16.202, 3);
    expect(north(-14.516 + s * 0.51, 1.11)).toBeCloseTo(-16.425, 3);
    expect(north(22.594 + s * 0.51, 2.272)).toBeCloseTo(-16.201, 3);
    expect(north(22.594 + s * 0.51, 2.472)).toBeCloseTo(-16.404, 3);
    expect(north(68.58 + s * 0.113, 1.23)).toBeCloseTo(-15.782, 3);
    expect(north(68.58 + s * 0.39, 1.21)).toBeCloseTo(-16.007, 3);
  }
  expect(north(-18.335, 3)).toBeCloseTo(-14.8585, 3);
  expect(north(-20.97, 5.19)).toBeCloseTo(-15.212, 3);
  expect(north(20.356, 3.9)).toBeCloseTo(-14.8385, 3);
  expect(north(64.673, 2.52)).toBeCloseTo(-15.9695, 3);
  expect(north(64.673, 1.83)).toBeCloseTo(-16.007, 3);
  expect(north(68.16, 4.93)).toBeCloseTo(-15.91, 3);
  material.dispose();
});

it('leaves room to pass the terraces and reach each door from either side', () => {
  const nav = playableGrid();
  for (const [at, start, end, door, lane, stop] of [
    [warehousePoint, -9.63, 11.63, 3.08, 8.9, 2.98],
    [quay, -93.57, -75.53, -82.19, -11.08, -17.08],
    [quay, -26.79, -9.87, -14.51, -10.97, -15.47],
    [quay, 8.72, 29.74, 22.56, -10.81, -15.44],
    [quay, 58.29, 74.63, 68.6, -10.51, -15.01],
  ] as const) {
    for (let i = -8; i <= 8; i++) {
      const offset = i * 0.1;
      expect(clearPath(nav, at(start, lane + offset), at(end, lane + offset))).toBe(true);
      expect(clearPath(nav, at(door + offset, lane), at(door + offset, stop))).toBe(true);
    }
  }
  for (const u of [-4.83, -1.27, 7.22]) expect(nav.positionOpen(warehousePoint(u, 4.24))).toBe(false);
  for (const u of [14.685, 18.775, 25.049]) expect(nav.positionOpen(quay(u, -13.303))).toBe(false);
  for (const u of [-88.431, -85.869, -79.986]) expect(nav.positionOpen(quay(u, -17.681))).toBe(false);
});

it('keeps both directions of passing cyclists outside the parasols, chairs and piers', () => {
  const streets: StreetRoute[] = JSON.parse(gunzipSync(readFileSync(dir + 'streets.json.gz')).toString());
  const route = streets.find(([mode, , name]) => mode === 'plaza' && name === 'Vaartkom')!;
  const path = new Path(quayPromenade(route[3]));
  const nav = playableGrid();
  const start = path.nearest(quay(48, -12.7)).at;
  const end = path.nearest(quay(-40, -12.85)).at;
  expect(end - start).toBeGreaterThan(88);
  // Both 1.97 m lanes, with a little room for yielding.
  for (let side = -2.2; side <= 2.2; side += 0.2) {
    for (let s = start; s < end; s += 0.15) {
      const p = path.at(s, side);
      if (!nav.positionOpen(p)) throw new Error(JSON.stringify(p));
    }
  }
});

it('fits all five shop reservations and keeps the paving decoration out of the doorway', async () => {
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    const along = shops.filter(([, street]) => street === 'Vaartkom');
    expect(along.some(([name]) => name === 'Nagelmackers')).toBe(false);
    for (const [name, point, yaw, width] of [
      ['Entrepot', warehousePoint(0.895, 0.53), warehouseYaw, 17.48],
      ['HOP Gastrobar', quay(-84.55, -18.132), -canalAngle, 11.99],
      ['Uniglobe Axon Travel', quay(-18.335, -16.451), -canalAngle, 12.73],
      ['Noordoever', quay(20.356, -16.43), -canalAngle, 13.43],
      ['UNIZO', quay(67.142, -16.033), -canalAngle, 11.345],
    ] as const) {
      const sites = along.filter(([n]) => n === name);
      expect(sites).toHaveLength(1);
      expect(sites[0].slice(3)).toEqual([point.x, point.z, yaw, width]);
      expect(hasDisplay(point.x, point.z)).toBe(true);
    }
    const p = quay(22.16, -16.22);
    expect(hasDisplay(p.x, p.z)).toBe(true);
    const old = quay(54.98, -16.59);
    expect(hasDisplay(old.x, old.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});
