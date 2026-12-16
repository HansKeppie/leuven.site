import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toX, toZ } from '../../../shared/geo.ts';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, clubMet, clubMetSide, hermansLocal } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { x, z, yaw, file, left, right, door, sideYaw, returnEnd } = clubMet;
const at = (u: number, d: number) => frontPoint(clubMet, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

const side = (u: number, d: number) => frontPoint(clubMetSide, u, d);

it('reserves the paired houses and the full wall around the corner from number 117', async () => {
  const local = hermansLocal(clubMet);
  const pin = local(toX(4.7070750319041714), toZ(50.870510736873783));
  expect(pin.u).toBeCloseTo(-0.06, 2);
  expect(pin.v).toBeCloseTo(-4.53, 2);
  for (const [u, d, wx, wz] of [[left, -0.029, 461.875, 1027.4375], [4.059, -0.001, 456.625, 1033.625],
    [right, 0.152, 452.6875, 1038.0625], [-6.919, -4.399, 467.0625, 1028.0625]]) {
    expect(Math.hypot(at(u, d).x - wx, at(u, d).z - wz)).toBeLessThan(0.005);
  }
  expect(Math.hypot(side(returnEnd, 0).x - 482.1875, side(returnEnd, 0).z - 1029.875)).toBeLessThan(0.019);
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Brabançonnestraat')).toEqual([
      ['Brabançonnestraat 117', 'Brabançonnestraat', 'residential', x, z, yaw, right - left],
    ]);
    for (const p of [at(left, 0), at(right, 0.152), at(-1, 0), at(4.059, 0), side(-2.717, 0),
      side(-5.201, 0), side(-7.015, 0), side(-12.654, 0), side(returnEnd, 0)])
      expect(hasDisplay(p.x, p.z)).toBe(true);
    for (const p of [at(pin.u, pin.v), at(12.035, 0.016), at(-1.312, 2.645)])
      expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('faces the old shop door and oriel towards Frederik Lintsstraat, keeping the white doors separate', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [25.962, 14.063, 20.691], tolerance: 0.02,
    parts: {
      ClubMet_Brick: 1, ClubMet_Diagonal: 1, ClubMet_BrickSide: 1, ClubMet_Tile: 1, ClubMet_Door: 1, ClubMet_Oriel: 1,
      ClubMet_Plates: 1, ClubMet_Blade: 1, ClubMet_Signs: 1, ClubMet_Houses: 1, ClubMet_Windows: 1,
      ClubMet_Cycles: 1, ClubMet_Footway: 1, ClubMet_Bands: 1, ClubMet_Attic: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  scene.updateMatrixWorld(true);
  const hit = (u: number, y: number, d = 3, du = 0, dy = 0, dd = -1) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(du, dy, dd)).intersectObject(scene)[0];
  const s = Math.sin(sideYaw), c = Math.cos(sideYaw);
  const corner = (u: number, y: number) => hit(left + u * c + 3 * s, y, clubMet.offset - u * s + 3 * c, -s, 0, -c);
  expect(corner(door, 1.881).object.name).toBe('ClubMet_Door');
  expect(corner(door, 3.54).object.name).toBe('ClubMet_Door');
  expect(corner(door, 5.334).object.name).toBe('ClubMet_Oriel');
  expect(corner(door, 5.334).distance).toBeLessThan(2.294);
  expect(corner(-0.875, 3.284).object.name).toBe('ClubMet_Plates');
  expect(corner(-6.692, 1.281).object.name).toBe('ClubMet_Attic');
  for (const u of clubMet.homes) expect(hit(u, 1.721).object.name).toBe('ClubMet_Houses');
  expect(hit(-3.224, 3.305).object.name).toBe('ClubMet_Plates');
  expect(hit(-4.721, 3.117).object.name).toBe('ClubMet_Signs');
  for (const i of [-1, 1]) expect(hit(-3.204 + i, 3.9, 0.604, -i, 0, 0).object.name).toBe('ClubMet_Blade');
  expect(hit(2.448, 1.642, 1.579, 0, -1, 0).object.name).toBe('ClubMet_Footway');
  for (const u of [-2.317, 7.853]) expect(hit(u, 14.67, -2.186, 0, -1, 0).object.name).toBe('ClubMet_Tile');
});

it('clears the extra tile roof extending 2.645 m into the road only when the replacement loads', async () => {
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
    visit.shop.position.y = 39.524;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 2);
    function hidden(u: number, d: number) {
      const p = at(u, d);
      for (let i = old; i < uRoomCount.value; i++) {
        const frame = uRooms.value[i], size = uRoomSize.value[i];
        const a = p.x - frame.x, b = p.z - frame.y, depth = a * frame.z + b * frame.w;
        if (depth < 0.44 && depth > -size.w && Math.abs(a * frame.w - b * frame.z) < size.x) return true;
      }
      return false;
    }
    for (const [u, d] of [[left, -0.029], [right, 0.152], [-1.312, 2.645], [0.772, 1.019],
      [-6.919, -4.399], [-13.765, -14.842]]) expect(hidden(u, d)).toBe(true);
    expect(hidden(10.871, 0.086)).toBe(false);
    expect(hidden(-1.348, 11.32)).toBe(false);
    expect(hidden(-0.173, 3.185)).toBe(false);
    expect(uRoomSize.value[old].z).toBeGreaterThan(48.375);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('walks around the corner on either grid without crossing the cycles, posts or steps', () => {
  const nav = playableGrid();
  const route = [
    at(-18.577, -6.781), at(-16.395, -2.637), at(-14.279, 0.165), at(-11.9, 2.871),
    at(-9.496, 4.343), at(-6.735, 4.685), at(-4.056, 5.698), at(-1.649, 5.37),
    at(1.084, 6.196), at(4.668, 5.511), at(7.461, 5.541), at(10.689, 6.202),
    at(12.001, 2.012), at(8.276, 1.829), at(5.273, 1.765), at(2.127, 1.806),
    at(-1.017, 1.857), at(-3.404, 1.826), at(-4.675, 1.82), at(-5.735, 1.061),
    at(-6.392, -0.191), at(-7.093, -1.211), at(-8.237, -3.07), at(-9.127, -4.454),
    at(-7.741, -2.32), at(-7.033, -1.326), side(door, 1.032),
  ];
  for (const [i, p] of route.entries()) {
    expect(nav.positionOpen(p)).toBe(true);
    if (i) expect(clearPath(nav, route[i - 1], p, 0.05)).toBe(true);
  }
  for (let k = 0; k <= 24; k++) {
    const d = 1.172 + k * 0.032;
    expect(clearPath(nav, at(-4.417, d), at(10.075, d), 0.05)).toBe(true);
    expect(clearPath(nav, side(-5.664, d), side(-0.018, d), 0.05)).toBe(true);
    expect(clearPath(nav, side(-0.018, d), at(-4.417, d), 0.05)).toBe(true);
  }
  for (const p of [at(-1.017, 0.579), at(5.273, 0.618), at(-4.721, 0.388), at(-3.69, 0.308),
    at(1.575, 0.282), at(2.897, 0.434), side(door, 0.592), side(-4.449, 0.723), side(-6.693, 0.356)])
    expect(nav.positionOpen(p)).toBe(false);
});
