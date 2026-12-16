import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { toX, toZ } from '../../../shared/geo.ts';
import { fittedFrontFixtures, frontPoint, davidts } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const { file, left, right, door, adjoining } = davidts;
const front = (u: number, d: number) => frontPoint(davidts, u, d);
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');

it('fits both houses and the two projecting basements, with no clothing display left on the facade', async () => {
  for (const [u, d, lon, lat] of [
    [adjoining, 0, 4.75185188, 50.8923469], [left, 0, 4.75184963, 50.89227141],
    [right, 0, 4.75184736, 50.89219498], [4.15, -13.95, 4.75204563, 50.89219272],
    [-12.73, -13.81, 4.75204806, 50.89234443], [-11.21, 1.99, 4.75182326, 50.89233342],
    [-4.37, 2, 4.75182131, 50.89227194], [2.61, 2.01, 4.75181932, 50.89220928],
  ]) {
    const p = front(u, d);
    expect(Math.hypot(p.x - toX(lon), p.z - toZ(lat))).toBeLessThan(0.015);
  }
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.some(([name]) => name === 'Boutique Signature')).toBe(false);
    expect(shops.filter((shop) => shop[1] === 'Jan Davidtsstraat')).toEqual([
      ['Jan Davidtsstraat', 'Jan Davidtsstraat', 'residential', davidts.x, davidts.z, davidts.yaw, right - left],
    ]);
    for (const [a, b, c, d] of [
      [adjoining, -13.81, adjoining, 0], [adjoining, 0, right, 0],
      [right, 0, 4.15, -13.95], [4.15, -13.95, -12.73, -13.81], [-8.59, 2, 0.6, 2],
    ]) {
      for (let j = 0; j <= 100; j++) {
        const p = front(a + (c - a) * j / 100, b + (d - b) * j / 100);
        expect(hasDisplay(p.x, p.z)).toBe(true);
      }
    }
    for (const p of [front(-16, -3), front(8, -8), front(door, 7)]) expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('faces the garages, recessed doors and roller blind towards the road, with the bay and dormer around the corner', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [31.929, 12.988, 26.34],
    tolerance: 0.005,
    parts: Object.fromEntries([
      'Dormers', 'Entrance', 'Footway', 'Forecourt', 'Garages', 'Gardens', 'Lawns_Privet', 'Niche', 'Porch',
      'Privet', 'Roof', 'Stone', 'Street', 'Surround', 'Terrace', 'Tile', 'Walls', 'Windows',
    ].map((k) => ['Davidts_' + k, 1])),
  });
  const bounds = (name: string) => new Box3().setFromObject(scene.getObjectByName('Davidts_' + name)!, true);
  expect(bounds('Garages').max.y).toBeCloseTo(2.308, 3);
  expect(bounds('Garages').max.z).toBeLessThan(bounds('Terrace').max.z);
  expect(bounds('Footway').max.y).toBeLessThan(bounds('Entrance').min.y);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => { if (m instanceof Mesh) m.material = both; });
  for (const [u, y, d, part] of [
    [door, 3.74, -0.3765, 'Entrance'], [-9.839, 3.631, -0.3765, 'Entrance'], [-9.833, 4.823, 1.6215, 'Porch'],
    [-2.181, 4.218, 0.0275, 'Windows'], [1.446, 6.697, -0.0625, 'Windows'], [-6.762, 7.117, -0.0625, 'Windows'],
    [-6.456, 1.372, 1.877, 'Garages'], [-2.325, 1.432, 1.877, 'Garages'], [-4.31, 1.067, 2.02, 'Stone'],
    [-1.112, 2.441, 2.106, 'Terrace'], [-3.315, 3.294, 2.004, 'Terrace'], [-0.356, 9.276, -0.649, 'Roof'],
  ] as const) {
    const [hit] = new Raycaster(new Vector3(u, y, 11.925), new Vector3(0, 0, -1)).intersectObject(scene);
    expect(hit.object.name).toBe('Davidts_' + part);
    expect(hit.point.z).toBeCloseTo(d, 3);
  }
  for (const [d, y, x] of [[-5.085, 7.711, 4.303], [-9.23, 3.816, 4.867]]) {
    const [hit] = new Raycaster(new Vector3(15.132, y, d), new Vector3(-1, 0, 0)).intersectObject(scene);
    expect(hit.object.name).toBe('Davidts_Dormers');
    expect(hit.point.x).toBeCloseTo(x, 3);
  }
  // The sloping lawns and stone walls must stop at the two sets of steps.
  for (const u of [-13.883, davidts.path]) {
    for (let j = 0; j < 4; j++) {
      const [hit] = new Raycaster(new Vector3(u, 3, 8.684 + 0.276 * j), new Vector3(0, -1, 0)).intersectObject(scene);
      expect(hit.object.name).toBe('Davidts_Gardens');
      expect(hit.point.y).toBeCloseTo(u < 0 ? 0.66 - j * 0.179 : 1.001 - j * 0.172, 2);
    }
  }
  both.dispose();
});

