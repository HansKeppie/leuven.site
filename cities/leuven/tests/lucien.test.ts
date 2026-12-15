import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { fittedFrontSteps, frontPoint, lucien, minnepoort, minnepoortSteps } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const at = (u: number, d: number) => frontPoint(lucien, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + lucien.file + '.glb')).buffer, '');

it('indexes three connected walls of Lucien King and keeps the separate Diestsevest shop', async () => {
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Werkhuizenstraat')).toEqual([
      ['Fietsen Lucien (King)', 'Werkhuizenstraat', 'bicycle', lucien.x, lucien.z, lucien.yaw, 8.8],
    ]);
    expect(shops.some(([name, street]) => name === 'Lucien' && street === 'Diestsevest')).toBe(true);
    const covered = (u: number, d: number) => {
      const { x, z } = at(u, d);
      return hasDisplay(x, z);
    };
    expect(covered(11.71, 0)).toBe(true);
    expect(covered(-4.84, -2.31)).toBe(true);
    expect(covered(3.82, -17.87)).toBe(true);
    expect(covered(21.54, 0)).toBe(false);
    expect(covered(21.54, -17.68)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('locates the round sign under the canopy and both glass entrances around the bicycle racks', async () => {
  const corner = at(lucien.left, 0), square = at(-4.9, -17.99);
  expect(Math.hypot(corner.x - 1382.375, corner.z + 430.8125)).toBeLessThan(0.02);
  expect(Math.hypot(square.x - 1400.1875, square.z + 433.25)).toBeLessThan(0.02);
  const { scene } = await model();
  checkBlender(scene, {
    metres: [28.158, 16.001, 28.179], tolerance: 0.02,
    parts: {
      LucienKing_Steps: 1, LucienKing_Plaza: 1, LucienKing_Shell: 1, LucienKing_Panels: 1,
      LucienKing_Glass: 1, LucienKing_Balconies: 1, LucienKing_Showroom: 1, LucienKing_Bicycles: 1,
      LucienKing_Screen: 1, LucienKing_Letters: 1, LucienKing_Frames: 1, LucienKing_Led: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  const north = (z: number, y: number) =>
    new Raycaster(new Vector3(-6.34, y, z), new Vector3(1, 0, 0)).intersectObject(scene);
  const east = (x: number, y: number) =>
    new Raycaster(new Vector3(x, y, -20.12), new Vector3(0, 0, 1)).intersectObject(scene);
  expect(north(lucien.door, 2.34)[0].object.name).toBe('LucienKing_Frames');
  expect(north(lucien.door - 0.47, 2.34)[0].object.name).toBe('LucienKing_Screen');
  expect(east(lucien.plazaDoor, 2.34)[0].object.name).toBe('LucienKing_Frames');
  expect(east(lucien.plazaDoor + 0.47, 2.34)[0].object.name).toBe('LucienKing_Screen');
  expect(east(-8.79, 4.331)[0].object.name).toBe('LucienKing_Letters');
  for (const y of [0.684 + 0.337, 2.018 + 0.337]) {
    const hits = north(-12.56 + 0.517 + (y < 2 ? 0.158 : 0), y);
    expect(hits.some(({ object }) => object.name === 'LucienKing_Bicycles')).toBe(true);
  }
});

it('opens the city tile only under the canopy while the shop is loaded', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model());
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  try {
    const visit = fittedDisplay(lucien.file, openings);
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visit.shop.position.y = lucien.base;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const f = uRooms.value[old], dims = uRoomSize.value[old];
    const inside = (u: number, d: number, y: number) => {
      const p = at(u, d), dx = p.x - f.x, dz = p.z - f.y;
      const depth = dx * f.z + dz * f.w;
      return y > dims.y && y < dims.z && depth > -dims.w && depth < 0.44 &&
        Math.abs(dx * f.w - dz * f.z) < dims.x;
    };
    expect(inside(-4.9, -17.99, 31.7)).toBe(true);
    expect(inside(2.21, 0.05, 29.45)).toBe(true);
    expect(inside(4.14, -17.83, 31.16)).toBe(true);
    expect(inside(15.6, -8.97, 30.1)).toBe(false);
    expect(inside(2.71, -9.74, 34.43)).toBe(false);
    visit.dispose();
    expect(openings.size).toBe(0);
  } finally {
    load.mockRestore();
    uRoomCount.value = old;
  }
});

it('matches the five treads, ramp and square approach to the floor of the showroom', async () => {
  const { scene } = await model();
  scene.updateMatrixWorld(true);
  const above = (u: number, d: number) => {
    const { x, z } = at(u, d);
    const floor = new Raycaster(new Vector3(u, 1, d), new Vector3(0, -1, 0)).intersectObject(scene)[0];
    expect(fittedFrontSteps(x, z)).toBeCloseTo(lucien.base + floor.point.y, 2);
  };
  for (const d of [-17.2, -11.42, -6.79, -4.13, -2.16]) above(-6.23, d);
  for (let i = 0; i < 5; i++) above(-8.715 + 0.35 * i, lucien.door);
  for (const d of [-19.68, -21.2, -24.67]) above(lucien.plazaDoor, d);
  const street = at(-9.19, lucien.door);
  expect(fittedFrontSteps(street.x, street.z)).toBeUndefined();
  const edge = at(lucien.plazaDoor, -26.28);
  expect(fittedFrontSteps(edge.x, edge.z, 28.83)).toBe(28.83);
  const old = frontPoint(minnepoort, minnepoort.right + 2.71, -minnepoort.door);
  expect(fittedFrontSteps(old.x, old.z)).toBeCloseTo(minnepoortSteps(old.x, old.z)!, 4);
});

it('passes both streets and reaches both doors without walking through a railing', () => {
  const nav = playableGrid();
  const path = [at(15, 2.88), at(-9.85, 2.88), at(-10.45, -2.16), at(-6.23, -2.16),
    at(-6.23, -18.93), at(-6.57, -22.88), at(3.82, -28.15), at(3.82, -19.68)];
  for (let i = 1; i < path.length; i++) {
    expect(clearPath(nav, path[i - 1], path[i])).toBe(true);
    expect(clearPath(nav, path[i], path[i - 1])).toBe(true);
  }
  for (const p of [at(7.5, 1.53), at(-7.12, -9.4), at(-7.6, -4.03), at(-6.23, 0.17)]) {
    expect(nav.positionOpen(p)).toBe(false);
  }
});
