import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import {
  frontPoint as front, hermansLocal, orientHerent as r, mesAmis as p,
} from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender, type BlenderSpec } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = (file: string) => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('keeps both address points in the right buildings and retires the plumbing shop', async () => {
  const cafe = hermansLocal(r)(toX(4.646691697020907), toZ(50.89148184379312));
  const shop = hermansLocal(p)(toX(4.647551734959603), toZ(50.89134037288319));
  expect(cafe.u).toBeCloseTo(2.581, 3);
  expect(cafe.v).toBeCloseTo(-7.447, 3);
  expect(shop.u).toBeCloseTo(1.075, 3);
  expect(shop.v).toBeCloseTo(-7.097, 3);
  for (const [site, u, d, x, z] of [
    [r, r.left, 0, -3798.6875, -1295.1875], [r, r.right, 0, -3776.5625, -1288.8125],
    [p, p.left, -2.5, -3750.0625, -1284.375], [p, p.start, -2.5, -3732.8125, -1280.5625],
    [p, p.start, 0, -3733.375, -1278.125], [p, p.right, 0, -3712.9375, -1273.5],
  ] as const) {
    const pt = front(site, u, d);
    expect(Math.hypot(pt.x - x, pt.z - z)).toBeLessThan(0.038);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    const street = shops.filter(([, name]) => name === 'Brusselsesteenweg');
    expect(street).toHaveLength(2);
    expect(street).toContainEqual(['Orient Herent', 'Brusselsesteenweg', 'restaurant', r.x, r.z, r.yaw, r.end - r.start]);
    expect(street).toContainEqual(['Close to your body by mes amis', 'Brusselsesteenweg', 'clothes',
      p.x, p.z, p.yaw, p.end - p.start]);
    for (const site of [r, p]) {
      for (let u = site.left; u <= site.right; u += 0.411) {
        const pt = front(site, u, 0.092);
        expect(hasDisplay(pt.x, pt.z)).toBe(true);
      }
      for (let i = 1; i < site.edge.length; i++) {
        const [u, d] = site.edge[i - 1], [x, z] = site.edge[i];
        for (let k = 0; k <= 10; k++) {
          const pt = front(site, u + (x - u) * k / 10, d + (z - d) * k / 10);
          expect(hasDisplay(pt.x, pt.z)).toBe(true);
        }
      }
    }
    for (const pt of [front(r, r.door, 1.33), front(p, p.door, 1.28), front(r, 18.2, -4.4)])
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

it('sets the dining windows back from the forecourt beneath a continuous fascia', async () => {
  const hit = await inspect(r.file, {
    metres: [26.26, 7.82, 17.34], tolerance: 0.016,
    parts: {
      OrientHerent_Limewash: 1, OrientHerent_Dining: 1, OrientHerent_Footway: 1,
      OrientHerent_Porch: 1, OrientHerent_Roof: 1, OrientHerent_House: 1, OrientHerent_Signs: 1,
    },
  });
  for (const u of [-2.526, 0.076, 2.45, r.door]) {
    expect(hit(u, 1.66).object.name).toMatch(/_ShopGlass$/);
    expect(hit(u, 1.66).distance).toBeCloseTo(3 - r.front, 2);
    expect(hit(u, 3.61).object.name).toBe('OrientHerent_Signs');
  }
  expect(hit(3.23, 5.161).object.name).toBe('OrientHerent_House');
  expect(hit(r.door, 1.66, -2.32).object.name).toBe('OrientHerent_Dining');
  // The pavement rises towards the side screen. Continue the raised
  // threshold through the window bay so the paving stays outside.
  expect(hit(9.1, 1, -2.43, 0, -1, 0).point.y).toBeCloseTo(0.248, 3);
});

it('steps the western gallery back and keeps the shop door visible through the driveway', async () => {
  const hit = await inspect(p.file, {
    metres: [39.667, 6.487, 28.17], tolerance: 0.016,
    parts: {
      MesAmis_Board: 1, MesAmis_Fence: 1, MesAmis_Flowers: 1, MesAmis_Door: 1,
      MesAmis_Racks: 1, MesAmis_Roof: 1, MesAmis_Gallery: 1, MesAmis_ShopGlass: 1, MesAmis_Topiary: 1,
    },
  });
  expect(hit(-12.192, 1.967).distance).toBeCloseTo(5.5, 2);
  expect(hit(0.88, 1.755).distance).toBeCloseTo(3, 2);
  expect(hit(p.door, 1.178, 13).object.name).toBe('MesAmis_Door');
  expect(hit(13.23, 1.681, 13).object.name).toBe('MesAmis_ShopGlass');
  expect(hit(11.96, 1.431, 12).object.name).toBe('MesAmis_Fence');
  expect(hit(-3.451, 1.78, -0.108).object.name).toBe('MesAmis_Racks');
  expect(hit(16.95, 3.567, 8.86, 1, 0, 0).object.name).toBe('MesAmis_Board');
  expect(hit(4.163, 4.918).object.name).toBe('MesAmis_Roof');
});


it('hides the old walls only after the two exteriors have loaded', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const [restaurant, boutique] = await Promise.all([model(r.file), model(p.file)]);
  const loader = vi.spyOn(assets, 'modelFile').mockResolvedValueOnce(restaurant).mockResolvedValueOnce(boutique);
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
        expect(hidden(front(site, u, -site.depth))).toBe(true);
      }
    }
    for (const site of [r, p]) expect(hidden(front(site, 0, -site.depth - 0.77))).toBe(false);
    expect(hidden(front(r, 17.53, -4.39))).toBe(false);
    expect(hidden(front(r, r.left - 0.893, 0))).toBe(false);
    expect(hidden(front(p, p.right + 0.834, 0))).toBe(false);
  } finally {
    for (const display of displays) display.dispose();
    loader.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('walks both ways along the cycle track, through the gate and up to both doors', () => {
  const nav = playableGrid();
  function walk(route: ReturnType<typeof front>[]) {
    for (const [i, pt] of route.entries()) {
      expect(nav.positionOpen(pt), JSON.stringify(pt)).toBe(true);
      if (i) expect(clearPath(nav, route[i - 1], pt, 0.035), JSON.stringify(pt)).toBe(true);
    }
  }
  const route = [front(r, -12.14, 4.76), front(r, 2.765, 6.094), front(r, 11.915, 4.628),
    front(r, 41.519, 6.331), front(p, -11.242, 11.292), front(p, 1.93, 13.915), front(p, 22.37, 14.1)];
  walk(route);
  walk(route.reverse());
  walk([front(p, 14.12, 12.18), front(p, 13.95, 6.24), front(p, p.door, 0.884)]);
  walk([front(p, 13.6, 3.72), front(p, 6.43, 3.96), front(p, -5.69, 3.24), front(p, -20.34, 2.77)]);
  walk([front(r, 10.22, 3.68), front(r, r.door, r.front + 0.884)]);
  for (const site of [r, p]) {
    expect(nav.positionOpen(front(site, site.door, site.front))).toBe(false);
    // Step around the two pots and stay clear of the hedge on the east boundary.
    const edge = site === p ? site.end - 0.81 : site.end;
    for (const d of [1.32, 1.53, 1.89, 2.1]) {
      walk([front(site, site.start, site.front + d), front(site, edge, site.front + d)]);
    }
  }
  for (const pt of [front(p, 11.96, 9.49), front(p, 16.95, 7.47), front(p, -22.1, 4.5),
    front(p, 12.26, 0.58), front(p, -16.3, -2.5), front(r, -6.6, -3.42), front(r, 4, -2.24)])
    expect(nav.positionOpen(pt)).toBe(false);
});
