import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, estilo, estiloLocal } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { left, right, road, turn, door, x, z, yaw, file } = estilo;
const at = (u: number, d: number) => frontPoint(estilo, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('matches Mezenlaan 1 and reserves its stepped corner and former parking returns for one salon', async () => {
  const pin = estiloLocal(toX(4.6955541091461637), toZ(50.859583123504343));
  expect(pin.u).toBeCloseTo(3.413, 2);
  expect(pin.v).toBeCloseTo(-6.268, 2);
  for (const [u, d, wx, wz] of [[-7.854, -2.801, -336.875, 2252.6875], [-6.252, -0.413, -336.8125, 2249.8125],
    [-4.769, -1.455, -338.625, 2249.8125], [left, -0.018, -338.4375, 2248.1875],
    [3.954, -0.022, -344.9375, 2243.625], [right, -4.081, -353.0625, 2242.875]]) {
    expect(Math.hypot(at(u, d).x - wx, at(u, d).z - wz)).toBeLessThan(0.003);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Mezenlaan')).toEqual([
      ['Estilo', 'Mezenlaan', 'hairdresser', x, z, yaw, 3.954 - left],
    ]);
    const reserved = (u: number, d: number) => hasDisplay(at(u, d).x, at(u, d).z);
    for (const [u, d] of [[-7.85, -2.8], [-6.252, -0.413], [-5.51, -0.934], [door.u, door.d],
      [left, 0], [3.949, -1.97], [5.159, -3.251], [8.764, -4.23], [right, -4.081]])
      expect(reserved(u, d)).toBe(true);
    expect(reserved(-9.327, -4.898)).toBe(false);
    expect(reserved(12.532, -4.081)).toBe(false);
    expect(reserved(pin.u, pin.v)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('faces both signs, the recessed pull door and the side display onto their respective streets', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [20.206, 12.295, 26.335], tolerance: 0.02,
    parts: {
      Estilo_Brick: 1, Estilo_Tile: 1, Estilo_Zinc: 1, Estilo_Glass: 1, Estilo_Rails: 1, Estilo_Door: 1,
      Estilo_WestGlass: 1, Estilo_Salon: 1, Estilo_Screen: 1, Estilo_Flowers: 1, Estilo_Blade: 1,
      Estilo_Porch: 1, Estilo_Street: 1, Estilo_Forecourt: 1, Estilo_Footway: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  scene.updateMatrixWorld(true);
  const hits = (u: number, y: number, d = 3, du = 0, dy = 0, dd = -1) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(du, dy, dd)).intersectObject(scene);
  const c = Math.cos(road), s = Math.sin(road);
  for (const side of [-1, 1]) {
    const a = -1.223 + side * 1.67;
    const blade = hits(-7.053 + c * a + s * 0.506, 4.152, -1.607 - s * a + c * 0.506, -c * side, 0, s * side)[0];
    expect(blade.object.name).toBe('Estilo_Blade');
    expect(blade.distance).toBeCloseTo(1.612, 2);
  }
  const [glass, leaf] = hits(door.u + Math.sin(turn), 1.22, door.d + Math.cos(turn), -Math.sin(turn), 0, -Math.cos(turn));
  expect(glass.object.name).toBe('Estilo_Screen');
  expect(leaf.object.name).toBe('Estilo_Door');
  expect(hits(-7.053 + s, 1.09, -1.607 + c, -s, 0, -c)[0].object.name).toBe('Estilo_WestGlass');
  expect(hits(-5.51, 1.334)[1].object.name).toBe('Estilo_WestGlass');
  expect(hits(-1.765, 1.5)[1].object.name).toBe('Estilo_Salon');
  expect(hits(-1.314, 3.051)[0].object.name).toBe('Estilo_Street');
  expect(hits(-5.391, 3.911)[0].object.name).toBe('Estilo_Glass');
  expect(hits(-5.391, 6.8)[0].object.name).toBe('Estilo_Rails');
  expect(hits(5.176, 1.75)[0].point.z).toBeCloseTo(-0.028, 2);
  expect(hits(6.416, 1.733)[0].point.z).toBeLessThan(-5.64);
  expect(hits(6.549, 4.4)[0].object.name).toBe('Estilo_Glass');
  expect(hits(8.627, 9.443)[0].object.name).toBe('Estilo_Tile');
  for (const [x, z] of [[7.2, 1.235], [-3.58, 3.647], [-1.543, 9.884]])
    expect(hits(x, 1.06, z, 0, -1, 0)[0].object.name).toBe('Estilo_Footway');
});

it('removes both projecting gables on load and leaves the adjoining homes intact', async () => {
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
    visit.shop.position.y = 37.139;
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
    for (const [u, d] of [[left, -0.018], [-1.487, 3.649], [-2.42, 5.15], [3.954, -0.022],
      [5.215, -4.423], [right, -4.081], [-7.854, -2.801]]) expect(hidden(u, d)).toBe(true);
    for (const [u, d] of [[-8.211, -3.333], [11.458, -4.06], [13.52, 8.15], [4.28, 14.57]])
      expect(hidden(u, d)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('walks both streets, the full uphill footway and the two bays without passing through glass or gates', () => {
  const nav = playableGrid();
  const route = [
    at(-18.156, 3.298), at(-14.74, 8.648), at(-10.244, 8.031), at(-6.04, 8.788),
    at(-1.727, 6.845), at(2.546, 5.338), at(5.58, 5.291), at(9.571, 5.296),
    at(14.701, 5.366), at(12.33, 1.176), at(8.013, 1.196), at(4.681, 2.564),
    at(2.51, 2.564), at(-0.265, 2.564), at(-3.264, 2.564), at(-5.119, 2.564),
    at(-8.26, 1.521), at(-10, -1.34), at(-12.701, -5.514), at(-14.56, -8.129),
    at(-12.258, -4.531), at(-9.263, -0.532), at(-7.736, 1.12), at(-5.814, 1.311),
    at(-5.189, -0.144),
    at(-4.916, 1.225), at(-3.207, 1.059), at(0.387, 1.109), at(3.485, 1.089),
    at(6.848, 1.15), at(6.563, -3.706), at(6.848, 1.15), at(10.527, 1.235),
  ];
  for (const [i, p] of route.entries()) {
    expect(nav.positionOpen(p)).toBe(true);
    if (i) expect(clearPath(nav, route[i - 1], p, 0.05)).toBe(true);
  }
  for (let k = 0; k <= 24; k++) {
    const d = 0.787 + k * 0.034;
    expect(clearPath(nav, at(-5.71, d), at(11.301, d), 0.05)).toBe(true);
    for (const u of [5.824 + k * 0.028, 8.719 + k * 0.028])
      expect(clearPath(nav, at(u, 1.38), at(u, -5.127), 0.05)).toBe(true);
  }
  for (const [u, d] of [[-7.854, -2.801], [-6.252, -0.413], [-4.769, -1.455], [door.u, door.d], [left, -0.018],
    [0.34, 0], [5.176, -0.179], [7.847, -0.179], [5.92, -5.757], [9.41, -5.757], [-1.315, 0.405], [-8.704, -3.09]])
    expect(nav.positionOpen(at(u, d))).toBe(false);
});
