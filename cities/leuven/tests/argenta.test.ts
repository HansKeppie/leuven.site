import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3, type MeshStandardMaterial } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { fittedFrontFixtures, frontPoint, argenta as site, argentaFace as face } from '../../../shared/fittedFronts.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + site.file + '.glb')).buffer, '');
const p = (u: number, d = 0) => frontPoint(site, u, d);
const { left, right, passage, pier, entrance } = site;

it('fits the skew front of GRB 746398 and its neighbour and clears old doors on the three fronts and drive', async () => {
  for (const [u, x, z] of [
    [left, -4782.533, 1853.724],
    [right, -4790.807, 1856.901],
    [-10.195, -4777.039, 1851.615],
  ]) {
    const q = p(u, face(u));
    expect(Math.hypot(q.x - x, q.z - z), String(u)).toBeLessThan(0.003);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    const branch = shops.filter(([, , , x, z]) => x === site.x && z === site.z);
    expect(branch).toEqual([['Argenta', 'Dorpstraat', 'bank', site.x, site.z, site.yaw, expect.closeTo(8.863, 3)]]);
    for (const [u, d] of [
      [-10.12, -1.2],
      [-7, -1.2],
      [0, 0],
      [4.8, 0],
      [9.23, 0.25],
      [13.07, 0.02],
      [4.78, -1.23],
      [4.77, -11.233],
      [4.765, -24],
      [4.745, -33.39],
      [-4.372, -27.1],
      [8.68, -8.92],
      [-10.19, -15.08],
      [0, -33.4],
    ]) {
      const q = p(u, d);
      expect(hasDisplay(q.x, q.z), u + ',' + d).toBe(true);
    }
    for (const q of [p(0, 3.8), p(14.55, -5.74), p(-15.36, -0.25)]) expect(hasDisplay(q.x, q.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('has three street panes, one sign on the pavement and the entrance round the corner under the balcony', async () => {
  const { scene } = await model();
  const names =
    'Arcade Balcony Brick Emblem Entrance Film Footway Frames Garden Glass Houses Lime Passage Planters Privet FlatRoof Sign Tile'.split(
      ' ',
    );
  checkBlender(scene, {
    metres: [21.054, 9.469, 34.994],
    tolerance: 0.005,
    parts: Object.fromEntries(names.map((k) => [site.file + '_' + k, 1])),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = mat;
  });
  const hit = (x: number, y: number, d = 3, s = 0) =>
    new Raycaster(new Vector3(x, y, d), new Vector3(s, 0, s ? 0 : -1)).intersectObject(scene)[0];
  const photo = (...args: Parameters<typeof hit>) => hit(...args).object.name;
  expect(photo(-3.13, 1.56)).toBe('Argenta_Sign');
  for (const x of [-3.187, -1.667, 0.727]) {
    expect(photo(x, 1.115, -0.41)).toBe('Argenta_Film');
    expect(photo(x, 1.938, -0.41)).toBe('Argenta_Frames');
    expect(photo(x, 2.837)).toBe('Argenta_Balcony');
  }
  expect(photo(2.634, 1.326, entrance, -1)).toBe('Argenta_Entrance');
  expect(photo(2.634, 1.431, -1.358, -1)).toBe('Argenta_Entrance');
  expect(photo(2.714, 1.426, -4.745, 1)).toBe('Argenta_Emblem');
  expect(photo(2.714, 1.426, -2.61, 1)).toBe('Argenta_Passage');
  expect(photo(2.714, 1.426, -6.61, 1)).toBe('Argenta_Lime');
  for (let i = 0; i < 20; i++) {
    const u = 1.741 + i * 0.104;
    expect(hit(u, 2.167).distance).toBeGreaterThan(23);
    expect(photo(u, 2.902)).toBe('Argenta_Balcony');
    expect(photo(u, 5.561)).toBe('Argenta_Brick');
  }
});

it('keeps a through route on the pavement, to the door and through the arch while blocking the sides', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let i = 0; i < 25; i++) {
      const d = 1.923 + i * 0.037;
      expect(clearPath(grid, p(-11.459, face(-11.459) + d), p(11.562, face(11.562) + d), 0.023), 'pavement ' + d).toBe(
        true,
      );
      const u = 2.288 + i * 0.044;
      expect(clearPath(grid, p(u, 3.994), p(u, -20.56), 0.023), 'under ' + u).toBe(true);
      const door = entrance + 0.032 * (i - 12);
      expect(clearPath(grid, p(3.21, door), p(2.032, door), 0.023), 'door ' + door).toBe(true);
    }
    expect(clearPath(grid, { x: -4788.87, z: 1851.3 }, p(-0.171, 0.199), 0.023)).toBe(true);
    for (const [u, d] of [
      [left, face(left)],
      [-2, face(-2)],
      [1, face(1)],
      [passage, entrance],
      [pier, -3],
      [9.115, face(9.115)],
      [-3.127, -0.101],
      [-4.094, -0.351],
      [5.828, -14],
      [4, -21.619],
    ])
      expect(grid.positionOpen(p(u, d)), u + ',' + d).toBe(false);
  }
});

it('clips the old house and the deeper bank roof together only once the asset is ready', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms, U } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model());
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  const visit = fittedDisplay(site.file, openings);
  try {
    expect(openings.size).toBe(0);
    await Promise.resolve();
    // The old roof casts a rectangular shadow onto the new flat roof.
    // Neighbouring pitched roofs and the balcony still receive street sun.
    for (const kind of ['FlatRoof', 'Tile', 'Balcony']) {
      const o = visit.shop.getObjectByName(site.file + '_' + kind) as Mesh;
      const mat = o.material as MeshStandardMaterial;
      const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' } as Parameters<
        typeof mat.onBeforeCompile
      >[0];
      mat.onBeforeCompile(shader, {} as Parameters<typeof mat.onBeforeCompile>[1]);
      if (kind === 'FlatRoof') expect(shader.uniforms.uShadowOn.value).toBe(0);
      else expect(shader.uniforms.uShadowOn).toBe(U.uShadowOn);
    }
    visit.shop.position.y = 36.609;
    uRoomCount.value = uRooms.value.length - 1;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(uRooms.value.length - 1);
    uRoomCount.value = old;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 2);
    const inside = (u: number, d: number, y: number) =>
      [old, old + 1].some((i) => {
        const frame = uRooms.value[i],
          size = uRoomSize.value[i];
        const { x, z } = p(u, d);
        const back = (x - frame.x) * frame.z + (z - frame.y) * frame.w;
        return (
          Math.abs((x - frame.x) * frame.w - (z - frame.y) * frame.z) < size.x &&
          back < 0.44 &&
          back > -size.w &&
          y > size.y &&
          y < size.z
        );
      });
    for (const [u, d, y] of [
      [-10.2, -15.1, 44.063],
      [-7.27, -12.91, 44.875],
      [4.74, -33.4, 32.5625],
      [4.8, 0, 44.188],
      [9.23, 0.25, 40.063],
      [13.08, 0.02, 32.688],
    ])
      expect(inside(u, d, y)).toBe(true);
    for (const [u, d] of [
      [-12, -1],
      [0, 1.2],
      [9.1, -19.39],
      [14.55, -5.74],
      [-15.36, -0.25],
    ])
      expect(inside(u, d, 39)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});
