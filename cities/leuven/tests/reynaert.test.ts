import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, reynaert, reynaertEntry, reynaertHouse, reynaertSide, hermansLocal } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { x, z, yaw, file, left, turn, door } = reynaert;
const at = (u: number, d: number) => frontPoint(reynaert, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

const side = (u: number, d: number) => frontPoint(reynaertSide, u, d);
const entry = (u: number, d: number) => frontPoint(reynaertEntry, u, d);
const house = (u: number, d: number) => frontPoint(reynaertHouse, u, d);

it('locates number 162 between the two homes and covers the original wall and the bevel', async () => {
  const local = hermansLocal(reynaert);
  for (const [lat, lon, u, d] of [
    [50.870676859591832, 4.706889696223786, 0.83, -6.02],
    [50.87073638226447, 4.706885579319144, 5.71, -10.51],
    [50.870632389617604, 4.706817631613607, -6.22, -6.71],
  ]) {
    const pin = local(toX(lon), toZ(lat));
    expect(pin.u).toBeCloseTo(u, 2);
    expect(pin.v).toBeCloseTo(d, 2);
  }
  for (const [p, wx, wz] of [
    [at(left, 0), 447.75, 1026.5625], [at(-3.436, 0.009), 451.5625, 1022.0625],
    [at(turn, 0.018), 456, 1016.8125], [entry(door, 0), 456.567, 1015.571],
    [side(3.539, 0), 456.75, 1010.8125], [house(5.376, 0), 456.6875, 1005.4375],
  ] as const) {
    expect(Math.hypot(p.x - wx, p.z - wz)).toBeLessThan(0.008);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([name]) => name === 'De Reynaert')).toEqual([
      ['De Reynaert', 'Frederik Lintsstraat', 'pub', x, z, yaw, 6.875],
    ]);
    for (const p of [at(left, 0), at(-5.648, 0), at(0.094, 0), at(turn, 0), entry(door, 0),
      at(6.055, -1.682), side(1.923, 0), house(1.031, 0), house(5.376, 0)])
      expect(hasDisplay(p.x, p.z)).toBe(true);
    for (const p of [at(left - 1.073, 0), at(0.094, 2.682), house(6.523, 0), side(1.92, 3.433)])
      expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('keeps the bicycle and French window over the door with two-sided blades on adjoining bays', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [23.269, 11.636, 20.357], tolerance: 0.02,
    parts: {
      Reynaert_Cycles: 1, Reynaert_Bicycle: 1, Reynaert_Posters: 1, Reynaert_Render: 1, Reynaert_Name: 1,
      Reynaert_Door: 1, Reynaert_Lanterns: 1, Reynaert_Upper: 1, Reynaert_Signs: 1, Reynaert_Blade: 1,
      Reynaert_Houses: 1, Reynaert_Fan: 1, Reynaert_Footway: 1, Reynaert_Cellar: 1, Reynaert_Tile: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  scene.updateMatrixWorld(true);
  const hit = (u: number, y: number, d = 3, du = 0, dy = 0, dd = -1) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(du, dy, dd)).intersectObject(scene)[0];
  function facet(site: typeof reynaertEntry, u: number, y: number, d = 3, du = 0, dd = -1) {
    const local = hermansLocal(reynaert), p = frontPoint(site, u, d);
    const v = local(p.x, p.z), c = Math.cos(site.yaw - yaw), s = Math.sin(site.yaw - yaw);
    return hit(v.u, y, v.v, c * du + s * dd, 0, c * dd - s * du).object.name;
  }
  expect(facet(reynaertEntry, door, 0.277)).toBe('Reynaert_Door');
  expect(facet(reynaertEntry, door, 1.661)).toBe('Reynaert_Door');
  expect(facet(reynaertEntry, door, 3.048)).toBe('Reynaert_Bicycle');
  expect(facet(reynaertEntry, door, 5.291)).toBe('Reynaert_Upper');
  expect(facet(reynaertSide, 1.923, 0.391)).toBe('Reynaert_Cellar');
  expect(facet(reynaertHouse, 1.031, 2.541)).toBe('Reynaert_Houses');
  for (const t of [-1, 1]) {
    expect(facet(reynaertEntry, door + 1.092 * t, 2.834)).toBe('Reynaert_Lanterns');
    expect(facet(reynaertSide, 3.147 + 0.8 * t, 3.743, 0.534, -t, 0)).toBe('Reynaert_Blade');
    expect(hit(2.862 + t, 3.656, 0.552, -t, 0, 0).object.name).toBe('Reynaert_Blade');
  }
  expect(hit(-8.302, 1.471).object.name).toBe('Reynaert_Houses');
  expect(hit(-5.65, 2.944).object.name).toBe('Reynaert_Posters');
  expect(hit(0.129, 3.707).object.name).toBe('Reynaert_Fan');
  expect(hit(-0.388, 1.859).object.name).toBe('Reynaert_Name');
  expect(hit(-0.2, 2.225).object.name).toBe('Reynaert_Glass');
  expect(hit(-2.143, 1.766, 1.461, 0, -1, 0).object.name).toBe('Reynaert_Footway');
  expect(hit(8.437, 14, -4.937, 0, -1, 0).object.name).toBe('Reynaert_Tile');
});

it('hides the old corner and roof overlap only after De Reynaert loads', async () => {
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
    visit.shop.position.y = 39.524;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 2);
    function hidden(u: number, d: number) {
      const p = at(u, d);
      for (let i = old; i < uRoomCount.value; i++) {
        const frame = uRooms.value[i], size = uRoomSize.value[i];
        const a = p.x - frame.x, b = p.z - frame.y, depth = a * frame.z + b * frame.w;
        if (depth < 0.44 && depth > -size.w && Math.abs(a * frame.w - b * frame.z) < size.x) return true;
      }
      return false;
    }
    for (const [u, d] of [[left, 0], [turn, 0.018], [-3.436, 0.009], [7.871, -1.512],
      [8.509, -3.277], [12.578, -6.789]]) expect(hidden(u, d)).toBe(true);
    expect(hidden(left - 0.051, 0)).toBe(false);
    expect(hidden(12.713, -6.916)).toBe(false);
    expect(hidden(3.3, 10.221)).toBe(false);
    expect(uRoomSize.value[old].z).toBeGreaterThan(48.375);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('rounds each bend in the footway on both grids while retaining steps, cycles and the cellar grille', () => {
  const nav = playableGrid();
  function walk(route: ReturnType<typeof at>[]) {
    for (const [i, p] of route.entries()) {
      expect(nav.positionOpen(p)).toBe(true);
      if (i) expect(clearPath(nav, route[i - 1], p, 0.05)).toBe(true);
    }
  }
  walk([
    at(-13.124, 5.56), at(-9.092, 5.387), at(-6.039, 5.135), at(-3.306, 5.96),
    at(0.278, 5.524), at(1.781, 6.643), at(4.542, 6.984), at(6.946, 8.455),
    at(11.443, 13.961), at(10.688, 7.982), at(10.319, 3.713), at(12.503, 0.548),
    at(15.244, -2.085), at(16.77, -4.158), at(14.153, -5.736), at(11.848, -3.768),
    at(9.793, -1.615), at(8.741, -0.632), at(7.914, 0.335), at(6.596, 1.121),
    at(5.336, 1.789), at(3.752, 1.624), at(1.332, 1.423), at(-1.435, 1.478),
    at(-3.752, 1.523), at(-5.431, 1.712), at(-8.259, 1.527), at(-10.759, 1.598),
    at(-7.172, 1.494), at(-3.612, 1.443), at(0.242, 1.616), at(3.023, 1.591),
    at(5.245, 1.393), entry(door, 1.032),
  ]);
  for (let k = 0; k <= 24; k++) {
    const d = 0.89 + k * 0.03;
    walk([at(left - 0.056, d), at(turn, d), entry(0, d), entry(2.729, d),
      side(0, d), side(3.539, d), house(0, d), house(5.403, d)]);
  }
  for (const p of [at(-8.302, 0.377), at(-6.119, 0.353), at(0.211, 0.432), at(3.132, 0.312),
    at(1.826, 0), entry(door, 0.457), side(1.923, 0.44), house(1.031, 0.372)])
    expect(nav.positionOpen(p)).toBe(false);
});
