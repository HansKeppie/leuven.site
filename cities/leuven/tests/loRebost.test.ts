import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath } from '../../../shared/game.ts';
import { rebost, frontPoint } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'LoRebost.glb')).buffer, '');
const front = (u: number, d: number) => frontPoint(rebost, u, d);

it('keeps one Lo Rebost, with no second door on the short right return', async () => {
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    const matches = shops.filter(([, , , x, z]) => x === rebost.x && z === rebost.z);
    expect(matches).toEqual([
      ['Lo Rebost', 'Tervuursestraat', 'wine', rebost.x, rebost.z, rebost.yaw, rebost.right - rebost.left],
    ]);
    for (let u = rebost.left; u < rebost.right; u += 0.078) {
      const p = front(u, 0.286);
      expect(hasDisplay(p.x, p.z)).toBe(true);
    }
    for (let d = 0; d >= -rebost.returnDepth; d -= 0.06) {
      const p = front(rebost.right + 0.081, d);
      expect(hasDisplay(p.x, p.z)).toBe(true);
    }
    for (const p of [front(-3.64, -0.239), front(3.835, -1.711), front(0, 1.248)])
      expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('fits two doors, a stocked central window and triple then four-light casements to the GRB frontage', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [5.469, 9.945, 9.866],
    tolerance: 0.007,
    parts: Object.fromEntries(
      [
        'Brick',
        'Masonry',
        'Roof',
        'Casements',
        'Glass',
        'Door',
        'Frame',
        'Fittings',
        'Junction',
        'Led',
        'Shelves',
        'Stock',
        'Steps',
        'Screen',
        'Sign',
      ].map((k) => ['LoRebost_' + k, 1]),
    ),
  });
  const door = new Box3().setFromObject(scene.getObjectByName('LoRebost_Door')!);
  expect(door.getCenter(new Vector3()).x).toBeCloseTo(rebost.door, 1);
  expect(door.max.z).toBeLessThan(-0.09);
  expect(door.max.x - door.min.x).toBeCloseTo(1.23, 2);
  // Projected corners from the public GRB outline. Only the game
  // tile pushes the right corner 19 cm into the pavement.
  expect(rebost.left).toBeCloseTo(-2.66, 1);
  expect(rebost.right).toBeCloseTo(2.63, 1);
  for (const [p, x, z] of [
    [front(rebost.left, 0), -810.1875, 62.5625],
    [front(rebost.right, 0.19), -808.6875, 57.5],
    [front(rebost.right, -rebost.returnDepth), -810.4375, 57.0625],
  ] as const) {
    expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(0.028);
  }
  const both = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = both;
  });
  const ray = (u: number, y: number) =>
    new Raycaster(new Vector3(u, y, 2), new Vector3(0, 0, -1)).intersectObject(scene);
  const first = (u: number, y: number) => ray(u, y)[0].object.name;
  expect(first(-1.782, 1.51)).toBe('LoRebost_Frame');
  expect(first(rebost.door, 1.227)).toBe('LoRebost_Screen');
  expect(first(0.53, 1.506)).toBe('LoRebost_Door');
  expect(first(2.06, 1.296)).toBe('LoRebost_Fittings');
  expect(first(-0.825, 1.731)).toBe('LoRebost_Sign');
  expect(first(0.907, 1.948)).toBe('LoRebost_Sign');
  expect(first(-0.824, 2.944)).toBe('LoRebost_Screen');
  const display = ray(-0.881, 0.557);
  expect(display[0].object.name).toBe('LoRebost_Screen');
  expect(display.find((h) => h.object.name === 'LoRebost_Stock')!.distance - display[0].distance).toBeGreaterThan(
    0.232,
  );
  for (const [low, w, n] of [
    [5.47, 1.121, 3],
    [8.49, 1.666, 4],
  ]) {
    // The stone reveal hides the outer half of each side jamb.
    for (const x of [-w + 0.023, w - 0.023]) expect(first(x, low)).toBe('LoRebost_Casements');
    for (let i = 0; i < n; i++) {
      if (i > 0) expect(first(-w + (i * 2 * w) / n, low)).toBe('LoRebost_Casements');
      expect(first(-w + ((i + 0.5) * 2 * w) / n, low)).toBe('LoRebost_Glass');
    }
  }
  for (const d of [-0.25, -0.64, -0.96, -1.35, -1.568]) {
    const wall = new Raycaster(new Vector3(4, 1.236, d), new Vector3(-1, 0, 0)).intersectObject(scene)[0];
    expect(wall.object.name).toBe('LoRebost_Brick');
    expect(wall.point.x).toBeGreaterThan(2.699);
  }
  both.dispose();
});
it('opens the skewed tile and green return door only when the replacement loads', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model());
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  try {
    const visit = fittedDisplay(rebost.file, openings);
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visit.shop.position.y = 25.627;
    for (const open of openings) open();
    expect(uRoomCount.value).toBe(old + 1);
    const inside = (x: number, y: number, z: number) => {
      const f = uRooms.value[old],
        size = uRoomSize.value[old],
        dx = x - f.x,
        dz = z - f.y,
        d = dx * f.z + dz * f.w;
      return y > size.y && y < size.z && d > -size.w && d < 0.44 && Math.abs(dx * f.w - dz * f.z) < size.x;
    };
    // Both corners of the generated front, ridge, former green door,
    // the neighbour's recessed front and the roof of number 12.
    expect(inside(-810.1875, 31.1875, 62.5625)).toBe(true);
    expect(inside(-808.6875, 31.1875, 57.5)).toBe(true);
    expect(inside(-809.4375, 32.5, 60.0625)).toBe(true);
    for (let i = 0; i <= 14; i++) {
      const p = front(2.644 + i * 0.0033, -0.08 - i * 0.1);
      expect(inside(p.x, 27.28, p.z)).toBe(true);
    }
    expect(inside(-810.4375, 32.1875, 57.0625)).toBe(false);
    expect(inside(-811.875, 30.0625, 64.125)).toBe(false);
    visit.dispose();
    expect(openings.size).toBe(0);
  } finally {
    load.mockRestore();
    uRoomCount.value = old;
  }
});

