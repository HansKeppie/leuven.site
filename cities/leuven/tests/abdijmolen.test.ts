import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath } from '../../../shared/game.ts';
import { abdijmolen as mill, frontPoint } from '../../../shared/fittedFronts.ts';
import { marketAccess, throughTraffic } from '../../../web/src/game/marketTraffic.ts';
import { Path, type StreetRoute } from '../../../web/src/game/routes.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'Abdijmolen.glb')).buffer, '');
const front = (u: number, d: number) => frontPoint(mill, u, d);

it('reserves the mill and both faces of Sint-Janspoort for one brasserie', async () => {
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Abdij van Park').map(([name]) => name)).toEqual(['De Abdijmolen']);
    for (let u = mill.left; u <= mill.right; u += 0.12) {
      const p = front(u, 0.34);
      expect(hasDisplay(p.x, p.z), String(u)).toBe(true);
    }
    for (const u of [-17.63, -8.89])
      for (let d = -13.28; d <= 13.08; d += 0.135) {
        const p = front(u, d);
        expect(hasDisplay(p.x, p.z), [u, d].join(' ')).toBe(true);
      }
    for (const p of [front(-13.27, 4.17), front(15.05, 0.347), front(-17.63, 15.77)])
      expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('aligns the 96 cm door with the first glazed arch and leaves the lane open under the joists', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [31.599, 16.69, 26.52],
    tolerance: 0.012,
    parts: Object.fromEntries(
      [
        'Brick',
        'Arches',
        'Screen',
        'Joinery',
        'Door',
        'Gable',
        'Millstone',
        'Tile',
        'Wings',
        'Gate',
        'Joists',
        'Menus',
        'Tables',
        'Led',
      ].map((n) => ['Abdijmolen_' + n, 1]),
    ),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = mat;
  });
  const ray = (u: number, y: number, d = 3) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(0, 0, -1)).intersectObject(scene)[0].object.name;
  for (const u of [-7.516, -5.075, -2.634]) {
    expect(ray(u, 1.816, 0.19)).toBe('Abdijmolen_Screen');
    expect(ray(u, 3.338)).toBe('Abdijmolen_Arches');
  }
  for (const side of [-1, 1]) {
    expect(ray(mill.door + side * 0.479, 1.784)).toBe('Abdijmolen_Screen');
    expect(ray(mill.door + side * 0.481, 1.784)).toBe('Abdijmolen_Door');
  }
  expect(ray(mill.door + 0.416, 1.284)).toBe('Abdijmolen_Door');
  expect(ray(-0.532, 0.852)).toBe('Abdijmolen_Millstone');
  for (const y of [1.507, 4.571, 7.895, 9.748]) expect(ray(2.88, y)).toBe('Abdijmolen_Gable');
  expect(ray(9.957, 1.685)).toBe('Abdijmolen_Gable');
  expect(ray(-6.109, 5.142)).toBe('Abdijmolen_Tile');
  for (const d of [3.02, 4.17, 5.32]) {
    const across = (y: number) =>
      new Raycaster(new Vector3(-21, y, d), new Vector3(1, 0, 0), 0, 15).intersectObject(scene);
    for (const y of [0.774, 1.973, 2.994]) expect(across(y)).toHaveLength(0);
    expect(across(3.627)[0].object.name).toBe('Abdijmolen_Gate');
    const up = new Raycaster(new Vector3(-13.26, 2, d), new Vector3(0, 1, 0)).intersectObject(scene);
    expect(up[0].object.name).toBe('Abdijmolen_Joists');
    expect(up[0].point.y).toBeCloseTo(3.4795, 3);
  }
  // The return windows sit against the end wall, clear of the lane.
  for (const d of [-2.156, -4.915, -7.674, 4.915]) {
    const hits = new Raycaster(new Vector3(17, 1.715, d), new Vector3(-1, 0, 0), 0, 4.25).intersectObject(scene);
    if (d > 0) expect(hits).toHaveLength(0);
    else {
      expect(hits[0].object.name).toBe('Abdijmolen_Wings');
      expect(hits.some((h) => h.object.name === 'Abdijmolen_Brick')).toBe(true);
    }
  }
  mat.dispose();
});