it('replaces both old roof halves behind a single fitted opening', async () => {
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
    visit.shop.position.y = 30.77728;
    for (const update of openings) update();
    expect(uRoomCount.value).toBe(old + 1);
    const inside = (u: number, d: number, y: number) => {
      const p = front(u, d);
      const f = uRooms.value[old], dims = uRoomSize.value[old];
      const dx = p.x - f.x, dz = p.z - f.y, depth = dx * f.z + dz * f.w;
      return y > dims.y && y < dims.z && depth > -dims.w && depth < 0.44 && Math.abs(dx * f.w - dz * f.z) < dims.x;
    };
    for (const [u, d] of [[-12.84, -13.85], [4.18, 0.02], [-0.01, -0.02], [-8.45, -3.24]]) {
      expect(inside(u, d, 30.213)).toBe(true);
      expect(inside(u, d, 38.75)).toBe(true);
    }
    for (const [u, d] of [[-13.046, -9.85], [3.88, -15.191], [5.11, -4.43], [door, 1]])
      expect(inside(u, d, 32.375)).toBe(false);
  } finally {
    visit.dispose();
    load.mockRestore();
    uRoomCount.value = old;
  }
  expect(openings.size).toBe(0);
});

it('keeps the curved garden walls solid and the driveway and pavements clear', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [nav, bare]) {
    for (let u = adjoining; u < right; u += 0.047) expect(grid.positionOpen(front(u, 0))).toBe(false);
    for (const [u, d] of [
      [-8.593, 1.912], [-4.37, 2], [0.551, 6.048], [-9.047, 8.448], [-10.772, 9.346], [1.989, 9.214],
      [2.267, 9.747], [-17.09, 9.81], [davidts.path, 9.67], [13.597, 9.523], [12.873, 6.449], [right, -8.513],
    ]) expect(grid.positionOpen(front(u, d))).toBe(false);
  }
  const check = (a: ReturnType<typeof front>, b: ReturnType<typeof front>) => {
    expect(clearPath(nav, a, b, 0.021)).toBe(true);
    expect(clearPath(nav, b, a, 0.021)).toBe(true);
  };
  // Sample a 1.20 m strip at 25 mm intervals along the street,
  // and up to both garage doors. Around the corner the WGO kerb
  // leaves a narrower line between the stone wall and the road.
  for (let i = 0; i <= 48; i++) {
    const o = 0.025 * i;
    check(front(-16.19, 9.923 + o), front(11.618, 10.674 + o));
    for (const u of [-7.015, -2.772]) check(front(u + o, 2.574), front(u + o, 11.213));
    if (i <= 20) check(front(10.24 + o, -7.5), front(13.282 + o, 6.03));
  }
  const route = [
    front(-21.462, 13.568), front(-17.583, 11.344), front(-13.426, 10.826), front(-10.118, 11.547),
    front(-5.842, 13.729), front(-4.327, 10.714), front(-2.914, 8.846), front(-0.677, 11.033),
    front(2.897, 11.453), front(5.469, 11.061), front(9.706, 11.498), front(14.408, 12.367),
    front(15.337, 8.999), front(14.995, 4.116), front(13.624, -0.046), front(12.761, -5.378),
    front(14.286, 1.346), front(15.186, 8.842), front(14.336, 11.769), front(9.961, 11.245),
    front(4.735, 11.079), front(0.145, 12.854),
  ];
  for (let i = 1; i < route.length; i++) check(route[i - 1], route[i]);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/3_1.bin.gz')))('grounds the driveway and both pavements on the terrain', async () => {
  const { scene } = await model();
  scene.updateMatrixWorld(true);
  const ground = terrainMesh();
  const p = front(0, 1);
  const base = ground(p.x, p.z)!;
  expect(base).toBeCloseTo(30.77728, 4);
  for (const offset of [-0.477, 0, 0.477]) {
    for (const [name, u, d] of [
      ['Forecourt', -6.521, 2.334], ['Forecourt', -6.521, 6.372], ['Forecourt', -2.472, 4.61],
      ['Forecourt', -1.96, 9.324], ['Footway', -13.43, 10.64], ['Footway', -0.017, 11.048], ['Footway', 11.431, 11.327],
    ] as const) {
      const q = front(u + offset, d);
      const hit = new Raycaster(new Vector3(u + offset, 1.06, d), new Vector3(0, -1, 0))
        .intersectObject(scene.getObjectByName('Davidts_' + name)!)[0];
      const rise = hit.point.y + base - ground(q.x, q.z)!;
      expect(rise).toBeGreaterThan(0.021);
      expect(rise).toBeLessThan(0.05);
    }
  }
});
