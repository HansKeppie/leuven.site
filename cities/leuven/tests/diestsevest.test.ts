import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import {
  frontPoint as front, hermansLocal, lucien, lucienVest as r, midas as p,
} from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender, type BlenderSpec } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = (file: string) => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('keeps the two Leuven bicycle shops separate and follows the turn to Midas', async () => {
  const bike = hermansLocal(r)(toX(4.711436953088017), toZ(50.885193146666985));
  const garage = hermansLocal(p)(toX(4.711532915607884), toZ(50.88508166566896));
  expect(bike.u).toBeCloseTo(-2.619, 3);
  expect(bike.v).toBeCloseTo(-23.699, 3);
  expect(garage.u).toBeCloseTo(2.004, 3);
  expect(garage.v).toBeCloseTo(-22.383, 3);
  for (const [site, u, x, z] of [
    [r, r.left, 746.8125, -591.875], [r, r.right, 754.8125, -579.125],
    [p, p.left, 754.8125, -579.125], [p, 0.6, 757.8125, -575.1875],
    [p, p.right, 760.0625, -572.1875],
  ] as const) {
    const pt = front(site, u, 0);
    expect(Math.hypot(pt.x - x, pt.z - z)).toBeLessThan(0.038);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    const street = shops.filter(([, name]) => name === 'Diestsevest');
    expect(street).toHaveLength(2);
    expect(street).toContainEqual(['Lucien', 'Diestsevest', 'bicycle', r.x, r.z, r.yaw, r.right - r.left]);
    expect(street).toContainEqual(['Midas', 'Diestsevest', 'car_repair', p.x, p.z, p.yaw, p.right - p.left]);
    expect(shops.filter(([name]) => name.includes('Lucien'))).toHaveLength(2);
    expect(shops).toContainEqual(['Fietsen Lucien (King)', 'Werkhuizenstraat', 'bicycle', lucien.x, lucien.z, lucien.yaw, 8.8]);
    for (const site of [r, p]) {
      for (let u = site.left; u <= site.right; u += 0.411) {
        const pt = front(site, u, 0.092);
        expect(hasDisplay(pt.x, pt.z)).toBe(true);
      }
    }
    for (const pt of [front(r, r.door, 1.33), front(p, p.door, 1.28), front(p, p.right + 1.44, 0)])
      expect(hasDisplay(pt.x, pt.z)).toBe(false);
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

it('locates both rows of glass, the barred stair and the bikes on either side of the open threshold', async () => {
  const hit = await inspect(r.file, {
    metres: [15.521, 15.748, 6.94], tolerance: 0.016,
    parts: {
      LucienVest_Lime: 1, LucienVest_Attic: 1, LucienVest_Stair: 1, LucienVest_Glass: 1,
      LucienVest_Forecourt: 1, LucienVest_Letters: 1, LucienVest_Flags: 1, LucienVest_Bikes: 1,
      LucienVest_Showroom: 1, LucienVest_Screen: 1,
    },
  });
  expect(hit(-6.548, 1.66).object.name).toBe('LucienVest_Stair');
  expect(hit(r.door, 1.49).distance).toBeCloseTo(7.163, 2);
  expect(hit(6.682, 4.117).object.name).toBe('LucienVest_Letters');
  expect(hit(-2.526, 1.569).object.name).toBe('LucienVest_Flags');
  for (const u of [0.774, 4.473]) expect(hit(u, 0.812).object.name).toBe('LucienVest_Bikes');
  for (const u of [-5.934, -2.239, 1.456, 5.151]) {
    expect(hit(u + 0.32, 7.893).object.name).toBe('LucienVest_Glass');
    expect(hit(u + 0.32, 11.183).object.name).toBe('LucienVest_Glass');
  }
});

it('fits the key, service counter and open garage within 86', async () => {
  const hit = await inspect(p.file, {
    metres: [9.245, 7.274, 8.673], tolerance: 0.016,
    parts: {
      Midas_Panels: 1, Midas_Office: 1, Midas_ShopGlass: 1, Midas_Cabinet: 1,
      Midas_Key: 1, Midas_Workshop: 1, Midas_Car: 1,
    },
  });
  expect(hit(-2.192, 4.967).object.name).toBe('Midas_Key');
  expect(hit(4.163, 4.918).distance).toBeCloseTo(2.031, 2);
  expect(hit(-2.481, 1.079).object.name).toBe('Midas_Cabinet');
  expect(hit(-3.321, 1.757).object.name).toBe('Midas_ShopGlass');
  expect(hit(-3.451, 1.78, -0.108).object.name).toBe('Midas_Office');
  expect(hit(p.door, 0.681).distance).toBeCloseTo(5.198, 2);
  expect(hit(3.329, 1.426).object.name).toBe('Midas_Workshop');
});

it('hides the old walls only after the two exteriors have loaded', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const [cycle, garage] = await Promise.all([model(r.file), model(p.file)]);
  const loader = vi.spyOn(assets, 'modelFile').mockResolvedValueOnce(cycle).mockResolvedValueOnce(garage);
  const openings = new Set<() => void>();
  const displays = [r, p].map(({ file }) => fittedDisplay(file, openings));
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    for (const display of displays) display.shop.position.y = 21.4;
    uRoomCount.value = 0;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(2);
    const hidden = ({ x, z }: ReturnType<typeof front>) => {
      for (let i = 0; i < uRoomCount.value; i++) {
        const a = uRooms.value[i], b = uRoomSize.value[i];
        const u = (x - a.x) * a.w - (z - a.y) * a.z;
        const d = (x - a.x) * a.z + (z - a.y) * a.w;
        if (d < 0.44 && d > -b.w && Math.abs(u) < b.x) return true;
      }
      return false;
    };
    for (const site of [r, p]) {
      for (const u of [site.left, 0, site.right]) {
        expect(hidden(front(site, u, -0.02))).toBe(true);
        expect(hidden(front(site, u, site.recess))).toBe(true);
      }
    }
    for (const site of [r, p]) expect(hidden(front(site, 0, -site.depth - 0.11))).toBe(false);
    expect(hidden(front(r, r.left - 0.893, 0))).toBe(false);
    expect(hidden(front(p, p.right + 0.834, 0))).toBe(false);
  } finally {
    for (const display of displays) display.dispose();
    loader.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('walks both ways past the cabinet and reaches the showroom glass and workshop bumper', () => {
  const nav = playableGrid();
  function walk(route: ReturnType<typeof front>[]) {
    for (const [i, pt] of route.entries()) {
      expect(nav.positionOpen(pt)).toBe(true);
      if (i) expect(clearPath(nav, route[i - 1], pt, 0.035)).toBe(true);
    }
  }
  walk([
    front(r, -13.326, 4.827), front(r, -9.701, 5.06), front(r, -6.761, 5.892),
    front(r, -4.621, 4.923), front(r, -2.211, 5.633), front(r, 0.355, 6.273),
    front(r, 2.46, 5.797), front(r, 4.053, 5.836), front(r, 5.947, 5.457),
    front(p, -3.761, 4.731), front(p, -0.15, 5.165), front(p, 1.717, 5.321),
    front(p, 4.126, 4.824), front(p, 6.842, 5.05), front(p, 10.331, 4.872),
    front(p, 6.128, 2.973), front(p, 2.377, 2.493), front(p, -1.217, 2.67),
    front(p, -2.693, 2.812), front(r, 7.479, 2.579), front(r, 5.148, 2.716),
    front(r, 2.56, 2.711), front(r, 0.189, 2.501), front(r, -3.04, 2.679),
    front(r, -6.451, 2.364), front(r, -10.124, 3.719),
  ]);
  walk([front(r, -6.548, 2.364), front(r, -6.548, 1.061)]);
  walk([front(r, 2.56, 2.711), front(r, r.door, r.recess + 0.884)]);
  walk([front(p, 2.377, 2.493), front(p, p.door, p.recess + 0.884)]);
  walk([front(r, -10.124, 3.719), front(r, -10.124, -5.417)]);
  walk([front(p, 6.842, 3.831), front(p, 6.842, -7.65)]);
  for (const [site, u, length] of [[r, -8.187, 5.48], [p, 4.741, 7.63]] as const) {
    for (let d = 0.45; d < length; d += 0.21) expect(nav.positionOpen(front(site, u, -d))).toBe(false);
  }
  for (const site of [r, p]) {
    expect(nav.positionOpen(front(site, site.door, site.recess))).toBe(false);
    for (let k = 0; k < 25; k++) {
      const d = 1.23 + k * 0.04;
      walk([front(site, site.left, d), front(site, site.right, d)]);
    }
  }
  for (const pt of [front(r, -6.548, 0), front(r, -2.526, 0.451), front(r, 6.212, 0.451),
    front(r, 0.655, -1.751), front(r, 4.65, -1.81), front(p, -2.37, 0.586), front(p, 3.329, -0.812)])
    expect(nav.positionOpen(pt)).toBe(false);
});