it('opens both generated blocks only once the replacement roofs are loaded', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model());
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  try {
    const visit = fittedDisplay(mill.file, openings);
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visit.shop.position.y = mill.base;
    for (const open of openings) open();
    expect(uRoomCount.value).toBe(old + 2);
    const inside = (x: number, y: number, z: number) =>
      [old, old + 1].some((i) => {
        const f = uRooms.value[i],
          size = uRoomSize.value[i],
          dx = x - f.x,
          dz = z - f.y,
          d = dx * f.z + dz * f.w;
        return y > size.y && y < size.z && d > -size.w && d < 0.44 && Math.abs(dx * f.w - dz * f.z) < size.x;
      });
    // Vertices on opposite corners of the generated mill, the gate and
    // the two neighbours on the other side of their party walls.
    expect(inside(991.25, 32.5, 1731.3125)).toBe(true);
    expect(inside(1014.5, 32.5, 1740.75)).toBe(true);
    expect(inside(1018.25, 35.4375, 1743.5)).toBe(true);
    for (const d of [3.06, 5.25])
      for (const u of [-17.575, -8.839]) {
        const p = front(u, d);
        expect(inside(p.x, 29.52, p.z)).toBe(true);
      }
    expect(inside(1015.0625, 30.75, 1743.75)).toBe(false);
    const neighbour = front(-12.686, 13.23);
    expect(inside(neighbour.x, 31.22, neighbour.z)).toBe(false);
    visit.dispose();
    expect(openings.size).toBe(0);
  } finally {
    load.mockRestore();
    uRoomCount.value = old;
  }
});

it('walks both directions under the gate, past the tables and up to the closed restaurant door', () => {
  const nav = playableGrid();
  for (let d = 3.02; d <= 5.2; d += 0.04) {
    const east = front(-23.76, d),
      west = front(17.319, d);
    expect(clearPath(nav, east, west, 0.072), String(d)).toBe(true);
    expect(clearPath(nav, west, east, 0.072), String(d)).toBe(true);
  }
  for (let i = -16; i <= 16; i++) {
    const u = mill.door + i * 0.03;
    expect(clearPath(nav, front(u, 4.174), front(u, 0.552), 0.035), String(u)).toBe(true);
    expect(nav.positionOpen(front(u, 0.093))).toBe(false);
    expect(nav.positionOpen(front(u, -0.41))).toBe(false);
  }
  for (let u = -17.505; u < -8.891; u += 0.137) {
    for (const d of [1.745, 2.361, 5.979, 6.511]) expect(nav.positionOpen(front(u, d))).toBe(false);
  }
  for (const [u, d] of [
    [-8.589, 1.814],
    [-5.601, 1.078],
    [-2.419, 1.102],
    [-3.656, 1.845],
    [0.32, 0.397],
    [2.88, 0.113],
    [9.957, 0.52],
  ])
    expect(nav.positionOpen(front(u, d))).toBe(false);
  for (const [x, z] of [
    [986.608, 1726.652],
    [1007.509, 1724.503],
    [1010.28, 1726.068],
    [1027.684, 1725.436],
    [1003.97, 1726.96],
  ])
    expect(nav.positionOpen({ x, z })).toBe(true);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/1_-2.bin.gz')))(
  'grounds the threshold and both sides of the through walk on the land mesh',
  async () => {
    const { scene } = await model();
    scene.updateMatrixWorld(true);
    const joinery = scene.getObjectByName('Abdijmolen_Joinery')!;
    const floor = terrainMesh(),
      level = (u: number, d: number) => {
        const p = front(u, d);
        return floor(p.x, p.z)!;
      };
    expect(level(0, 1)).toBeCloseTo(mill.base, 3);
    for (const u of [mill.door - 0.48, mill.door, mill.door + 0.48]) {
      const sill = new Raycaster(new Vector3(u, 1, 0.048), new Vector3(0, -1, 0)).intersectObject(joinery)[0].point.y;
      const rise = mill.base + sill - level(u, 0.048);
      expect(rise).toBeGreaterThan(0);
      expect(rise).toBeLessThan(0.011);
    }
    for (const d of [3.02, 4.17, 5.2]) {
      let prev = level(-23.76, d);
      for (let u = -23.75; u < 17.319; u += 0.083) {
        const y = level(u, d);
        expect(y).toBeGreaterThan(mill.base - 0.17);
        expect(y).toBeLessThan(mill.base + 0.54);
        expect(Math.abs(prev - y)).toBeLessThan(0.006);
        prev = y;
      }
    }
  },
);

it('keeps generated cars from turning across either pier while preserving walking and cycling', () => {
  const streets: StreetRoute[] = JSON.parse(gunzipSync(readFileSync(dir + 'streets.json.gz')).toString());
  const gates = streets.filter(
    ([mode, , name, points]) =>
      mode === 'road' &&
      name === 'Abdij van Park' &&
      points.some(([x, z]) => Math.hypot(x - 1017.13, z - 1726.037) < 5.04),
  );
  expect(gates).toHaveLength(2);
  for (const [mode, one, name, points] of gates) {
    const r = { name, mode, path: new Path(points), oneway: !!one };
    const route = { ...r, access: marketAccess(r) } as const;
    for (const side of [-1, 1]) {
      expect(throughTraffic(route, 'driving', side, 12)).toBe(false);
      for (const kind of ['walking', 'cycling'] as const) expect(throughTraffic(route, kind, side, 12)).toBe(true);
    }
  }
});
