import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import {
  delvaux, delvauxCut, delvauxSide, delvauxTree, fittedFrontFixtures, frontPoint, shiftDelvauxTree,
} from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'Delvaux.glb')).buffer, '');
const front = (u: number, d: number) => frontPoint(delvaux, u, d);
const side = (u: number, d: number) => frontPoint(delvauxSide, u, d);
const corner = (u: number, d: number) => frontPoint(delvauxCut, u, d);
const local = ({ x, z }: { x: number; z: number }) => {
  const c = Math.cos(delvaux.yaw), s = Math.sin(delvaux.yaw);
  const a = x - delvaux.x, b = z - delvaux.z;
  return { u: a * c - b * s, d: a * s + b * c };
};

it('fits the two game streets and the cut corner, clearing the generated canopy at the next house', async () => {
  for (const [p, x, z] of [
    [side(-delvauxSide.width / 2, 0), -604.5, -478.3125],
    [corner(-delvauxCut.width / 2, 0), -604.9375, -483.4375],
    [corner(delvauxCut.width / 2, 0), -605.6875, -485.125],
    [front(delvaux.right, 0), -611.8125, -486.6875],
    [front(delvaux.join, 0), -614.875, -487.4375],
  ] as const) expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(0.026);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Paul Delvauxwijk')).toEqual([
      ['Nachtwinkel', 'Paul Delvauxwijk', 'convenience', delvaux.x, delvaux.z, delvaux.yaw, 2.93],
    ]);
    for (const [at, a, b] of [[front, -3.13, 6.34], [corner, -0.91, 0.91], [side, -2.57, 2.57]] as const) {
      for (let u = a; u <= b; u += 0.15) {
        const p = at(u, 0.106);
        expect(hasDisplay(p.x, p.z)).toBe(true);
      }
    }
    expect(hasDisplay(-613.32, -487.15)).toBe(true);
    expect(hasDisplay(-617.2, -488.12)).toBe(false);
    for (const p of [front(0, 1.15), corner(0, 1.32), side(-4.113, 0.138)])
      expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('aligns the four shutters, three windows, cooler, street plate and separate door at 1', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [14.661, 10.709, 8.031],
    tolerance: 0.005,
    parts: Object.fromEntries(
      [
        'Cooler', 'Door', 'Glass', 'Join', 'Led', 'Lobby', 'Pavement', 'Plate',
        'Roof', 'Room', 'Screen', 'Shutters', 'Steps', 'Upper', 'Walls',
      ].map((k) => ['Delvaux_' + k, 1]),
    ),
  });
  const join = new Box3().setFromObject(scene.getObjectByName('Delvaux_Join')!);
  expect(join.min.x).toBeCloseTo(delvaux.right, 3);
  expect(join.max.x).toBeCloseTo(delvaux.join, 3);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = both;
  });
  const hits = (at: typeof front, u: number, y: number) => {
    const p = local(at(u, 1)), q = local(at(u, 0));
    return new Raycaster(new Vector3(p.u, y, p.d), new Vector3(q.u - p.u, 0, q.d - p.d)).intersectObject(scene);
  };
  for (const [at, u] of [[side, -1.279], [side, 1.035], [corner, 0], [front, delvaux.window]] as const) {
    const ray = hits(at, u, 1.58);
    expect(ray[0].object.name).toBe('Delvaux_Shutters');
    const screen = ray.find((hit) => hit.object.name !== 'Delvaux_Shutters')!;
    expect(screen.object.name).toBe('Delvaux_Screen');
    expect(screen.distance - ray[0].distance).toBeGreaterThan(0.21);
  }
  expect(hits(front, delvaux.lobby, 1.434)[0].object.name).toBe('Delvaux_Lobby');
  expect(hits(front, 2.265, 1.182)[0].distance).toBeLessThan(0.692);
  expect(hits(front, -2.874, 2.344)[0].object.name).toBe('Delvaux_Plate');
  expect(hits(side, -0.11, 2.21)[0].object.name).toBe('Delvaux_Cooler');
  expect(hits(front, -1.63, 5.12)[0].object.name).toBe('Delvaux_Walls');
  for (const [at, u] of [[side, -1.481], [side, 1.322], [corner, 0.263], [front, 1.139]] as const)
    for (const h of [5.25, 7.44]) expect(hits(at, u, h)[0].object.name).toBe('Delvaux_Glass');
  both.dispose();
});

