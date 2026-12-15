import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath } from '../../../shared/game.ts';
import { fittedFrontSteps, frontPoint, mamaye, mamayeGable } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'Mamaye.glb')).buffer, '');
const front = (u: number, d: number) => frontPoint(mamaye, u, d);
const end = (u: number, d: number) => frontPoint(mamayeGable, u, d);

it('reserves the whole restaurant and removes the second awning beside the abbey', async () => {
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Halfmaartstraat').map(([name]) => name)).toEqual(['Mamaye']);
    expect(hasDisplay(-128.34, -474.17)).toBe(true);
    for (const [at, start, stop] of [
      [front, mamaye.left, mamaye.right],
      [end, -mamaye.depth, 0],
    ] as const) {
      for (let u = start; u <= stop; u += 0.092) {
        const p = at(u, 0.27);
        expect(hasDisplay(p.x, p.z)).toBe(true);
      }
    }
    for (const p of [front(7.294, 0.078), end(-9.562, 0.067)]) expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('keeps the curved gable, four front bays, two stone panels and arched entrance aligned', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [12.681, 12.575, 10.605],
    tolerance: 0.02,
    parts: Object.fromEntries(
      [
        'Arcade',
        'Gable',
        'Tile',
        'Sandstone',
        'Glass',
        'Joinery',
        'Inscription',
        'Door',
        'Led',
        'Deck',
        'Tables',
        'Rail',
        'Canopy',
      ].map((n) => ['Mamaye_' + n, 1]),
    ),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = mat;
  });
  const ray = (u: number, y: number, d = 4) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(0, 0, -1)).intersectObject(scene)[0].object.name;
  const gable = (u: number, y: number, d = 1) =>
    new Raycaster(new Vector3(mamaye.left - d, y, u), new Vector3(1, 0, 0)).intersectObject(scene)[0].object.name;

  for (const x of [-3.17, -0.572, mamaye.door, 4.418]) {
    for (const sign of [-1, 1]) {
      expect(ray(x + 0.23 * sign, 5.503)).toBe('Mamaye_Glass');
      if (x !== mamaye.door) expect(ray(x + 0.23 * sign, 1.971, 0.27)).toBe('Mamaye_Glass');
    }
  }
  expect(ray(mamaye.door, 2.939)).toBe('Mamaye_Door');
  expect(ray(mamaye.door, 0.77)).toBe('Mamaye_Door');
  expect(ray(mamaye.door, 2.08)).toBe('Mamaye_Glass');
  expect(ray(0.386, 7.605)).toBe('Mamaye_Glass');
  expect(ray(1.218, 3.664)).toBe('Mamaye_Inscription');
  expect(gable(-2.87, 3.65)).toBe('Mamaye_Inscription');
  for (const x of [-5.301, -1.944]) {
    expect(gable(x + 0.19, 2.014)).toBe('Mamaye_Glass');
    expect(gable(x, 8.225)).toBe('Mamaye_Glass');
  }
  expect(gable(-5.123, 5.324)).toBe('Mamaye_Arcade');
  expect(gable(-1.734, 5.324)).toBe('Mamaye_Glass');
  expect(gable(-3.62, 12.128)).toBe('Mamaye_Gable');
  expect(ray(3.683, 9.392)).toBe('Mamaye_Tile');
  for (const x of [-4.3, 0.46, 3.893, 5.381]) expect(ray(x, 1.189)).toBe('Mamaye_Rail');
  expect(gable(-3.863, 1.192, 4)).toBe('Mamaye_Rail');
  mat.dispose();
});

it('cuts away the flat third storey after loading while keeping the walls on either side', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model());
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  try {
    const visit = fittedDisplay(mamaye.file, openings);
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visit.shop.position.y = mamaye.base;
    for (const open of openings) open();
    expect(uRoomCount.value).toBe(old + 1);
    const f = uRooms.value[old],
      size = uRoomSize.value[old];
    const inside = (x: number, y: number, z: number) => {
      const dx = x - f.x,
        dz = z - f.y,
        d = dx * f.z + dz * f.w;
      return y > size.y && y < size.z && d > -size.w && d < 0.44 && Math.abs(dx * f.w - dz * f.z) < size.x;
    };
    // Top vertices of the generated church corner, front and rear.
    expect(inside(-128.875, 31.5625, -477.8125)).toBe(true);
    expect(inside(-136.5, 30.125, -476.8125)).toBe(true);
    expect(inside(-129.875, 26.9375, -470.3125)).toBe(true);
    expect(inside(-127.6875, 26.5, -467.5625)).toBe(false);
    expect(inside(-142.125, 32.75, -476)).toBe(false);
    visit.dispose();
    expect(openings.size).toBe(0);
  } finally {
    load.mockRestore();
    uRoomCount.value = old;
  }
});