it('protects the steps and letter box and leaves a clear path to the entrance and along the frontage', () => {
  const nav = playableGrid();
  for (let u = rebost.left; u < rebost.right; u += 0.047) expect(nav.positionOpen(front(u, 0.192))).toBe(false);
  expect(nav.positionOpen(front(2.061, 0.34))).toBe(false);
  for (const d of [1.209, 1.357, 1.544, 1.86, 2.35]) {
    const a = front(-12.4, d),
      b = front(13.073, d);
    expect(clearPath(nav, a, b, 0.032)).toBe(true);
    expect(clearPath(nav, b, a, 0.032)).toBe(true);
  }
  for (let i = -20; i <= 20; i++) {
    const u = rebost.door + i * 0.028;
    const a = front(u, 4.724),
      b = front(u, 1.175);
    expect(clearPath(nav, a, b, 0.025)).toBe(true);
    expect(clearPath(nav, b, a, 0.025)).toBe(true);
  }
  const route = [
    front(-12.4, 3.04),
    front(-5.238, 2.468),
    front(0, 8.67),
    front(-0.16, 4.724),
    front(-0.55, 2.088),
    front(rebost.door, 2.304),
    front(rebost.door, 1.281),
    front(4.385, 2.014),
    front(7.592, 4.523),
    front(13.073, 2.814),
    front(4.464, 1.832),
    front(-4.2, 1.69),
    front(-10.481, 2.105),
  ];
  for (let i = 1; i < route.length; i++) expect(clearPath(nav, route[i - 1], route[i])).toBe(true);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/-1_-1.bin.gz')))(
  'grounds both treads, their five supports and the doorway on the street slope',
  async () => {
    const { scene } = await model();
    scene.updateMatrixWorld(true);
    const steps = scene.getObjectByName('LoRebost_Steps')!;
    const floor = terrainMesh();
    const level = (u: number, d: number) => {
      const p = front(u, d);
      return floor(p.x, p.z)!;
    };
    const base = level(0, 1);
    expect(base).toBeCloseTo(25.627, 3);
    for (const u of [-2.331, -1.422, -0.172, 0.934, 1.749]) {
      const foot = new Raycaster(new Vector3(u, -1, 0.16), new Vector3(0, 1, 0)).intersectObject(steps)[0];
      expect(foot.point.y + base).toBeLessThan(level(u, 0.16));
    }
    const tread = (u: number, d: number) =>
      new Raycaster(new Vector3(u, 1, d), new Vector3(0, -1, 0)).intersectObject(steps)[0].point.y;
    for (const u of [rebost.door - 0.52, rebost.door, rebost.door + 0.52]) {
      const lower = tread(u, 0.14),
        upper = tread(u, -0.142);
      expect(base + lower - level(u, 0.14)).toBeGreaterThan(0.157);
      expect(base + lower - level(u, 0.14)).toBeLessThan(0.181);
      expect(upper - lower).toBeCloseTo(0.168, 3);
    }
  },
);
