import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { fittedFrontFixtures, frontPoint, nieuwstraat as site, nieuwBlock } from '../../../shared/fittedFronts.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer, '');
const p = (u: number, d = 0) => frontPoint(nieuwBlock, u, d);
const { door, landing, front } = nieuwBlock;

it('fits both projections of GRB 1682358 and keeps the address separate from the showroom', async () => {
  for (const [i, x, z] of [
    [0, 3748.516, 1657.339],
    [1, 3747.036, 1654.145],
    [2, 3744.229, 1653.074],
    [3, 3743.288, 1655.607],
    [4, 3741.128, 1654.825],
    [5, 3740.494, 1656.515],
    [7, 3739.451, 1656.459],
    [8, 3738.399, 1656.941],
    [10, 3736.566, 1657.312],
    [11, 3732.957, 1659.253],
    [12, 3732.184, 1661.3],
    [17, 3727.004, 1663.806],
    [23, 3729.4, 1668.833],
    [24, 3742.529, 1673.689],
  ]) {
    const q = p(front[i][0], front[i][1]);
    expect(Math.hypot(q.x - x, q.z - z), String(i)).toBeLessThan(0.031);
  }
  expect(front[2][0] - front[1][0]).toBeCloseTo(3.0, 1);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, , , x, z]) => x === site.x && z === site.z)).toEqual([
      ['Meggylicious Taart Boutique', 'Nieuwstraat', 'pastry', site.x, site.z, site.yaw, 3.009],
    ]);
    for (const u of [-3.44, 11.73]) {
      for (const d of [0, -5, -9, -14, -16.56]) {
        const q = frontPoint(site, u, d);
        expect(hasDisplay(q.x, q.z)).toBe(true);
      }
    }
    for (const u of [0, 4.117, 7.601]) {
      for (const d of [0, -16.56]) {
        const q = frontPoint(site, u, d);
        expect(hasDisplay(q.x, q.z)).toBe(true);
      }
    }
    for (const q of [p(6.161, 4.33), p(-10.2, -8.137), p(-6.051, 7.538)]) expect(hasDisplay(q.x, q.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('puts the unsigned doorway under the stair balcony, with tile samples around the far gable', async () => {
  const { scene } = await model();
  const names =
    'Bin Brick Door Dormers Fence Forecourt Frames Glass Letters Metal Planters Privet Render Roundels Screen Showroom Tile Trees'.split(
      ' ',
    );
  checkBlender(scene, {
    metres: [18.817, 11.772, 22.716],
    tolerance: 0.005,
    parts: Object.fromEntries(names.map((k) => [site.file + '_' + k, 1])),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const ray = (x: number, y: number, d = 10, a = 0) => {
    const delta = nieuwBlock.yaw - site.yaw;
    const origin = new Vector3(x, y, d).applyAxisAngle(new Vector3(0, 1, 0), delta);
    return new Raycaster(origin, new Vector3(-Math.sin(a + delta), 0, -Math.cos(a + delta))).intersectObject(scene);
  };
  const hit = (...args: Parameters<typeof ray>) => ray(...args)[0];
  const frontDoor = hit(door + Math.SQRT2, 1.492, landing + Math.SQRT2, Math.PI / 4);
  expect(frontDoor.object.name).toBe('Nieuwstraat_Door');
  expect(frontDoor.distance).toBeCloseTo(2, 1);
  expect(hit(5.713, 3.151, 0.11).object.name).toBe('Nieuwstraat_Metal');
  for (const [x, y] of [
    [2.917, 3.315],
    [2.927, 6.421],
    [8.965, 7.381],
  ])
    expect(hit(x, y).object.name).toBe('Nieuwstraat_Roundels');
  for (const x of [4.844, 7.393]) expect(hit(x, 1.478).object.name).toBe('Nieuwstraat_Trees');
  expect(hit(4.713, 0.731, -0.078).object.name).toBe('Nieuwstraat_Bin');
  expect(hit(1.131, 1.247).object.name).toBe('Nieuwstraat_Fence');
  expect(hit(0.509, 7.348).object.name).toBe('Nieuwstraat_Glass');
  expect(hit(0.509, 6.476).object.name).toBe('Nieuwstraat_Render');
  const ledge = new Vector3(8.308, 11, -5.614).applyAxisAngle(new Vector3(0, 1, 0), nieuwBlock.yaw - site.yaw);
  const seal = new Raycaster(ledge, new Vector3(0, -1, 0)).intersectObject(scene)[0];
  expect(seal.object.name).toBe('Nieuwstraat_Brick');
  expect(seal.point.y).toBeCloseTo(3.148, 3);
  const showroom = ray(18, 1.459, -12.45, Math.PI / 2);
  expect(showroom[0].object.name).toBe('Nieuwstraat_Screen');
  expect(showroom.some((q) => q.object.name === 'Nieuwstraat_Showroom')).toBe(true);
  const letters = scene.getObjectByName('Nieuwstraat_Letters') as Mesh;
  expect(letters.geometry.boundingBox!.max.z).toBeLessThan(-10);
});

it('leaves room beside the screens, between the two trees, and past both ends of the building', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let i = 0; i < 25; i++) {
      const d = 5.978 + i * 0.032;
      expect(clearPath(grid, p(-1.75, d), p(12.52, d), 0.023), 'across ' + d).toBe(true);
      const u = 5.913 + i * 0.036;
      expect(clearPath(grid, p(u, 7.712), p(u, -1.384), 0.023), 'door ' + u).toBe(true);
      const gap = 2.962 + i * 0.023;
      expect(clearPath(grid, p(2.57, gap), p(6.183, gap), 0.023), 'side ' + gap).toBe(true);
      const street = -17.791 - i * 0.024;
      expect(clearPath(grid, p(-5.117, street), p(17.701, street), 0.023), 'rear ' + street).toBe(true);
    }
    expect(clearPath(grid, { x: 3746.07, z: 1652.87 }, p(2.561, 4.182), 0.023)).toBe(true);
    expect(clearPath(grid, p(2.561, 4.182), p(2.57, 3.17), 0.023)).toBe(true);
    expect(clearPath(grid, p(15.022, -18.111), p(15.022, 5.641), 0.023)).toBe(true);
    for (const [x, d] of [
      ...front,
      [door, landing],
      [4.844, 2.294],
      [7.393, 2.294],
      [4.852, 0.59],
      [7.487, 0.59],
      [4.785, -0.62],
      [8.094, -0.826],
      [9.983, 1.037],
      [3.604, 4.641],
      [-1.935, 5.408],
    ])
      expect(grid.positionOpen(p(x, d)), x + ',' + d).toBe(false);
  }
});

it('replaces only the old city block once the model has loaded', async () => {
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
    visit.shop.position.y = 49.783;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 1);
    const frame = uRooms.value[old],
      size = uRoomSize.value[old];
    const inside = (u: number, d: number) => {
      const { x, z } = frontPoint(site, u, d);
      const back = (x - frame.x) * frame.z + (z - frame.y) * frame.w;
      return Math.abs((x - frame.x) * frame.w - (z - frame.y) * frame.z) < size.x && back < 0.44 && back > -size.w;
    };

    for (const [u, d] of [
      [-3.44, 0],
      [-3.39, -16.56],
      [11.73, -16.49],
      [11.68, 0.08],
      [0, 0],
    ])
      expect(inside(u, d)).toBe(true);
    for (const [u, d] of [
      [-3.63, 0],
      [0, -16.702],
      [12, 0],
      [0, 0.62],
    ])
      expect(inside(u, d)).toBe(false);
    expect(size.z).toBeGreaterThan(55.2);
    expect(size.z).toBeLessThan(56.34);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});
