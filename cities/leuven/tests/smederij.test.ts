import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { smederij as site, fittedFrontSteps, fittedFrontFixtures, frontPoint } from '../../../shared/fittedFronts.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer, '');
const p = (u: number, d = 0) => frontPoint(site, u, d);

const { left, right, door } = site;
it('fits two adjoining fronts on one Warotstraat pin and reserves the returns down both alleys', async () => {
  const corner = p(left),
    end = p(right);
  expect(Math.hypot(corner.x + 4092.3125, corner.z + 2013.125)).toBeLessThan(0.028);
  expect(Math.hypot(end.x + 4081.6875, end.z + 2009.25)).toBeLessThan(0.023);
  expect(right - left).toBeCloseTo(11.31, 3);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, , , x, z]) => x === site.x && z === site.z)).toEqual([
      ['De Smederij', 'Warotstraat', 'restaurant', site.x, site.z, site.yaw, right - left],
    ]);

    for (const { x, z } of [corner, end, p(door), p(0), p(left, -4.5), p(right, -12), p(1.195, -19.2)])
      expect(hasDisplay(x, z)).toBe(true);
    for (const { x, z } of [p(left - 1.6, -4.5), p(right + 1.6, -12), p(door, 1.3)])
      expect(hasDisplay(x, z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});
it('has staggered metalwork crossing both façades, an open display, raised threshold and stepped gable', async () => {
  const { scene } = await model();
  const names = 'Anchor Brick Door Footway Glass Led Letters Print Racks Ramp Room Screen Signs Slate Stone Tile'.split(
    ' ',
  );
  checkBlender(scene, {
    metres: [14.956, 9.89, 20.734],
    tolerance: 0.011,
    parts: Object.fromEntries(names.map((k) => [site.file + '_' + k, 1])),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const hit = (u: number, y: number, d = 1.84, a = 0) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(-Math.sin(a), 0, -Math.cos(a))).intersectObject(scene);
  const part = (u: number, y: number) => hit(u, y)[0].object.name;

  expect(part(-3.519, 1.446)).toBe('Smederij_Print');
  for (const u of [-3.627, -1.689, -0.842]) expect(part(u, 4.323)).toBe('Smederij_Glass');
  expect(part(-1.274, 1.37)).toBe('Smederij_Screen');
  expect(part(2.506, 1.293)).toBe('Smederij_Screen');
  expect(hit(2.506, 0.876).some((h) => h.object.name === 'Smederij_Room')).toBe(true);
  expect(part(door, 0.747)).toBe('Smederij_Screen');
  expect(hit(door, 0.747)[0].point.z).toBeCloseTo(-0.155, 3);
  expect(part(5.073, 1.5)).toBe('Smederij_Door');
  expect(part(3.836, 7.011)).toBe('Smederij_Brick');
  expect(hit(5.619, 7.011)).toHaveLength(0);
  expect(part(5.619, 5.336)).toBe('Smederij_Brick');
  expect(hit(-5.83, 0.571, 1.091, -Math.PI / 2)[0].object.name).toBe('Smederij_Signs');
  for (const u of [-2.445, -1.323, -0.152, 0.826, 1.862, 2.829, 3.681, 4.382]) {
    const letter = scene.getObjectByName('Smederij_Letters')!;
    const rays = Array.from({ length: 64 }, (_, i) =>
      new Raycaster(
        new Vector3(u - 0.182 + 0.052 * (i % 8), 2.709 + 0.1 * Math.floor(i / 8), 1),
        new Vector3(0, 0, -1),
      ).intersectObject(letter),
    );
    expect(rays.filter((h) => h.length).length, 'letter ' + u).toBeGreaterThan(5);
  }
  for (const d of [0.052, 0.28, 0.61, 0.914, 1.146]) {
    const t = p(door, d);
    const ramp = new Raycaster(new Vector3(door, 1, d), new Vector3(0, -1, 0)).intersectObject(scene)[0];
    expect(ramp.object.name).toBe(d < 0.064 ? 'Smederij_Stone' : 'Smederij_Ramp');
    expect(Math.abs(site.base + ramp.point.y - fittedFrontSteps(t.x, t.z)!)).toBeLessThan(0.009);
  }
});

it('keeps the path clear past the board and racks, onto the ramp and through the west passage', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    expect(clearPath(grid, { x: -4089.49, z: -2007.83 }, p(door, 1.92), 0.055)).toBe(true);
    for (let i = 0; i <= 24; i++) {
      const d = 2.017 + 0.05 * i,
        u = door - 0.387 + 0.032 * i;
      expect(clearPath(grid, p(-7.15, d), p(8.405, d), 0.024), 'footway ' + d).toBe(true);
      expect(clearPath(grid, p(u, 0.477), p(u, 3.12), 0.024), 'ramp ' + u).toBe(true);
      const west = -6.358 + 0.05 * i;
      expect(clearPath(grid, p(west, -5.511), p(west, 3.107), 0.024), 'west ' + west).toBe(true);
    }
    for (const pt of [p(door), p(left, -6.414), p(right, -6.714), p(-4.388, 1.091), p(-0.403, 0.617), p(4.597, 0.616)])
      expect(grid.positionOpen(pt)).toBe(false);
    for (let i = 0; i <= 113; i++) expect(grid.positionOpen(p(left + i * 0.1))).toBe(false);
  }
});
it('removes the overlapping tile block and pitched roof only after the restaurant loads', async () => {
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
    visit.shop.position.y = site.base;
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
      [left, -0.03],
      [right, 0.02],
      [-4.46, -19.22],
      [6.9, -19.2],
    ])
      expect(inside(u, d)).toBe(true);
    for (const [u, d] of [
      [-7.11, -1.86],
      [right + 0.3, 0],
      [1.195, -19.55],
    ])
      expect(inside(u, d)).toBe(false);
    expect(size.z).toBeGreaterThan(40.1875);
    expect(size.z).toBeLessThan(40.36);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});
