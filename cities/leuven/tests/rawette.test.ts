import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, rawette, rawetteSide } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'Rawette.glb')).buffer, '');
const front = (u: number, d: number) => frontPoint(rawette, u, d);
const side = (u: number, d: number) => frontPoint(rawetteSide, u, d);
const windows = [
  [front, [-11.066, -9.048, -7.03, -0.88, 1.138, 3.156]],
  [side, [1.244, 3.456, 5.668, 7.88, 10.092, 12.304]],
] as const;

it('fits two projecting signs, twelve lit displays and three entrances to the surveyed corner', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [18.177, 14.113, 21.772],
    tolerance: 0.02,
    parts: Object.fromEntries(
      [
        'Brick',
        'Balconies',
        'Plinth',
        'Glass',
        'Frames',
        'Cases',
        'Door',
        'Garage',
        'Clothes',
        'Led',
        'Screen',
        'Words',
        'Flags',
      ].map((name) => ['Rawette_' + name, 1]),
    ),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => {
    if (part instanceof Mesh) part.material = mat;
  });
  scene.rotation.y = rawette.yaw;
  scene.position.set(rawette.x, 0, rawette.z);
  scene.updateMatrixWorld(true);
  for (const [at, bays] of windows) {
    const yaw = at === front ? rawette.yaw : rawetteSide.yaw;
    const ray = (u: number, h: number) => {
      const p = at(u, 3);
      return new Raycaster(new Vector3(p.x, h, p.z), new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw))).intersectObject(
        scene,
      );
    };
    for (const [i, x] of bays.entries()) {
      const hits = ray(x, 2.59);
      expect(hits.slice(0, 2).map((h) => h.object.name)).toEqual(['Rawette_Screen', 'Rawette_Led']);
      expect(hits[0].distance).toBeCloseTo(3.027, 3);
      const clothes = ray(x + [0.19, 0, 0, 0.19, 0.19, 0][i], 1.22);
      expect(clothes[1].object.name).toBe('Rawette_Clothes');
      for (const y of [5.543, 8.483, 11.601])
        expect(ray(x, y)[0].object.name).toBe(at === side && i === 2 ? 'Rawette_Brick' : 'Rawette_Glass');
    }
    const flag = ray(at === front ? 4.118 : 0.301, 5.63)[0];
    expect(flag.object.name).toBe('Rawette_Flags');
    expect(flag.distance).toBeLessThan(1.81);
    const balcony = at === front ? rawette.door : 17.937;
    for (const y of [3.824, 7.067, 10.314]) expect(ray(balcony, y)[0].object.name).toBe('Rawette_Balconies');
    if (at === front) {
      const door = ray(rawette.door, 1.396)[0];
      expect(door.object.name).toBe('Rawette_Glass');
      expect(door.distance).toBeGreaterThan(3.118);
      for (const s of [-1, 1]) expect(ray(rawette.door + s * 1.139, 0.22)[0].object.name).toBe('Rawette_Door');
    } else {
      for (const x of [14.526, 17.937]) expect(ray(x, 1.41)[0].object.name).toBe('Rawette_Garage');
    }
  }
  mat.dispose();
});

