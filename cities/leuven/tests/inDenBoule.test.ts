import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath } from '../../../shared/game.ts';
import { boule, bouleSide, bouleWall, bouleBevel, frontPoint } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'InDenBoule.glb')).buffer, '');
const front = (u: number, d: number) => frontPoint(boule, u, d);
const side = (u: number, d: number) => frontPoint(bouleSide, u, d);
const walls = [
  [boule, boule.left, boule.right, 1.16],
  [bouleSide, 0, boule.depth, 0.96],
  [bouleBevel, -2.29, 0, 1.56],
  [bouleWall, -6.384, 0, 1.66],
] as const;

it('reserves the corner, painted bevel and lower gate for one pub, up to the neighbour on Vaartstraat', async () => {
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Augustijnenstraat').map(([name]) => name)).toEqual([
      'In Den Boule',
    ]);
    for (const [site, a, b] of walls)
      for (let u = a; u <= b; u += 0.094) {
        const p = frontPoint(site, u, 0.337);
        expect(hasDisplay(p.x, p.z), String(u)).toBe(true);
      }
    for (const p of [front(0, 1.589), side(8.27, 0.15), side(3.43, 1.578)]) expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('fits three bays under the neon, the tank on the return and the three dormers against the hipped roof', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [16.267, 10.794, 7.552],
    tolerance: 0.012,
    parts: Object.fromEntries(
      [
        'Render',
        'Door',
        'Glass',
        'Casements',
        'Lime',
        'Dormers',
        'Tile',
        'Led',
        'Neon',
        'Enamel',
        'Tank',
        'Murals',
      ].map((n) => ['Boule_' + n, 1]),
    ),
  });
  for (const [p, x, z] of [
    [front(boule.left, 0), 67.375, -164.875],
    [front(boule.right, 0), 76.125, -168.0625],
    [side(boule.depth, 0), 74.3125, -174.25],
  ] as const) {
    expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(0.065);
  }
  const both = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = both;
  });
  const hit = (u: number, y: number, vaartstraat = false) => {
    const yaw = vaartstraat ? bouleSide.yaw - boule.yaw : 0;
    const o = frontPoint({ x: vaartstraat ? boule.right : 0, z: 0.052, yaw }, u, 2);
    return new Raycaster(new Vector3(o.x, y, o.z), new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw))).intersectObject(
      scene,
    )[0];
  };
  for (const step of [-1, 0, 1]) {
    const x = boule.door + step * 2.241;
    expect(hit(x, 1.573).object.name).toBe(step ? 'Boule_Casements' : 'Boule_Door');
    expect(hit(x, 5.451).object.name).toBe('Boule_Casements');
  }
  expect(hit(boule.door, 2.794).object.name).toBe('Boule_Glass');
  expect(hit(boule.door, 7.826).object.name).toBe('Boule_Dormers');
  expect(hit(4.788, 3.493).object.name).toBe('Boule_Enamel');
  const tubes = new Box3().setFromObject(scene.getObjectByName('Boule_Led')!);
  expect(tubes.getCenter(new Vector3()).x).toBeCloseTo(boule.door, 2);
  expect(tubes.max.x - tubes.min.x).toBeCloseTo(3.43, 2);
  expect(tubes.min.y).toBeGreaterThan(3.69);
  expect(hit(-1.895, 3.809).object.name).toBe('Boule_Led');
  for (const u of [1.404, 3.396, 5.386]) expect(hit(u, 2.15, true).object.name).toBe('Boule_Casements');
  for (const u of [1.979, 4.478]) expect(hit(u, 7.828, true).object.name).toBe('Boule_Dormers');
  const tank = hit(3.396, 5.737, true),
    board = hit(3.396, 4.17, true);
  for (const h of [tank, board]) expect(h.object.name).toBe('Boule_Tank');
  expect(board.distance - tank.distance).toBeGreaterThan(0.31);
  both.dispose();
});

it('cuts only the old pub and garden wall once the replacement loads', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model());
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  try {
    const visit = fittedDisplay(boule.file, openings);
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visit.shop.position.y = 20.401;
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
    // Both corners of the generated front, ridge, low west wall and the
    // taller neighbour's eaves and ridge, sampled on the original tile.
    expect(inside(67.375, 28.5625, -164.875)).toBe(true);
    expect(inside(76.125, 28.6875, -168.0625)).toBe(true);
    expect(inside(75.25, 30.6875, -171.0625)).toBe(true);
    expect(inside(60.125, 22.8125, -169.4375)).toBe(true);
    expect(inside(74.3125, 30.8125, -174.25)).toBe(false);
    expect(inside(73.1875, 32.1875, -178.0625)).toBe(false);
    visit.dispose();
    expect(openings.size).toBe(0);
  } finally {
    load.mockRestore();
    uRoomCount.value = old;
  }
});

it('clears the bend, both pavements and the approach to the closed door', () => {
  const nav = playableGrid();
  for (const [site, a, b, nearest] of walls) {
    for (let d = nearest; d <= 5.231; d += 0.05) {
      const left = frontPoint(site, a, d),
        right = frontPoint(site, b, d);
      expect(clearPath(nav, left, right, 0.047), String(d)).toBe(true);
      expect(clearPath(nav, right, left, 0.047), String(d)).toBe(true);
    }
    for (let u = a; u < b; u += 0.13) expect(nav.positionOpen(frontPoint(site, u, 0.065)), String(u)).toBe(false);
  }
  for (let i = -17; i <= 17; i++) {
    const u = boule.door + i * 0.03;
    const across = front(u, 4.59),
      near = front(u, 1.03);
    expect(clearPath(nav, across, near, 0.024)).toBe(true);
    expect(clearPath(nav, near, across, 0.024)).toBe(true);
  }
  const route = [
    front(-9.296, -3.652),
    front(-7.878, 1.536),
    front(-4.007, 4.161),
    front(boule.door, 4.587),
    front(boule.door, 1.142),
    front(3.461, 4.455),
    front(8.558, 6.819),
    side(1.11, 6.583),
    side(3.276, 4.913),
    side(11.286, 4.366),
  ];
  for (let i = 1; i < route.length; i++) expect(clearPath(nav, route[i - 1], route[i])).toBe(true);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/0_0.bin.gz')))(
  'grounds the stone sill above the paved lane at both jambs and the centre',
  async () => {
    const { scene } = await model();
    scene.updateMatrixWorld(true);
    const floor = terrainMesh();
    const level = (u: number, d: number) => {
      const p = front(u, d);
      return floor(p.x, p.z)!;
    };
    const base = level(0, 1);
    expect(base).toBeCloseTo(20.401, 3);
    const door = scene.getObjectByName('Boule_Door')!;
    for (const u of [boule.door - 0.51, boule.door, boule.door + 0.51]) {
      const y = new Raycaster(new Vector3(u, 0.4, 0.26), new Vector3(0, -1, 0)).intersectObject(door)[0].point.y;
      const step = base + y - level(u, 0.26);
      expect(step).toBeGreaterThan(0.059);
      expect(step).toBeLessThan(0.068);
    }
  },
);