it('changes shutters and lights on the same display and masks just the ground floor after loading', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { U, shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model());
  const callbacks = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value, oldHour = U.uHour.value;
  const visit = fittedDisplay(delvaux.file, callbacks);
  try {
    expect(callbacks.size).toBe(0);
    await Promise.resolve();
    visit.shop.position.y = 24.793;
    const shutter = visit.shop.getObjectByName('Delvaux_Shutters')!;
    const lights = visit.shop.getObjectByName('Delvaux_Led')!;
    const now = vi.spyOn(Date, 'now');
    for (const [iso, hour, open] of [
      ['2026-07-12T15:59Z', 18 - 1 / 60, false],
      ['2026-07-12T16:00Z', 18, true],
      ['2026-07-12T22:00Z', 0, true],
      ['2026-07-12T23:29Z', 1.5 - 1 / 60, true],
      ['2026-07-12T23:30Z', 1.5, false],
      ['2026-07-16T23:30Z', 1.5, true],
      ['2026-07-17T00:00Z', 2, false],
      ['2026-12-19T00:59Z', 2 - 1 / 60, true],
      ['2026-12-19T01:00Z', 2, false],
      ['2026-12-20T00:30Z', 1.5, true],
      ['2026-12-21T00:30Z', 1.5, false],
    ] as const) {
      now.mockReturnValue(Date.parse(iso));
      U.uHour.value = hour;
      uRoomCount.value = old;
      for (const reveal of callbacks) reveal();
      expect(shutter.visible).toBe(!open);
      expect(lights.visible).toBe(open);
      expect(uRoomCount.value).toBe(old + 1);
    }
    expect(load).toHaveBeenCalledTimes(1);
    const inside = (p: { x: number; z: number }, y: number) => {
      const f = uRooms.value[old], size = uRoomSize.value[old];
      const dx = p.x - f.x, dz = p.z - f.y, depth = dx * f.z + dz * f.w;
      return y > size.y && y < size.z && depth > -size.w && depth < 0.44 && Math.abs(dx * f.w - dz * f.z) < size.x;
    };
    for (const p of [side(-1.28, 0), side(1.035, 0), corner(0, 0), front(-1.636, 0), front(delvaux.lobby, 0)]) {
      expect(inside(p, 26.4)).toBe(true);
      expect(inside(p, 28.5)).toBe(false);
    }
    for (const p of [side(-2.61, 0), front(delvaux.right, 0), front(0, -6.44)])
      expect(inside(p, 26.4)).toBe(false);
  } finally {
    visit.dispose();
    vi.restoreAllMocks();
    uRoomCount.value = old;
    U.uHour.value = oldHour;
  }
  expect(callbacks.size).toBe(0);
});