it('removes generated doors on both walls and cuts only the glazed sections while the model is loaded', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model());
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Den Tempst').map(([name]) => name)).toEqual(['Rawette']);
    for (const [at, u0, u1] of [
      [front, rawette.left, rawette.right],
      [side, 0, rawette.depth],
    ] as const)
      for (let u = u0; u < u1; u += 0.1) {
        const p = at(u, 0.16);
        expect(hasDisplay(p.x, p.z)).toBe(true);
      }
    expect(hasDisplay(-173.26, 190.05)).toBe(true);
    expect(hasDisplay(-161.64, 195.68)).toBe(false);
    const next = front(-14.18, 0.06);
    expect(hasDisplay(next.x, next.z)).toBe(false);
    const visit = fittedDisplay(rawette.file, openings);
    expect(openings.size).toBe(0);
    await Promise.resolve();
    expect(openings.size).toBe(1);
    visit.shop.position.y = 22.114;
    const [reveal] = openings;
    uRoomCount.value = uRooms.value.length - 1;
    reveal();
    expect(uRoomCount.value).toBe(uRooms.value.length - 1);
    uRoomCount.value = old;
    reveal();
    expect(uRoomCount.value).toBe(old + 2);
    for (const [i, p, width] of [
      [old, front(rawette.door, 0), 7.816],
      [old + 1, side(6.774, 0), 6.219],
    ] as const) {
      expect(uRooms.value[i].x).toBeCloseTo(p.x, 4);
      expect(uRooms.value[i].y).toBeCloseTo(p.z, 4);
      expect(uRoomSize.value[i].x).toBeCloseTo(width, 3);
      expect(uRoomSize.value[i].z).toBeCloseTo(25.235, 3);
      expect(uRoomSize.value[i].w).toBeCloseTo(1.36, 3);
    }
    visit.dispose();
    expect(openings.size).toBe(0);
  } finally {
    load.mockRestore();
    vi.unstubAllGlobals();
    uRoomCount.value = old;
  }
});

it.skipIf(!existsSync(join(tilesDir(), 'g/-1_-1.bin.gz')))(
  'seats the shop threshold and all twelve sills over the sloping pavement',
  async () => {
    const { scene } = await model();
    scene.rotation.y = rawette.yaw;
    scene.position.set(rawette.x, 0, rawette.z);
    scene.updateMatrixWorld(true);
    const floor = terrainMesh(),
      p = front(0, 1),
      datum = floor(p.x, p.z)!;
    const rise = (at: typeof front, x: number, depth: number, name: string) => {
      const q = at(x, depth);
      const ray = new Raycaster(new Vector3(q.x, 0.459, q.z), new Vector3(0, -1, 0));
      const hit = ray.intersectObject(scene.getObjectByName(name)!)[0];
      return hit.point.y + datum - floor(q.x, q.z)!;
    };
    for (const [at, bays] of windows)
      for (const x of bays)
        for (const offset of [-0.46, 0, 0.46]) {
          const sill = rise(at, x + offset, 0.223, 'Rawette_Plinth');
          expect(sill).toBeGreaterThan(0.066);
          expect(sill).toBeLessThan(0.275);
        }
    for (const u of [-0.49, 0, 0.49]) {
      const h = rise(front, rawette.door + u, 0.23, 'Rawette_Door');
      expect(h).toBeGreaterThan(0.018);
      expect(h).toBeLessThan(0.087);
    }
  },
);

it('walks both pavements, turns the corner and reaches the shop between two planters on either navigation grid', () => {
  const nav = playableGrid();
  for (let d = 1.49; d <= 5.2; d += 0.05) {
    expect(clearPath(nav, front(-16.91, d), front(8.25, d)), String(d)).toBe(true);
    expect(clearPath(nav, side(-2.4, d), side(19.9, d)), String(d)).toBe(true);
  }
  expect(clearPath(nav, front(4.29, 2.21), side(0.185, 2.227))).toBe(true);
  for (const [at, x] of [
    [front, rawette.door],
    [side, 14.526],
    [side, 17.937],
  ] as const)
    for (let i = -0.41; i <= 0.41; i += 0.025) {
      expect(clearPath(nav, at(x + i, 3.8), at(x + i, 1.08))).toBe(true);
      expect(nav.positionOpen(at(x + i, 0.206))).toBe(false);
    }
  for (const s of [-1, 1]) expect(nav.positionOpen(front(rawette.door + s * 1.139, 0.464))).toBe(false);
  for (const [at, bays] of windows)
    for (const x of bays)
      for (let i = -0.476; i < 0.48; i += 0.055) expect(nav.positionOpen(at(x + i, 0.161))).toBe(false);
});
