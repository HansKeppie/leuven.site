import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, lama, lamaParijs } from '../../../shared/fittedFronts.ts';
import { elevation, type StreetWall } from '../../../web/src/game/winkelstraten.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const front = (u: number, d: number) => frontPoint(lama, u, d);
const side = (u: number, d: number) => frontPoint(lamaParijs, u, d);
const corner = new Vector3(lama.left, 0, 0),
  up = new Vector3(0, 1, 0);
const spin = lamaParijs.yaw - lama.yaw;
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'Lama.glb')).buffer, '');

it('replaces one shop display and the arched upper windows on the return, preserving neighbouring walls', async () => {
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([name]) => name === 'Lama Nachtwinkel')).toHaveLength(1);
    expect(hasDisplay(-163.56, 273.01)).toBe(true);
    expect(hasDisplay(-161.97, 275.9)).toBe(true);
    expect(hasDisplay(-163.25, 279.9375)).toBe(false);
    expect(hasDisplay(-170.74, 269.94)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
  const { Parijsstraat } = JSON.parse(readFileSync(dir + 'winkelstraten.json', 'utf8')) as Record<string, StreetWall[]>;
  const replaced = Parijsstraat.filter((row) => {
    const put = vi.fn();
    elevation(row, row[4] - 11, put);
    return !put.mock.calls.length;
  });
  expect(replaced.map((row) => row.slice(0, 2))).toEqual([[-162.0625, 275.875]]);
});

it('aligns the painted shutters, steel hoods and projecting upper bays with the two street edges', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [5.857, 11.664, 4.723],
    tolerance: 0.02,
    parts: {
      Lama_Moon: 1,
      Lama_Llama: 1,
      Lama_Shutters: 1,
      Lama_Brick: 1,
      Lama_Glass: 1,
      Lama_Frames: 1,
      Lama_Posters: 1,
      Lama_Step: 1,
      Lama_Street: 1,
    },
  });
  for (const [p, x, z] of [
    [front(lama.left, 0), -161.5, 274],
    [front(lama.right, 0), -165.6875, 272.1875],
    [side(-lama.depth, 0), -162.625, 277.75],
  ] as const)
    expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(0.03);
  expect(new Box3().setFromObject(scene.getObjectByName('Lama_Street')!).min.y).toBeGreaterThan(2.33);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = both;
  });
  const hit = (u: number, y: number, parijs = false) => {
    const a = new Vector3(u, y, 2),
      dir = new Vector3(0, 0, -1);
    if (parijs) {
      a.applyAxisAngle(up, spin).add(corner);
      dir.applyAxisAngle(up, spin);
    }
    return new Raycaster(a, dir).intersectObject(scene)[0];
  };
  expect(hit(0.418, 1.531).object.name).toBe('Lama_Moon');
  expect(hit(-2.086, 1.531, true).object.name).toBe('Lama_Llama');
  expect(hit(-1.532, 1.601).object.name).toBe('Lama_Posters');
  expect(hit(-0.42, 1.388, true).object.name).toBe('Lama_Posters');
  for (const [x, parijs] of [
    [0.418, false],
    [-2.086, true],
  ] as const) {
    const sill = hit(x, 0.155, parijs);
    expect(sill.object.name).toBe('Lama_Step');
    const hood = hit(x, 3.187, parijs);
    expect(hood.object.name).toBe('Lama_Frames');
    expect(sill.distance - hood.distance).toBeGreaterThan(0.31);
  }
  expect(hit(1.195, 4.526).object.name).toBe('Lama_Glass');
  expect(hit(-2.56, 4.526, true).object.name).toBe('Lama_Glass');
  for (const h of [6.985, 9.585]) {
    for (const u of [-1.52, -0.764, 0.022]) expect(hit(u, h).object.name).toBe('Lama_Glass');
    for (const u of [-2.197, -1.45, -0.699]) expect(hit(u, h, true).object.name).toBe('Lama_Glass');
  }
  expect(hit(1.195, 4.526).distance - hit(-0.764, 6.985).distance).toBeGreaterThan(0.31);
  expect(hit(-2.56, 4.526, true).distance - hit(-1.45, 6.985, true).distance).toBeGreaterThan(0.31);
  both.dispose();
});

it.skipIf(!existsSync(join(tilesDir(), 'g/-1_-1.bin.gz')))(
  'grounds the step at each end of both shutters',
  async () => {
    const { scene } = await model();
    scene.updateMatrixWorld(true);
    const sill = scene.getObjectByName('Lama_Step')!;
    const floor = terrainMesh(),
      p = front(0, 1),
      datum = floor(p.x, p.z)!;
    for (const [point, u] of [
      [front, 0.418],
      [side, -2.086],
    ] as const)
      for (let i = -1.05; i <= 1.05; i += 0.075) {
        const q = point(u + i, 0.346);
        const from = new Vector3(u + i, 1, 0.346);
        if (point === side) from.applyAxisAngle(up, spin).add(corner);
        const top = new Raycaster(from, new Vector3(0, -1, 0)).intersectObject(sill)[0];
        const rise = top.point.y + datum - floor(q.x, q.z)!;
        expect(rise).toBeGreaterThan(0.021);
        expect(rise).toBeLessThan(0.246);
      }
  },
);

it('keeps both approaches and the turn onto Parijsstraat clear without entering either shutter', () => {
  const nav = playableGrid();
  for (let d = 1.36; d <= 4.88; d += 0.05) {
    expect(clearPath(nav, front(9.71, d), front(-7.614, d)), String(d)).toBe(true);
    expect(clearPath(nav, side(-9.01, d), side(3, d)), String(d)).toBe(true);
  }
  for (const [pt, u] of [
    [front, 0.418],
    [side, -2.086],
  ] as const)
    for (let x = u - 0.826; x < u + 0.826; x += 0.026) {
      expect(clearPath(nav, pt(x, 4.22), pt(x, 1.277)), String(x)).toBe(true);
      expect(nav.positionOpen(pt(x, 0.286))).toBe(false);
    }
  expect(clearPath(nav, side(-2.086, 1.211), front(-5.058, 2.748))).toBe(true);
});
