import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath } from '../../../shared/game.ts';
import { groenveld as cafe, groenveldSide, groenveldCorner, frontPoint } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'Groenveld.glb')).buffer, '');
const front = (u: number, d: number) => frontPoint(cafe, u, d);
const side = (u: number, d: number) => frontPoint(groenveldSide, u, d);
const corner = (u: number, d: number) => frontPoint(groenveldCorner, u, d);
const walls = [
  [front, cafe.left, cafe.right, 2.82],
  [corner, 0, 1.706, 1.38],
  [side, 0, cafe.depth, 1.23],
] as const;

it('reserves the hall, café door, corner light and both Tervuursesteenweg bays for one shop', async () => {
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Groenveldstraat').map(([name]) => name)).toEqual([
      'Cafe Groenveld',
    ]);
    for (const [at, a, b] of walls)
      for (let u = a; u <= b; u += 0.091) {
        const p = at(u, 0.372);
        expect(hasDisplay(p.x, p.z), String(u)).toBe(true);
      }
    for (const p of [front(-11.712, 0.38), side(13.811, 0.191), side(4, 1.48)])
      expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('fits the stone reveals, deep panes, two name boards and bench to the three street faces', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [19.388, 11.025, 22.407],
    tolerance: 0.013,
    parts: Object.fromEntries(
      [
        'Banner',
        'Bar',
        'Bench',
        'Brick',
        'Canvas',
        'Door',
        'Fascia',
        'Frame',
        'Gable',
        'Glass',
        'Hall',
        'Led',
        'Screen',
        'Stone',
        'Tile',
        'Windows',
      ].map((n) => ['Groenveld_' + n, 1]),
    ),
  });
  for (const [p, x, z] of [
    [front(cafe.left, 0), -1207.75, 349.75],
    [front(cafe.right, 0), -1214.5, 334.5625],
    [side(0, 0), -1216.0625, 333.875],
    [side(cafe.depth, 0), -1227.4375, 338.0625],
  ] as const)
    expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(0.014);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = both;
  });
  const ray = (u: number, y: number, face = front) => {
    const yaw = face === side ? groenveldSide.yaw - cafe.yaw : face === corner ? groenveldCorner.yaw - cafe.yaw : 0;
    const o = frontPoint(
      { x: face === side ? 8.01 : face === corner ? cafe.right : 0, z: face === side ? -1.15 : 0, yaw },
      u,
      3,
    );
    return new Raycaster(new Vector3(o.x, y, o.z), new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw))).intersectObject(
      scene,
    );
  };
  const hit = (u: number, y: number, face = front) => ray(u, y, face)[0].object.name;
  expect(hit(-8.237, 3.54)).toBe('Groenveld_Hall');
  expect(hit(-6.105, 1.227)).toBe('Groenveld_Stone');
  expect(hit(-2.141, 0.879)).toBe('Groenveld_Bench');
  expect(hit(cafe.door, 1.463)).toBe('Groenveld_Door');
  for (const k of [-1, 1]) expect(hit(cafe.door + 0.32 * k, 2.491)).toBe('Groenveld_Glass');
  expect(hit(cafe.door, 3.387)).toBe('Groenveld_Canvas');
  for (const h of [6.232, 8.57]) expect(hit(1.727, h)).toBe('Groenveld_Banner');
  expect(hit(1.727, 9.713)).toBe('Groenveld_Gable');
  for (const x of [-1.912, 4.613]) {
    const hits = ray(x, 1.901);
    expect(hits[0].object.name).toBe('Groenveld_Screen');
    const pane = hits.find((h) => h.object.name === 'Groenveld_Glass')!;
    expect(pane.distance - hits[0].distance).toBeGreaterThan(0.53);
  }
  expect(hit(0.853, 1.974, corner)).toBe('Groenveld_Glass');
  expect(hit(6.141, 1.146, side)).toBe('Groenveld_Door');
  expect(hit(6.141, 3.991, side)).toBe('Groenveld_Fascia');
  for (const u of [2.474, 6.163, 9.784]) expect(hit(u, 5.548, side)).toBe('Groenveld_Gable');
  const bench = new Box3().setFromObject(scene.getObjectByName('Groenveld_Bench')!);
  expect(bench.max.x).toBeLessThan(cafe.door - 1.42);
  expect(bench.max.x - bench.min.x).toBeCloseTo(5.94, 2);
  const screen = new Box3().setFromObject(scene.getObjectByName('Groenveld_Frame')!);
  expect(screen.getCenter(new Vector3()).x).toBeCloseTo(cafe.screen, 3);
  expect(screen.max.z).toBeCloseTo(2.486, 3);
  // The old generated ridge overhangs its own footprint. Continue the
  // adjoining roof over the back edge of the hall beneath the same cut.
  for (const [x, z] of [
    [-0.67, -18.96],
    [-2.15, -19.439],
    [6.951, -13.785],
  ]) {
    const hits = new Raycaster(new Vector3(x, 14, z), new Vector3(0, -1, 0)).intersectObject(
      scene.getObjectByName('Groenveld_Tile')!,
    );
    expect(hits.length, String(x)).toBeGreaterThan(0);
    expect(hits[0].point.y).toBeGreaterThan(5.43);
  }
  both.dispose();
});

