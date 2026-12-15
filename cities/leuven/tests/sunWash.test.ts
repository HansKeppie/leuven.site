import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, sunWash, sunWashLocal } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const at = (u: number, d: number) => frontPoint(sunWash, u, d);
const { arch, front, door, gallery, north, south, x, z, yaw, file } = sunWash;
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('puts the Slachthuislaan address in the arch and the laundry point behind its glass', async () => {
  const address = sunWashLocal(toX(4.69049059578), toZ(50.87415508897));
  expect(Math.abs(address.u - arch)).toBeLessThan(2.26);
  expect(address.v).toBeCloseTo(4.56, 2);
  const laundry = sunWashLocal(toX(4.6903277), toZ(50.8742120));
  expect(laundry.v).toBeCloseTo(door, 1);
  expect(laundry.u - front).toBeCloseTo(4.22, 2);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Slachthuislaan')).toEqual([
      ['Sun Wash center', 'Slachthuislaan', 'laundry', x, z, yaw, 8.8],
    ]);
    for (const [u, d] of [[front, door], [-15.46, door], [north, gallery], [south, gallery],
      [arch, 4.93], [arch, -20.29], [-1, 0], [-43, 0]]) {
      const p = at(u, d);
      expect(hasDisplay(p.x, p.z)).toBe(true);
    }
    const p = at(north + 8.3, gallery);
    expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('leaves both covered routes clear and the machines visible through the glazed shopfront', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [50.78, 14.676, 49.288], tolerance: 0.02,
    parts: {
      SunWash_Arcade: 1, SunWash_Bollards: 1, SunWash_Door: 1, SunWash_Gallery: 1, SunWash_Gateway: 1,
      SunWash_Glass: 1, SunWash_Hall_Led: 1, SunWash_Led: 1, SunWash_Lobby_Screen: 1, SunWash_Machines: 1,
      SunWash_Passage: 1, SunWash_Paving: 1, SunWash_Privet: 1, SunWash_Screen: 1, SunWash_Trusses: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  const hit = (u: number, h: number, d: number, a: number, b: number, c: number) =>
    new Raycaster(new Vector3(u, h, d), new Vector3(a, b, c)).intersectObject(scene);
  for (const offset of [-0.3, 0, 0.3]) {
    const hall = hit(arch + offset, 1.62, 19, 0, 0, -1)[0];
    expect(hall.object.name).toBe('SunWash_Gallery');
    expect(hall.distance).toBeGreaterThan(50);
    expect(hit(north + 4, 1.8, gallery + offset * 2.5, -1, 0, 0)).toHaveLength(0);
  }
  expect(hit(arch + 1.5, 1.4, gallery + 2, 0, 1, 0)[0].object.name).toBe('SunWash_Screen');
  for (const d of [-9.37, -8.13, -6.79]) {
    const pane = hit(-20.1, 1.7, d, 1, 0, 0);
    expect(pane[0].object.name).toBe('SunWash_Lobby_Screen');
    expect(pane[0].point.x).toBeCloseTo(front - 0.04, 1);
    expect(pane.find((p) => p.object.name !== 'SunWash_Lobby_Screen')?.object.name).toBe('SunWash_Machines');
    expect(hit(-20.1, 2.966, d, 1, 0, 0)[0].object.name).toBe('SunWash_Led');
  }
});

it('removes the old wall behind the glass but keeps the upper flats when the model loads', async () => {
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
    const ground = visit.shop.position.y = 23.868;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 3);
    const cut = (u: number, h: number, d: number) => {
      const p = at(u, d);
      for (let i = old; i < uRoomCount.value; i++) {
        const f = uRooms.value[i], s = uRoomSize.value[i];
        const dx = p.x - f.x, dz = p.z - f.y;
        const depth = dx * f.z + dz * f.w;
        if (ground + h > s.y && ground + h < s.z && depth < 0.44 && depth > -s.w &&
            Math.abs(dx * f.w - dz * f.z) < s.x) return true;
      }
      return false;
    };
    expect(cut(arch, 2, 5.03)).toBe(true);
    expect(cut(-15.43, 1.7, door)).toBe(true);
    expect(cut(-15.43, 5, door)).toBe(false);
    expect(cut(arch, 9.45, gallery)).toBe(true);
    expect(cut(north + 1, 2.3, gallery)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('connects both public paths and both approaches to the closed door without crossing the fixtures', () => {
  const nav = playableGrid();
  const route = [at(4, 7), at(0, 4), at(-8, 4), at(-11, 7), at(-11, 19), at(arch, 19), at(arch, 14),
    at(arch, 7), at(arch, -1.32), at(arch - 1.41, door), at(front - 1.05, door), at(arch, -13.1),
    at(arch, gallery), at(-6.31, gallery), at(7.84, gallery), at(arch, gallery), at(arch, -13.53),
    at(front - 1.05, door), at(arch, 0), at(arch, 13)];
  for (const [i, p] of route.entries()) {
    expect(nav.positionOpen(p)).toBe(true);
    if (i) expect(clearPath(nav, route[i - 1], p)).toBe(true);
  }
  expect(clearPath(nav, at(south - 2, gallery), at(north + 1, gallery))).toBe(true);
  for (const [u, d] of [[front, door], [arch - 2.5, -10], [arch + 1.01, 16.97], [arch - 2.21, 7.24],
    [arch + 7.59, -21.043], [north, gallery + 1.44], [south, gallery - 4.18], [arch + 1.16, -20.64]])
    expect(nav.positionOpen(at(u, d))).toBe(false);
});