it('matches both treads, the level entrance and the gap around the existing tree guard', async () => {
  const { scene } = await model();
  scene.updateMatrixWorld(true);
  const deck = scene.getObjectByName('Mamaye_Deck')!;
  const above = (x: number, d: number) =>
    new Raycaster(new Vector3(x, 1, d), new Vector3(0, -1, 0)).intersectObject(deck);
  for (const u of [mamaye.door - 0.45, mamaye.door, mamaye.door + 0.45])
    for (const d of [3.046, 2.726, 2.288, 1.52, 1.034]) {
      const { x, z } = front(u, d),
        y = above(u, d)[0].point.y;
      expect(y).toBeCloseTo(d > 2.9 ? 0.12 : 0.24, 3);
      expect(fittedFrontSteps(x, z)).toBeCloseTo(mamaye.base + y, 3);
    }
  for (const p of [front(0, 1), front(mamaye.door, 3.54), end(-3.76, 3.81)])
    expect(fittedFrontSteps(p.x, p.z)).toBeUndefined();
  expect(above(-3.99, 2.49)[0].point.y).toBeCloseTo(0.24, 3);
  expect(above(-3.99, 2.72)).toHaveLength(0);
  for (const x of [-4.308, -3.83, -3.348]) for (const d of [1.357, 1.85, 2.338]) expect(above(x, d)).toHaveLength(0);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/-1_0.bin.gz')))('grounds the deck on the Halfmaartstraat slope', () => {
  const floor = terrainMesh(),
    p = front(0, 1);
  expect(floor(p.x, p.z)).toBeCloseTo(mamaye.base, 3);
  for (const q of [front(-6.734, 2.814), front(5.713, 2.814), end(-6.715, 2.234), end(-6.715, 0.01)]) {
    const y = floor(q.x, q.z)!;
    expect(y).toBeGreaterThan(mamaye.base - 0.063);
    expect(y).toBeLessThan(mamaye.base + 0.061);
  }
  for (let u = mamaye.door - 0.98; u < mamaye.door + 0.98; u += 0.05) {
    const q = front(u, 3.206),
      step = mamaye.base + 0.12 - floor(q.x, q.z)!;
    expect(step).toBeGreaterThan(0.092);
    expect(step).toBeLessThan(0.148);
  }
});

it('passes both sides of the raised terrace and reaches the doorway through the opening in the railing', () => {
  const nav = playableGrid();
  for (let d = 3.64; d <= 6.5; d += 0.05) {
    expect(clearPath(nav, front(12.81, d), front(-9.784, d)), String(d)).toBe(true);
    expect(clearPath(nav, end(-8.48, d), end(4.716, d)), String(d)).toBe(true);
  }
  for (let i = -0.45; i <= 0.45; i += 0.025) {
    const u = mamaye.door + i;
    expect(clearPath(nav, front(u, 5.752), front(u, 1.039)), String(u)).toBe(true);
    expect(nav.positionOpen(front(u, 0.175))).toBe(false);
  }
  for (const x of [-6.312, -3.86, -1.815, 0.483, 2.841, 4.223, 5.458])
    for (const d of [1.388, 2.812]) expect(nav.positionOpen(front(x, d))).toBe(false);
  for (let u = -6.581; u < 2.8; u += 0.172) expect(nav.positionOpen(end(u, 2.239))).toBe(false);
  // Walk up to the recessed bay without crossing the guard or rail.
  for (let u = -4.27; u <= -3.65; u += 0.03) {
    expect(clearPath(nav, front(u, 4.5), front(u, 3.02))).toBe(true);
    expect(nav.positionOpen(front(u, 2.651))).toBe(false);
  }
  const path = [front(-3.471, 4.433), front(-9.784, 5.122), end(-3.61, 7.823), end(-8.48, 4.863)];
  for (let i = 1; i < path.length; i++) {
    expect(clearPath(nav, path[i - 1], path[i])).toBe(true);
    expect(clearPath(nav, path[i], path[i - 1])).toBe(true);
  }
});
