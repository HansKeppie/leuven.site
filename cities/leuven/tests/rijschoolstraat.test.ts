import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import {
  frontPoint as front, galerieLouisPierre as l, hermansLocal, louisPierreSide as v,
  tweebronnen as t, tweebronnenRecesses,
} from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender, type BlenderSpec } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = (file: string) => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('locates number 2 on both streets and replaces the former art window on the library wall', async () => {
  const corner = hermansLocal(l)(toX(4.7025152740196834), toZ(50.880771256105092));
  expect(corner.u).toBeCloseTo(-2.25, 3);
  expect(corner.v).toBeCloseTo(-4.555, 3);
  const library = hermansLocal(t)(toX(4.703607296137642), toZ(50.880791242278555));
  expect(library.v).toBeCloseTo(-50.39, 3);
  for (const [site, u, d, x, z] of [
    [v, v.right, 0, 140.8125, -99.625],
    [v, v.left, 0, 132.75, -106.6875],
    [l, l.right, 0, 132.75, -106.6875],
    [l, l.left, 0, 144.4375, -115.9375],
    [l, l.garden, -0.111, 160, -128.125],
    [t, t.right, 0, 160, -128.125],
    [t, t.left, 0, 192.25, -153.625],
  ] as const) {
    const p = front(site, u, d);
    expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(0.023);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    const street = shops.filter(([, name]) => name === 'Rijschoolstraat');
    expect(street).toHaveLength(2);
    expect(street).toContainEqual(['Galerie Louis-Pierre', 'Rijschoolstraat', 'antiques', l.x, l.z, l.yaw, l.right - l.left]);
    expect(street).toContainEqual(['De Bib Leuven Tweebronnen', 'Rijschoolstraat', 'library', t.x, t.z, t.yaw, t.right - t.left]);
    for (const [site, from] of [[l, l.garden], [v, v.left], [t, t.left]] as const) {
      for (let u = from; u < site.right; u += 0.65) {
        const p = front(site, u, 0.095);
        expect(hasDisplay(p.x, p.z)).toBe(true);
      }
    }
    for (const p of [front(l, l.door, 1.33), front(t, t.door, 1.28), front(t, t.left - 1.44, 0)])
      expect(hasDisplay(p.x, p.z)).toBe(false);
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

it('keeps the balcony over the inset door and the brick return clear of both rows of windows', async () => {
  const hit = await inspect(l.file, {
    metres: [35.211, 16.843, 12.149], tolerance: 0.02,
    parts: {
      LouisPierre_Brick: 1, LouisPierre_Door: 1, LouisPierre_Iron: 1, LouisPierre_ShopGlass: 1,
      LouisPierre_Sills: 1, LouisPierre_Roof: 1, LouisPierre_Gate: 1, LouisPierre_Ivy: 1,
    },
  });
  expect(hit(l.door, 1.53).object.name).toBe('LouisPierre_Door');
  expect(hit(l.door, 3.83).distance).toBeCloseTo(3.217, 2);
  expect(hit(l.door, 4.79).object.name).toBe('LouisPierre_Iron');
  for (const u of [-4.036, -1.272, 1.482, 4.259]) {
    expect(hit(u, 2.1).object.name).toBe('LouisPierre_ShopGlass');
    expect(hit(u, 10.72).object.name).toBe('LouisPierre_ShopGlass');
  }
  for (const u of [-3.984, -1.345, 1.286, 3.911]) {
    const p = front(v, u, 3);
    const a = hermansLocal(l)(p.x, p.z), yaw = v.yaw - l.yaw;
    expect(hit(a.u, 2.4, a.v, -Math.sin(yaw), 0, -Math.cos(yaw)).object.name).toBe('LouisPierre_ShopGlass');
    expect(hit(a.u, 0.4, a.v, -Math.sin(yaw), 0, -Math.cos(yaw)).object.name).toBe('LouisPierre_Sills');
  }
  expect(hit(1, 17, -2.015, 0, -1, 0).object.name).toBe('LouisPierre_Roof');
  expect(hit(-9.019, 8.117).object.name).toBe('LouisPierre_Ivy');
  expect(hit(-10.095, 8.091).distance).toBeLessThan(5.34);
  expect(hit(l.gate, 1.55).distance).toBeCloseTo(3.126, 2);
});

it('separates the recessed library entrance, two end gates and six low windows', async () => {
  const hit = await inspect(t.file, {
    metres: [41.297, 13.736, 8.014], tolerance: 0.02,
    parts: {
      Tweebronnen_ShopGlass: 1, Tweebronnen_Canopy: 1, Tweebronnen_Tiles: 1, Tweebronnen_Gates: 1,
      Tweebronnen_Screen: 1, Tweebronnen_Workshops: 1, Tweebronnen_Granite: 1, Tweebronnen_Banners: 1,
    },
  });
  for (const u of [-4.702, -0.257, 4.188, 12.672, 17.117, 21.562])
    expect(hit(u, 1.554).object.name).toBe('Tweebronnen_ShopGlass');
  expect(hit(t.door, 3.14).distance).toBeCloseTo(1.406, 2);
  expect(hit(t.door, 2.57).object.name).toBe('Tweebronnen_Canopy');
  expect(hit(t.door, 1.39).distance).toBeCloseTo(5.182, 2);
  expect(hit(7.115, 1.559).distance).toBeCloseTo(2.648, 2);
  expect(hit(t.garage + 0.1, 1.17).distance).toBeCloseTo(3.126, 2);
  expect(hit(t.passage, 1.339).distance).toBeCloseTo(8.477, 2);
  expect(hit(8.571, 7.158).distance).toBeCloseTo(5.777, 2);
  expect(hit(17.58, 8.318).object.name).toBe('Tweebronnen_Banners');
});

it('hides the old walls only after the two exteriors have loaded', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const [gallery, library] = await Promise.all([model(l.file), model(t.file)]);
  const loader = vi.spyOn(assets, 'modelFile').mockResolvedValueOnce(gallery).mockResolvedValueOnce(library);
  const openings = new Set<() => void>();
  const displays = [l, t].map(({ file }) => fittedDisplay(file, openings));
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    for (const display of displays) display.shop.position.y = 21.3;
    uRoomCount.value = 0;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(3);
    const hidden = ({ x, z }: ReturnType<typeof front>) => {
      for (let i = 0; i < uRoomCount.value; i++) {
        const a = uRooms.value[i], b = uRoomSize.value[i];
        const u = (x - a.x) * a.w - (z - a.y) * a.z;
        const d = (x - a.x) * a.z + (z - a.y) * a.w;
        if (d < 0.44 && d > -b.w && Math.abs(u) < b.x) return true;
      }
      return false;
    };
    for (const site of [l, v, t]) {
      for (const u of [site.left, 0, site.right]) expect(hidden(front(site, u, -0.02))).toBe(true);
    }
    for (const { u, d } of tweebronnenRecesses) expect(hidden(front(t, u, d))).toBe(true);
    expect(hidden(front(l, -10.843, -2.35))).toBe(true);
    for (const p of [front(v, v.right + 0.43, 0), front(t, t.left - 0.33, 0),
      front(l, l.gate, 0), front(t, t.passage, -6.003)]) expect(hidden(p)).toBe(false);
  } finally {
    for (const display of displays) display.dispose();
    loader.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('rounds the corner, walks the pavement both ways and reaches the doorways without crossing a wall', () => {
  const nav = playableGrid();
  function walk(route: ReturnType<typeof front>[]) {
    for (const [i, p] of route.entries()) {
      expect(nav.positionOpen(p)).toBe(true);
      if (i) expect(clearPath(nav, route[i - 1], p, 0.04)).toBe(true);
    }
  }
  walk([
    front(v, 6.98, 3.951), front(v, 1.371, 4.116), front(v, -0.274, 4.519),
    front(v, -3.297, 4.349), front(v, -6.737, 4.164), front(l, 10.29, 5.286),
    front(l, 5.687, 5.349), front(l, 1.71, 5.558), front(l, 0.138, 6.233),
    front(l, -3.155, 5.195), front(l, -6.67, 4.77), front(l, -7.976, 4.231),
    front(l, -10.93, 4.44), front(l, -8.092, 2.117), front(l, -6.861, 1.991),
    front(l, -4.16, 1.954), front(l, 1.723, 1.933), front(l, 4.68, 1.942),
    front(l, 5.952, 3.195), front(l, -8.763, 2.846), front(l, -14.729, 4.951),
    front(l, -20.09, 4.915), front(l, -24.473, 4.445), front(t, 31.975, 4.577),
    front(t, 27.614, 4.052), front(t, 23.238, 5.256), front(t, 17.395, 5.959),
    front(t, 13.834, 5.487), front(t, 10.941, 5.183), front(t, 8.493, 5.666),
    front(t, 7.381, 6.358), front(t, 4.43, 4.846), front(t, 0.11, 4.918),
    front(t, -4.86, 5.442), front(t, -8.694, 5.458), front(t, -11.82, 5.247),
    front(t, -14.293, 4.967), front(t, -7.919, 2.386), front(t, -0.643, 2.156),
    front(t, 4.382, 2.35), front(t, 8.265, 1.983), front(t, 13.781, 2.065),
    front(t, 20.479, 2.142), front(t, 27.1, 1.852), front(l, -25.597, 2.215),
    front(l, -18.305, 2.333), front(l, -12.595, 2.455), front(l, -6.962, 2.109),
  ]);
  walk([front(l, l.door, 1.98), front(l, l.door, 0.723)]);
  for (const { u, d } of tweebronnenRecesses)
    walk([front(t, u, 1.98), front(t, u, d + 0.804)]);
  for (const [site, start] of [[l, l.garden], [v, v.left], [t, t.left]] as const) {
    for (let k = 0; k <= 25; k++) {
      const d = 1.18 + k * 0.03;
      walk([front(site, start, d), front(site, site.right, d)]);
    }
  }
  for (const p of [front(l, l.door, 0.29), front(l, -4.033, 0.088), front(l, l.gate, -0.09),
    front(l, 5.313, 0.469), front(v, -1.32, 0), front(t, t.door, -2.251), front(t, t.garage, 0),
    front(t, 7.116, 0.194), front(t, 10.926, 0.23), front(t, t.passage, -5.482), front(t, 29.347, 0.519)])
    expect(nav.positionOpen(p)).toBe(false);
});
