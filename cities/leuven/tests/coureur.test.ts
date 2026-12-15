import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { coureur, coureurLocal, frontPoint } from '../../../shared/fittedFronts.ts';
import { clearPath } from '../../../shared/game.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { left, right, door, depth, house, window: pane, file } = coureur;
const pt = (u: number, d = 0) => frontPoint(coureur, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('fits one address across the gate, house door and parlour window', async () => {
  for (const [u, x, z] of [
    [left, 2104.5625, -1104.625],
    [right, 2099.5, -1111.5625],
  ]) {
    const p = pt(u);
    expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(0.02);
    expect(coureurLocal(x, z).u).toBeCloseTo(u, 1);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Borstelsstraat')).toEqual([
      ['de Coureur', 'Borstelsstraat', 'pub', coureur.x, coureur.z, coureur.yaw, 8.43],
    ]);
    const covered = (u: number) => {
      const a = pt(u);
      return hasDisplay(a.x, a.z);
    };
    expect([left - 0.95, left, door, house, pane, right, right + 0.95].map(covered)).toEqual([
      false,
      true,
      true,
      true,
      true,
      true,
      false,
    ]);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('leaves half the painted gate open to the bicycles and inner doors', async () => {
  const { scene } = await model();
  const parts = [
    'Brick',
    'Tile',
    'Arches',
    'House',
    'Glass',
    'Screen',
    'Mural',
    'Passage',
    'Cycles',
    'Led',
    'Letters',
    'Bar',
  ];
  checkBlender(scene, {
    metres: [8.766, 10.77, 9.672],
    tolerance: 0.012,
    parts: Object.fromEntries(parts.map((kind) => [file + '_' + kind, 1])),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => {
    if (part instanceof Mesh) part.material = mat;
  });
  const ray = (x: number, y: number, d = 3, dx = 0, dz = -1) =>
    new Raycaster(new Vector3(x, y, d), new Vector3(dx, 0, dz)).intersectObject(scene);
  const front = (x: number, y: number) => ray(x, y)[0].object.name;
  expect(front(-3.245, 1.61)).toBe('Coureur_Mural');
  expect(ray(door, 1.626, -0.66, 1, 0)[0].object.name).toBe('Coureur_Mural');
  const lane = ray(door, 1.681);
  expect(lane[0].object.name).toBe('Coureur_Screen');
  expect(lane[0].point.z).toBeCloseTo(-depth, 2);
  expect(lane.some((o) => o.object.name === 'Coureur_Bar')).toBe(true);
  for (const d of [-1.438, -3.838]) {
    const rack = ray(door, 0.418, d - 0.517, -1, 0);
    expect(rack.some((o) => o.object.name === 'Coureur_Cycles')).toBe(true);
  }
  expect(front(house, 1.78)).toBe('Coureur_Glass');
  expect(front(pane, 1.782)).toBe('Coureur_Screen');
  for (const x of [-2.51, house, pane]) {
    for (const sign of [-1, 1]) expect(front(x + 0.269 * sign, 5.127)).toBe('Coureur_Glass');
    expect(front(x, 6.382)).toBe('Coureur_Arches');
  }
  const plaque = Array.from({ length: 61 }, (_, i) => front(-0.949 + i * 0.007, 1.89));
  expect(plaque.filter((n) => n === 'Coureur_Letters').length).toBeGreaterThan(7);
});

it('cuts only the street end of the long roof after loading the new front', async () => {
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
    visit.shop.position.y = 26.163;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const frame = uRooms.value[old],
      size = uRoomSize.value[old];
    const centre = coureurLocal(frame.x, frame.y);
    expect(centre.u).toBeCloseTo((left + right) / 2, 3);
    expect(centre.v).toBeCloseTo(0, 3);
    expect(size.x).toBeGreaterThan((right - left) / 2);
    expect(size.x).toBeLessThan((right - left) / 2 + 0.11);
    expect(size.z).toBeGreaterThan(36);
    expect(size.w).toBeGreaterThan(depth);
    expect(size.w).toBeLessThan(9.12);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('walks both approaches and the cycle entrance while blocking the door leaf, bicycles and house', () => {
  const nav = playableGrid();
  expect(nav.positionOpen({ x: 2105.25, z: -1110.47 })).toBe(true);
  for (let i = 0; i <= 22; i++) {
    const d = i * 0.05;
    expect(clearPath(nav, pt(-4.1, 1.23 + d), pt(4.2, 1.23 + d), 0.04)).toBe(true);
    expect(clearPath(nav, pt(14, 2.52 + d), pt(-13, 2.52 + d), 0.04)).toBe(true);
  }
  for (let i = -8; i <= 8; i++) {
    const u = door + i * 0.05;
    expect(clearPath(nav, pt(u, 2.9), pt(u, -5.7), 0.025)).toBe(true);
  }
  for (const [u, d] of [
    [-3.35, 0],
    [-3.529, -1.438],
    [-3.529, -3.838],
    [-1.07, -0.73],
    [-0.747, 0.17],
    [house, 0.213],
    [pane, 0],
    [door, -depth],
    [-2.85, -depth],
  ]) {
    expect(nav.positionOpen(pt(u, d)), [u, d].join(',')).toBe(false);
  }
});