it('removes the old gable and hall together without cutting the next street elevations', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model());
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  try {
    const visit = fittedDisplay(cafe.file, openings);
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visit.shop.position.y = 40.845;
    uRoomCount.value = uRooms.value.length - 2;
    for (const open of openings) open();
    expect(uRoomCount.value).toBe(uRooms.value.length - 2);
    uRoomCount.value = old;
    for (const open of openings) open();
    expect(uRoomCount.value).toBe(old + 3);
    const inside = (x: number, y: number, z: number) =>
      [old, old + 1, old + 2].some((i) => {
        const f = uRooms.value[i],
          size = uRoomSize.value[i],
          dx = x - f.x,
          dz = z - f.y,
          d = dx * f.z + dz * f.w;
        return y > size.y && y < size.z && d > -size.w && d < 0.44 && Math.abs(dx * f.w - dz * f.z) < size.x;
      });
    // Original corners, rear meeting hall and both ends of the old ridge.
    for (const [x, y, z] of [
      [-1207.75, 48.1875, 349.75],
      [-1214.5, 48.1875, 334.5625],
      [-1216.0625, 48.1875, 333.875],
      [-1227.4375, 48.1875, 338.0625],
      [-1226.5625, 48.1875, 355.75],
      [-1212.125, 50.5625, 341.875],
      [-1228, 50.5625, 347.6875],
    ])
      expect(inside(x, y, z), String(x)).toBe(true);
    for (const [x, y, z] of [
      [-1206.125, 47.0625, 349.25],
      [-1233.8125, 46.3125, 340.4375],
      [-1228.375, 48.5625, 339.375],
    ])
      expect(inside(x, y, z)).toBe(false);
    visit.dispose();
    expect(openings.size).toBe(0);
  } finally {
    load.mockRestore();
    uRoomCount.value = old;
  }
});

it('keeps walkers outside the bench, screen and cabinets with a clear path to the café door and around the corner', () => {
  const nav = playableGrid();
  for (const [at, a, b, nearest] of walls) {
    for (let d = nearest; d <= 4.79; d += 0.05) {
      const left = at(a, d),
        right = at(b, d);
      expect(clearPath(nav, left, right, 0.047), String(d)).toBe(true);
      expect(clearPath(nav, right, left, 0.047), String(d)).toBe(true);
    }
    for (let u = a; u < b; u += 0.13) expect(nav.positionOpen(at(u, 0.065)), String(u)).toBe(false);
  }
  for (let d = 1.09; d <= 2.812; d += 0.047)
    expect(clearPath(nav, front(-6.147, d), front(5.528, d), 0.043)).toBe(true);
  for (let u = -5.85; u <= -0.157; u += 0.091) expect(nav.positionOpen(front(u, 0.53))).toBe(false);
  for (let d = 0.18; d < 2.421; d += 0.055) expect(nav.positionOpen(front(cafe.screen, d))).toBe(false);
  for (const u of [-7.502, -6.849]) expect(nav.positionOpen(front(u, 0.453))).toBe(false);
  for (let i = -19; i <= 19; i++) {
    const u = cafe.door + i * 0.029,
      across = front(u, 5.095),
      near = front(u, 0.724);
    expect(clearPath(nav, across, near, 0.021)).toBe(true);
    expect(clearPath(nav, near, across, 0.021)).toBe(true);
  }
  const route = [
    front(-16.074, 4.772),
    front(-10.303, 4.326),
    front(-5.269, 4.033),
    front(cafe.door, 9.248),
    front(cafe.door, 1.091),
    front(4.385, 2.014),
    front(5.259, 4.311),
    corner(0.806, 7.593),
    corner(0.86, 2.842),
    side(4.373, 6.596),
    side(6.074, 2.869),
    side(14.448, 3.529),
  ];
  for (let i = 1; i < route.length; i++) expect(clearPath(nav, route[i - 1], route[i])).toBe(true);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/-2_-1.bin.gz')))(
  'grounds the bench, windbreak and sill on the sloping pavement',
  async () => {
    const { scene } = await model();
    scene.updateMatrixWorld(true);
    const floor = terrainMesh();
    const level = (u: number, d: number) => {
      const p = front(u, d);
      return floor(p.x, p.z)!;
    };
    const base = level(0, 1);
    expect(base).toBeCloseTo(40.845, 3);
    const sill = scene.getObjectByName('Groenveld_Door')!;
    for (const u of [cafe.door - 0.55, cafe.door, cafe.door + 0.55]) {
      const y = new Raycaster(new Vector3(u, 0.4, 0.24), new Vector3(0, -1, 0)).intersectObject(sill)[0].point.y;
      const step = base + y - level(u, 0.24);
      expect(step).toBeGreaterThan(0.05);
      expect(step).toBeLessThan(0.08);
    }
    for (const [name, points] of [
      [
        'Bench',
        [-5.704, -3.936, -2.082, -0.32].flatMap((x) => [
          [x, 0.182],
          [x, 0.662],
        ]),
      ],
      ['Frame', [0.116, 1.246, 2.411].map((d) => [cafe.screen, d])],
    ] as const) {
      const part = scene.getObjectByName('Groenveld_' + name)!;
      for (const [u, d] of points) {
        const y = level(u, d) - base;
        const foot = new Raycaster(new Vector3(u, -1, d), new Vector3(0, 1, 0)).intersectObject(part)[0];
        const top = new Raycaster(new Vector3(u, 2, d), new Vector3(0, -1, 0)).intersectObject(part)[0];
        expect(foot.point.y).toBeLessThan(y);
        expect(top.point.y).toBeGreaterThan(y + 0.38);
      }
    }
  },
);
