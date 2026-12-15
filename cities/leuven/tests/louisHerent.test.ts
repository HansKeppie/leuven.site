import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { louis as site, fittedFrontFixtures, frontPoint } from '../../../shared/fittedFronts.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer, '');
const p = (u: number, d = 0) => frontPoint(site, u, d);

const { left, right, door } = site;

const side = (t: number, offset = 0) =>
  p(
    left - Math.cos(site.west) * t + Math.sin(site.west) * offset,
    Math.sin(site.west) * t + Math.cos(site.west) * offset,
  );
it('places the two balcony bays over the existing shop and reserves the angled return', async () => {
  const corner = p(left),
    end = p(right);
  expect(Math.hypot(corner.x + 2276.6875, corner.z + 2380.375)).toBeLessThan(0.011);
  expect(Math.hypot(end.x + 2270.25, end.z + 2391.125)).toBeLessThan(0.009);
  expect(right - left).toBeCloseTo(12.53, 3);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, , , x, z]) => x === site.x && z === site.z)).toEqual([
      ['Louis Delhaize', 'Kouterstraat', 'supermarket', site.x, site.z, site.yaw, right - left],
    ]);

    for (const { x, z } of [
      corner,
      end,
      p(door),
      p(1.63),
      p(7.886),
      side(6.991),
      side(12.472),
      p(8.643, 3.713),
      p(11.775, 5.25),
    ])
      expect(hasDisplay(x, z)).toBe(true);
    for (const { x, z } of [side(7.574, 1.017), p(1.758, 2.658), p(5.641, 3.287)]) expect(hasDisplay(x, z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});
it('has doors and stock under two glass balconies, a separate green sign on timber and two breakfast panels', async () => {
  const { scene } = await model();
  const names =
    'Balcony Beams Brick Cycles Door Flags Footway Glass Grass Led Letters Posts Prints Rails Return Screen Shelves Timber'.split(
      ' ',
    );
  checkBlender(scene, {
    metres: [24.714, 8.006, 24.336],
    tolerance: 0.011,
    parts: Object.fromEntries(names.map((k) => [site.file + '_' + k, 1])),
  });
  // The bank below the green flag runs diagonally in the water tile.
  // Keep the new path and both beds back from its edge.
  for (const name of ['Footway', 'Grass', 'Flags']) {
    const mesh = scene.getObjectByName(site.file + '_' + name) as Mesh;
    const points = mesh.geometry.getAttribute('position');
    const v = new Vector3();
    let gap = Infinity;
    for (let i = 0; i < points.count; i++) {
      v.fromBufferAttribute(points, i).applyMatrix4(mesh.matrixWorld);
      if (v.z >= 9.53 && v.z <= 12.79) gap = Math.min(gap, 5.54 - ((v.z - 9.53) * 1.18) / 3.26 - v.x);
    }
    expect(gap, name).toBeGreaterThan(0.184);
  }
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const hit = (u: number, y: number, d = 1.84, a = 0) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(-Math.sin(a), 0, -Math.cos(a))).intersectObject(scene);
  const part = (u: number, y: number) => hit(u, y)[0].object.name;

  expect(part(door + 0.328, 1.511)).toBe('LouisHerent_Screen');
  expect(hit(door + 0.328, 1.511)[0].point.z).toBeCloseTo(-0.085, 3);
  expect(hit(door + 0.328, 1.511).some((o) => o.object.name === 'LouisHerent_Shelves')).toBe(true);
  expect(part(door, 2.453)).toBe('LouisHerent_Door');
  expect(part(1.631, 1.361)).toBe('LouisHerent_Door');
  expect(part(2.981, 0.716)).toBe('LouisHerent_Timber');
  expect(part(2.998, 1.761)).toBe('LouisHerent_Letters');
  expect(part(4.679, 0.819)).toBe('LouisHerent_Prints');
  expect(part(7.771, 1.398)).toBe('LouisHerent_Timber');
  for (const u of [-2.848, 5.132]) {
    expect(part(u, 3.17)).toBe('LouisHerent_Beams');
    expect(part(u, 4.244)).toBe('LouisHerent_Screen');
    expect(hit(u, 5.628)[0].point.z).toBeLessThan(-1.862);
  }
  expect(part(3.627, 4.827)).toBe('LouisHerent_Beams');
  for (const [u, d] of [
    [-3.72, 0.827],
    [site.flag.u, site.flag.d],
  ])
    expect(hit(u, 1.52, d + 0.214)[0].object.name).toBe('LouisHerent_Flags');
  for (const u of site.posts) expect(hit(u, 0.366, 4.885)[0].object.name).toBe('LouisHerent_Posts');
  const a = site.west,
    t = 6.708;
  const fromSide = (y: number) =>
    hit(left - t * Math.cos(a) + 2 * Math.sin(a), y, t * Math.sin(a) + 2 * Math.cos(a), a);
  expect(fromSide(0.992)[0].object.name).toBe('LouisHerent_Prints');
  expect(fromSide(5.691)[0].object.name).toBe('LouisHerent_Glass');
});
it('keeps the path, doors and forecourt accessible while protecting flags, bollards and shop walls', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    expect(clearPath(grid, { x: -2270.97, z: -2382.15 }, p(door, 0.692), 0.028)).toBe(true);
    for (let i = 0; i <= 24; i++) {
      const shift = 0.05 * i,
        u = door - 0.6 + shift;
      expect(clearPath(grid, p(-4.749, 1.857 + shift), p(7.5, 1.857 + shift), 0.03), 'court ' + shift).toBe(true);
      expect(clearPath(grid, p(u, 3.073), p(u, 0.504), 0.03), 'door ' + u).toBe(true);
      expect(clearPath(grid, p(1.036 + shift, 3.482), p(1.036 + shift, 14.515), 0.03), 'path ' + shift).toBe(true);
      expect(clearPath(grid, p(-15, 15.11 + shift), p(13.357, 15.11 + shift), 0.03), 'street ' + shift).toBe(true);
    }
    for (const a of [
      p(door),
      p(1.642),
      p(-3.72, 0.827),
      p(site.flag.u, site.flag.d),
      p(8.443, 3.638),
      side(10.811),
      ...site.posts.map((u) => p(u, 4.29)),
    ])
      expect(grid.positionOpen(a)).toBe(false);
    for (let i = 0; i < 124; i++) expect(grid.positionOpen(p(left + i * 0.101))).toBe(false);
  }
});
it('cuts the two recesses below their roofs only after the shop has loaded', async () => {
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
    visit.shop.position.y = 36.576;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 2);
    const frame = uRooms.value[old],
      size = uRoomSize.value[old];
    const inside = (u: number, d: number) => {
      const { x, z } = p(u, d);
      const back = (x - frame.x) * frame.z + (z - frame.y) * frame.w;
      return Math.abs((x - frame.x) * frame.w - (z - frame.y) * frame.z) < size.x && back < 0.44 && back > -size.w;
    };

    expect(inside(left, 0.01)).toBe(true);
    expect(inside(right, 0.01)).toBe(true);
    expect(inside(door, -3.512)).toBe(true);
    expect(inside(right + 0.66, 0.07)).toBe(false);
    expect(inside(0, -3.89)).toBe(false);
    expect(size.z).toBeLessThan(44.125);
    expect(uRoomSize.value[old + 1].z).toBeLessThan(43.5);
    const wing = p(11.662, 5.164);
    expect(uRooms.value[old + 1].x).toBeCloseTo(wing.x, 3);
    expect(uRooms.value[old + 1].y).toBeCloseTo(wing.z, 3);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});
