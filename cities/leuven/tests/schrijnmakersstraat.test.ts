import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { atCoffeeBar, bookArrival, bookshop } from '../../../shared/barboek.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { barboek, tMore, fittedFrontFixtures, frontPoint, deBlick, layensSites } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = (site: typeof barboek) =>
  new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer, '');

const books = (u: number, d = 0) => frontPoint(barboek, u, d);
const tea = (u: number, d = 0) => frontPoint(tMore, u, d);
it('fits the two GRB frontages and masks automatic doors only at the two surveyed shops', async () => {
  for (const [p, x, z] of [
    [books(barboek.left), 37.59, -119.771],
    [books(barboek.right), 49.837, -126.374],
    [tea(tMore.left), 75.658, -141.26],
    [tea(tMore.right), 82.734, -145.267],
  ] as const) {
    expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(0.326);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    const fronts = shops.filter(([, street]) => street === 'Schrijnmakersstraat');
    expect(fronts).toHaveLength(2);
    for (const [site, name] of [
      [barboek, 'Barbóék'],
      [tMore, "T'more enjoy"],
    ] as const) {
      const { x, z, yaw, left, right } = site;
      const shop = fronts.find(([n]) => n === name)!;
      expect(shop.slice(3)).toEqual([x, z, yaw, right - left]);
      for (let i = 0; i <= 100; i++) {
        const q = frontPoint(site, left + ((right - left) * i) / 100, 0);
        expect(hasDisplay(q.x, q.z)).toBe(true);
      }
    }
    for (const q of [books(10.211), tea(-4.537)]) expect(hasDisplay(q.x, q.z)).toBe(true);
    for (let i = 0; i <= 78; i++) {
      const side = tea(4.49 - 0.0033 * i, -0.1 * i);
      expect(hasDisplay(side.x, side.z)).toBe(true);
    }
    for (const q of [books(-7), books(12.42), tea(-6.679), books(2, 7.672), tea(0, 6.578)])
      expect(hasDisplay(q.x, q.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

async function study(site: typeof barboek, metres: [number, number, number], parts: string) {
  const { scene } = await model(site);
  checkBlender(scene, {
    metres,
    tolerance: 0.005,
    parts: Object.fromEntries(parts.split(' ').map((part) => [site.file + '_' + part, 1])),
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = material;
  });
  return (u: number, y: number, name: string, depth: number, from = 4) => {
    const hits = new Raycaster(new Vector3(u, y, from), new Vector3(0, 0, from > 0 ? -1 : 1)).intersectObject(scene);
    expect(hits[0].object.name, u + '/' + y).toBe(site.file + '_' + name);
    expect(hits[0].point.z).toBeCloseTo(depth, 2);
    return hits.map((h) => h.object.name);
  };
}

it('keeps the portal to the left of three book windows and the separate panelled door', async () => {
  const ray = await study(
    barboek,
    [16.567, 10.502, 14.687],
    'Books Brick Entry Glass Name ShopGlass Terrace FlatRoof Trim WestGlass Stonework Room Led Order',
  );
  const { scene } = await model(barboek);
  for (const x of [-2.814, 0.524, 3.813, 6.686]) {
    const [light] = new Raycaster(new Vector3(x, 16, -2.681), new Vector3(0, -1, 0)).intersectObject(scene);
    expect(light.object.name).toBe('Barboek_FlatRoof');
    expect(light.point.y).toBeCloseTo(10.061, 2);
  }
  // Both the street arch and the door behind it are clear up to the
  // reading room. The books beside the doorway stay behind the jambs.
  for (const x of [-3.35, -2.968, -2.59]) {
    const [hit] = new Raycaster(new Vector3(x, 1.34, 1),new Vector3(0,0,-1)).intersectObject(scene);
    expect(hit.object.name).toBe('Barboek_Room');
    expect(hit.point.z).toBeLessThan(-6);
  }
  ray(-2.968, 3.8, 'Name', 0.273);
  ray(-0.113, 0.86, 'Terrace', 1.542);
  for (const x of [0.293, 2.814, 5.418]) expect(ray(x - 0.232, 1.27, 'ShopGlass', -0.015)).toContain('Barboek_Books');
  for (const x of [0.293, 2.814, 5.418]) {
    const [window] = new Raycaster(new Vector3(x + .31, 2.174, -1.84), new Vector3(0,0,1)).intersectObject(scene);
    expect(window.object.name).toBe('Barboek_ShopGlass');
  }
  ray(4.177, 1.334, 'Brick', 0.046);
  ray(8.628, 1.455, 'Books', -0.068);
  ray(7.665, 8.48, 'Trim', 0.209);
  ray(10.41, 1.32, 'WestGlass', 0.022);
});
it('keeps the cup beside the double door and the hanging box above the awning', async () => {
  const ray = await study(
    tMore,
    [10.694, 11.065, 11.383],
    'Brick Cloth Cup Entry FlatRoof Glass Name Room ShopGlass Terrace Top Vaart BrickSide WestGlass Shutter',
  );
  ray(-1.24, 1.11, 'Cup', 2.488);
  ray(-0.316, 1.287, 'Entry', -0.03);
  expect(ray(-0.289, 4.658, 'ShopGlass', -0.126)).toContain('TMore_Room');
  ray(-2.223, 8.187, 'Glass', 0.133);
  ray(3.032, 3.441, 'Name', 0.827);
  ray(3.914, 4.074, 'Name', 0.17);
  ray(-4.382, 1.668, 'Shutter', 0.168);
});

it.each([barboek, tMore])('replaces only the $file tile when its model arrives', async (site) => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model(site));
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const visit = fittedDisplay(site.file, openings);
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visit.shop.position.y = site === barboek ? 20.938 : 20.667;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const f = uRooms.value[old],
      size = uRoomSize.value[old];
    const inside = ({ x, z }: { x: number; z: number }) => {
      const back = (x - f.x) * f.z + (z - f.y) * f.w;
      return Math.abs((x - f.x) * f.w - (z - f.y) * f.z) < size.x && back < 0.44 && back > -size.w;
    };

    expect(size.y).toBeLessThan(20.521);
    expect(size.z).toBeGreaterThan(34.25);
    for (const u of [site.left, site.entrance, site.right]) expect(inside(frontPoint(site, u, 0))).toBe(true);
    expect(inside(frontPoint(site, site.entrance, -site.depth + 0.153))).toBe(true);
    for (const q of [
      deBlick,
      ...layensSites.flatMap(({ walls }) => [...walls]),
      frontPoint(site, site.right + 0.128, 0),
      frontPoint(site, site.left - 0.151, 0),
      frontPoint(site, 0, -site.depth - 0.154),
    ])
      expect(inside(q)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});
it('leaves room beside the furniture, inside the arch and on the turn into Vaartstraat', () => {
  const nav = playableGrid(),
    bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let i = 0; i <= 180; i++) {
      const t = i / 180;
      for (const q of [
        books(-4.58 + 0.299 * t),
        books(-1.671 + t * 10.996),
        tea(-3.55 + t * 8.01),
        tea(4.49 - 0.271 * t, -8.32 * t),
      ])
        expect(grid.positionOpen(q), String(i)).toBe(false);
    }
    for (const q of [
      books(-2.968, -4.818),
      books(-0.113, 1.521),
      books(-4.979, 1.266),
      books(9.611, 1.62),
      books(2.948, 1.161),
      books(5.469, 1.163),
      tea(-1.24, 2.08),
      tea(1.841, 1.111),
      tea(-2.329, 1.111),
    ])
      expect(grid.positionOpen(q)).toBe(false);
    for (let i = 0; i <= 40; i++) {
      const d = i * 0.039;
      const u = i * 0.013 - 0.26;
      for (const [a, b] of [
        [books(-17, 2.729 + d), books(15.521, 2.729 + d)],
        [books(15.521, 2.729 + d), tea(-8, 3.422 + d)],
        [tea(-8, 3.422 + d), tea(8, 3.422 + d)],
        [tea(5.85 + d, 3.422), tea(5.85 + d, -7.076)],
        [books(barboek.entrance + u, 4.315), books(barboek.entrance + u, -4.129)],
        [tea(tMore.entrance + u, 4.082), tea(tMore.entrance + u, 0.669)],
      ]) {
        expect(clearPath(grid, a, b, 0.059), 'out ' + JSON.stringify(a)).toBe(true);
        expect(clearPath(grid, b, a, 0.059), 'back ' + JSON.stringify(b)).toBe(true);
      }
    }
  }
});
it.skipIf(!existsSync(join(tilesDir(), 'g/0_0.bin.gz')))(
  'grounds the arch sill and the tea shop threshold on the actual pavement',
  async () => {
    const ground = terrainMesh();
    for (const site of [barboek, tMore]) {
      const { scene } = await model(site);
      const a = frontPoint(site, 0, 1),
        base = ground(a.x, a.z)!;
      for (let k = -8; k <= 8; k++) {
        const u = site.entrance + 0.094 * k;
        const hit = new Raycaster(new Vector3(u, 0.447, 0.041), new Vector3(0, -1, 0)).intersectObject(scene)[0];
        const p = frontPoint(site, u, 0.041);
        const height = base + hit.point.y - ground(p.x, p.z)!;
        expect(height).toBeGreaterThan(0.005);
        expect(height).toBeLessThan(0.114);
      }
    }
  },
);

it('walks down the covered passage, through the stacks and to the till in both directions', () => {
  const grid=playableGrid();
  const route=[bookshop.approach,bookshop.point(0,-6.18),bookshop.at(.51,-6.18),bookshop.at(.51,-8.92),bookshop.at(2.78,-8.92)];
  const p={...route[0]};
  function go(q:typeof p){
    bookshop.walk(grid,p,q.x-p.x,q.z-p.z);
    expect(Math.hypot(p.x-q.x,p.z-q.z)).toBeLessThan(.001);
  }
  for(const q of route.slice(1))go(q);
  const {u,d}=bookshop.local(p);
  expect(atCoffeeBar(u,d)).toBe(true);
  expect(bookArrival(p)).toBe(p);
  expect(bookArrival(bookshop.at(2.67,-7.41))).toBeUndefined();
  go(route[3]);
  go(route[2]);
  go(bookshop.at(3.08,-6.18));
  go(bookshop.at(3.08,-2.61));
  go(bookshop.at(3.08,-6.18));
  for(const q of route.slice(0,3).reverse())go(q);
  for(const [a,b] of [[-.62,-4.65],[.78,-5.24],[4.29,-5.26],[5.73,-10.18],[7.81,-2.25],[3.32,-1.62],[0,-12.1]])
    expect(bookshop.access(a,b)).toBe(false);
});