it('protects the three façades, tree bed and posts and leaves two approaches and a return route', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [bare, nav]) {
    for (const [at, lo, hi] of [[front, -3.13, 6.34], [corner, -0.91, 0.91], [side, -2.57, 2.57]] as const)
      for (let u = lo; u < hi; u += 0.08) expect(grid.positionOpen(at(u, 0.127))).toBe(false);
    for (const p of [delvauxTree, corner(0, 0.261), side(-3.15, 1.15), side(-2.066, 2.606), side(0.542, 2.68),
      front(-2.874, 0.713), front(-2.81, 1.381), front(2.273, 0.308)])
      expect(grid.positionOpen(p)).toBe(false);
  }
  for (const [at, lo, hi, a, b] of [
    [side, -10.62, 2.52, 1.55, 2.05],
    [side, -2.57, 2.57, 0.84, 2.05],
    [front, -3.11, 12.534, 1.82, 3.03],
  ] as const) {
    for (let d = a; d <= b; d += 0.025) {
      expect(clearPath(nav, at(lo, d), at(hi, d), 0.024)).toBe(true);
      expect(clearPath(nav, at(hi, d), at(lo, d), 0.024)).toBe(true);
    }
  }
  for (const [at, u] of [[front, delvaux.lobby], [corner, 0]] as const)
    for (let i = -20; i <= 20; i++)
      expect(clearPath(nav, at(u + i * 0.027, 4), at(u + i * 0.027, 1.12), 0.023)).toBe(true);
  const route = [
    side(-10.535, 1.91),
    side(-5.655, 1.794),
    side(-4.406, 4.637),
    side(-0.818, 6.398),
    side(0.06, 1.857),
    side(1.954, 1.514),
    corner(-0.224, 2.163),
    corner(0.153, 4.638),
    front(-3.64, 3.739),
    front(0.373, 3.885),
    front(delvaux.lobby, 2.148),
    front(6.854, 2.402),
    front(12.534, 2.447),
    front(-0.134, 2.664),
    corner(0.167, 3.591),
    corner(0.017, 1.779),
    side(0.293, 1.594),
    side(-3.894, 1.662),
    side(-10.622, 1.865),
  ];
  for (let i = 1; i < route.length; i++) expect(clearPath(nav, route[i - 1], route[i], 0.026)).toBe(true);
});

it('moves only the mapped tree at the diagonal entrance in t/-1_0', () => {
  const data = new Int16Array([-1668, 393, 254, 82, -1708, 397, 149, 136]);
  const old = data.slice();
  shiftDelvauxTree(data, 500, -500, () => 24.45);
  expect(data).toEqual(old);
  shiftDelvauxTree(data, -500, -500, () => 24.45);
  expect(data.slice(4)).toEqual(old.slice(4));
  expect(data.slice(0, 4)).toEqual(new Int16Array([-1633, 391, 267, 49]));
});

it.skipIf(!existsSync(join(tilesDir(), 'g/-1_0.bin.gz')))('grounds the door steps, tree and raised kerb on the slope', async () => {
  const { scene } = await model();
  scene.updateMatrixWorld(true);
  const ground = terrainMesh();
  const p = front(0, 1);
  const base = ground(p.x, p.z)!;
  expect(base).toBeCloseTo(24.793, 3);
  const trees = Uint8Array.from(gunzipSync(readFileSync(join(tilesDir(), 't/-1_0.bin.gz'))));
  const { s } = decodeTile(trees.buffer, true);
  const rows = s.t as Int16Array;
  const old = rows.slice();
  shiftDelvauxTree(rows, -500, -500, (x, z) => ground(x, z)!);
  const j = rows.findIndex((v, i) => !(i % 4) && v !== old[i]);
  expect(j).toBeGreaterThanOrEqual(0);
  expect(rows.slice(j, j + 4)).toEqual(new Int16Array([-1633, 391, 267, 49]));
  const rise = (name: string, point: { x: number; z: number }) => {
    const { u, d } = local(point);
    const hit = new Raycaster(new Vector3(u, 0.51, d), new Vector3(0, -1, 0))
      .intersectObject(scene.getObjectByName('Delvaux_' + name)!)[0];
    return hit.point.y + base - ground(point.x, point.z)!;
  };
  for (const offset of [-0.47, 0, 0.47]) {
    expect(rise('Steps', corner(offset, 0.146))).toBeGreaterThan(0.09);
    expect(rise('Steps', corner(offset, 0.146))).toBeLessThan(0.137);
    expect(rise('Steps', corner(offset, -0.013))).toBeGreaterThan(0.19);
    expect(rise('Steps', corner(offset, -0.013))).toBeLessThan(0.235);
    expect(rise('Steps', front(delvaux.lobby + offset, 0.123))).toBeGreaterThan(0.18);
  }
  expect(rise('Pavement', delvauxTree)).toBeCloseTo(0.022, 2);
  for (const d of [2.432, 3.269]) {
    const kerb = rise('Pavement', side(2.208, d));
    expect(kerb).toBeGreaterThan(0.085);
    expect(kerb).toBeLessThan(0.136);
  }
});
