import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { colpaert as site, colpaertLocal, fittedFrontFixtures, frontPoint } from '../../../shared/fittedFronts.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer, '');
const p = (u: number, d = 0) => frontPoint(site, u, d);
const { left, corner, side, end, depth, setback, doorU, doorD, doorAngle, sideAngle } = site;
const lane = (u: number, d: number) =>
  p(
    side + u * Math.cos(sideAngle) + d * Math.sin(sideAngle),
    -setback - u * Math.sin(sideAngle) + d * Math.cos(sideAngle),
  );
const approach = (d: number) => p(doorU + d * Math.sin(doorAngle), doorD + d * Math.cos(doorAngle));

it('fits the garage and both ends of the 1.88 m corner, retaining one shop for the whole return', async () => {
  for (const [u, d, x, z] of [
    [left, 0, -1895.9375, -3034.875],
    [corner, 0, -1897.8125, -3045.75],
    [side, -setback, -1898.9375, -3047.25],
  ]) {
    const pt = p(u, d);
    expect(Math.hypot(pt.x - x, pt.z - z)).toBeLessThan(0.026);
    expect(colpaertLocal(x, z).u).toBeCloseTo(u, 1);
  }
  expect(Math.hypot(side - corner, setback)).toBeCloseTo(1.88, 2);
  expect(approach(0)).toEqual(p((corner + side) / 2, -setback / 2));
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Onze-Lieve-Vrouwplein')).toEqual([
      ['Fietsen Colpaert', 'Onze-Lieve-Vrouwplein', 'bicycle', site.x, site.z, site.yaw, 8.8],
    ]);
    for (const { x, z } of [
      p(left),
      p(corner),
      p(doorU, doorD),
      p(4.82, 0.32),
      p(side, -setback),
      lane(1.715, 0),
      p(end, -depth),
    ])
      expect(hasDisplay(x, z)).toBe(true);
    for (const { x, z } of [p(left - 1.2), p(1, 2.4), lane(4.87, 1.22)]) expect(hasDisplay(x, z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('keeps the garage clear, groups the three displays around a single wood door and retains a blind upper bay', async () => {
  const { scene } = await model();
  const parts = [
    'Brick',
    'Cycles',
    'Door',
    'Frames',
    'Garage',
    'Glass',
    'Helmets',
    'Led',
    'Letters',
    'Masonry',
    'Paving',
    'Posts',
    'Roof',
    'Screen',
    'Sills',
    'Stock',
  ];
  checkBlender(scene, {
    metres: [14.808, 8.678, 13.414],
    tolerance: 0.011,
    parts: Object.fromEntries(parts.map((k) => [site.file + '_' + k, 1])),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const ray = (u: number, y: number, d = 1.89, a = 0) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(-Math.sin(a), 0, -Math.cos(a))).intersectObject(scene);
  const front = (u: number, y: number) => ray(u, y)[0];
  for (const u of [-6.027, -5.612, -4.8, -3.69]) expect(front(u, 2.149).object.name).toBe('Colpaert_Garage');
  for (const u of [-1.16, 2.394]) {
    expect(front(u, 1.57).object.name).toBe('Colpaert_Screen');
    expect(front(u, 1.57).point.z).toBeLessThan(-0.087);
    expect(front(u, 0.721).object.name).toBe('Colpaert_Sills');
  }
  expect(front(-2.086, 0.874).object.name).toBe('Colpaert_Letters');
  expect(front(4.114, 4.117).object.name).toBe('Colpaert_Letters');
  const normal = (x: number, d: number, a: number, y: number) => ray(x + Math.sin(a), y, d + Math.cos(a), a)[0];
  expect(normal(doorU, doorD, doorAngle, 1.412).object.name).toBe('Colpaert_Screen');
  expect(normal(doorU, doorD, doorAngle, 1.271).object.name).toMatch(/Colpaert_(Door|Letters)/);
  expect(
    normal(side + 1.609 * Math.cos(sideAngle), -setback - 1.609 * Math.sin(sideAngle), sideAngle, 1.61).object.name,
  ).toBe('Colpaert_Screen');
  for (const u of [-4.56, -1.35, 2.88]) expect(front(u, 4.917).object.name).toBe('Colpaert_Glass');
  expect(front(0.623, 4.917).object.name).toBe('Colpaert_Brick');
  const bicycles = Array.from(
    { length: 156 },
    (_, i) => ray(1.502 + 0.013 * i, 1.221).find((h) => h.object.name !== 'Colpaert_Screen')?.object.name,
  );
  expect(bicycles.filter((n) => n === 'Colpaert_Cycles').length).toBeGreaterThan(12);
});

it('preserves 1.20 m on both pavements plus the way from the original link to the corner step', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    expect(grid.positionOpen({ x: -1893.11, z: -3042.06 })).toBe(true);
    expect(clearPath(grid, { x: -1893.11, z: -3042.06 }, p(3.794, 1.985), 0.024)).toBe(true);
    expect(clearPath(grid, p(3.794, 1.985), approach(0.817), 0.024)).toBe(true);
    for (let i = 0; i <= 24; i++) {
      const d = 0.762 + i * 0.05;
      expect(clearPath(grid, p(-6.413, d), p(5.4, d), 0.023)).toBe(true);
      expect(clearPath(grid, lane(0.237, d), lane(5.887, d), 0.023)).toBe(true);
    }
    for (const u of [-2.096, 1.428, 5.394]) expect(grid.positionOpen(p(u, 2.492))).toBe(false);
    for (const point of [
      p(-4.81),
      p(-1.16),
      p(2.382),
      p(corner),
      p(doorU, doorD),
      p(side, -setback),
      lane(1.609, 0),
      lane(4.151, 0),
      p(end, -depth),
    ])
      expect(grid.positionOpen(point)).toBe(false);
  }
});

it('clears both tile walls and the crossing gable only when Colpaert has loaded', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model());
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const visit = fittedDisplay(site.file, openings);
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visit.shop.position.y = 29.316;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const frame = uRooms.value[old],
      size = uRoomSize.value[old];
    const inside = (u: number, d: number) => {
      const { x, z } = p(u, d);
      const back = (x - frame.x) * frame.z + (z - frame.y) * frame.w;
      return Math.abs((x - frame.x) * frame.w - (z - frame.y) * frame.z) < size.x && back < 0.44 && back > -size.w;
    };
    for (const [u, d] of [
      [left, -0.02],
      [corner, 0],
      [side, -setback],
      [end, -depth],
      [4.82, 0.32],
      [-1.24, -0.93],
      [7.56, -8.173],
    ])
      expect(inside(u, d)).toBe(true);
    for (const [u, d] of [
      [-6.827, 0],
      [12.13, -7.04],
      [-0.86, -15.2],
      [-7.38, -2.12],
    ])
      expect(inside(u, d)).toBe(false);
    expect(size.z).toBeGreaterThan(37.25);
    expect(size.z).toBeLessThan(37.4);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});
