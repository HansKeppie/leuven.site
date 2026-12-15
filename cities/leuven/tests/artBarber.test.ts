import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath } from '../../../shared/game.ts';
import { artBarber, frontPoint } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'ArtBarber.glb')).buffer, '');
const front = (u: number, d: number) => frontPoint(artBarber, u, d);

it('corrects Barber ARJ and reserves only the lobby and signed shop for one fitted display', async () => {
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    const matches = shops.filter(([, , , x, z]) => x === artBarber.x && z === artBarber.z);
    expect(matches).toEqual([
      [
        'Art Barber Shop',
        'Tessenstraat',
        'hairdresser',
        artBarber.x,
        artBarber.z,
        artBarber.yaw,
        artBarber.right - artBarber.shopLeft,
      ],
    ]);
    for (let u = artBarber.left; u < artBarber.right; u += 0.091) {
      const p = front(u, 0.201);
      expect(hasDisplay(p.x, p.z)).toBe(true);
    }
    for (const p of [front(-5.326, 0.154), front(3.393, 0.03), front(0, 1.248)])
      expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('fits three barber placards, two entrances and six balconies under the tile eaves', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [6.854, 19.31, 4.44],
    tolerance: 0.008,
    parts: Object.fromEntries(
      [
        'Brick',
        'Awning',
        'Balconies',
        'Bench',
        'Parking',
        'Casements',
        'Glass',
        'Door',
        'Frame',
        'Chairs',
        'Decal',
        'Led',
        'Lobby',
        'Pole',
        'Posters',
        'Salon',
        'Screen',
      ].map((k) => ['ArtBarber_' + k, 1]),
    ),
  });
  const bounds = (part: string) => new Box3().setFromObject(scene.getObjectByName('ArtBarber_' + part)!);
  const door = bounds('Door'),
    bench = bounds('Bench'),
    canopy = bounds('Awning');
  expect(door.getCenter(new Vector3()).x).toBeCloseTo(artBarber.door, 3);
  expect(door.max.x - door.min.x).toBeCloseTo(1.114, 3);
  expect(door.max.x).toBeLessThan(bench.min.x - 0.3);
  expect(bench.max.x).toBeLessThan(artBarber.post - 0.302);
  expect(bench.max.z).toBeCloseTo(0.564, 2);
  expect(canopy.min.y).toBeGreaterThan(2.24);
  expect(canopy.max.z).toBeCloseTo(1.752, 2);
  expect(bounds('Casements').max.y + 22.005).toBeLessThan(41.1875);
  expect(bounds('Posters').min.x).toBeCloseTo(artBarber.shopLeft, 2);
  expect(bounds('Brick').max.x).toBeCloseTo(artBarber.right, 2);
  expect(bounds('Brick').min.x).toBeCloseTo(artBarber.left, 2);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = both;
  });
  const ray = (u: number, y: number) =>
    new Raycaster(new Vector3(u, y, 2), new Vector3(0, 0, -1)).intersectObject(scene);
  const first = (u: number, y: number) => ray(u, y)[0].object.name;
  expect(first(-3.199, 1.123)).toBe('ArtBarber_Lobby');
  expect(ray(-3.199, 1.123)[0].distance).toBeGreaterThan(3.4);
  expect(first(artBarber.door, 1.227)).toBe('ArtBarber_Door');
  expect(first(-0.357, 1.162)).toBe('ArtBarber_Door');
  for (const u of [-1.924, 0.024, 2.259]) expect(first(u, 0.741)).toBe('ArtBarber_Posters');
  expect(first(1.177, 2.01)).toBe('ArtBarber_Decal');
  expect(first(artBarber.post, 1.157)).toBe('ArtBarber_Parking');
  expect(first(1.021, 0.521)).toBe('ArtBarber_Bench');
  const pole = ray(1.918, 1.937);
  expect(pole[0].object.name).toBe('ArtBarber_Screen');
  expect(pole.find((h) => h.object.name === 'ArtBarber_Led')!.distance - pole[0].distance).toBeGreaterThan(0.03);
  for (let i = 0; i < 6; i++) {
    const y = 3.094 + i * 2.664;
    expect(first(-1.156, y - 0.135)).toBe('ArtBarber_Balconies');
    expect(first(-2.87, y + 1.6)).toBe('ArtBarber_Glass');
    expect(first(1.224, y + 0.52)).toBe('ArtBarber_Casements');
    expect(first(1.224, y + 1.49)).toBe('ArtBarber_Glass');
  }
  both.dispose();
});
it('opens the tile under the first balcony only once the glass and lobby are present', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model());
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  try {
    const visit = fittedDisplay(artBarber.file, openings);
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visit.shop.position.y = 22.005;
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
    // Two wall samples within the new lobby and shop. The upper
    // floor and adjacent shop panels must stay intact.
    for (const [x, z] of [
      [-504.1875, -118.5625],
      [-504.0625, -121.6875],
    ]) {
      expect(inside(x, 23.28, z)).toBe(true);
      expect(inside(x, 25.541, z)).toBe(false);
    }
    const lobby = front(-3.257, -1.62);
    expect(inside(lobby.x, 23.81, lobby.z)).toBe(true);
    expect(inside(-504.3125, 23.28, -115.4375)).toBe(false);
    expect(inside(-503.875, 23.28, -124.875)).toBe(false);
    visit.dispose();
    expect(openings.size).toBe(0);
  } finally {
    load.mockRestore();
    uRoomCount.value = old;
  }
});

it('protects the bench and parking post while leaving both approaches clear', () => {
  const nav = playableGrid();
  for (let u = artBarber.left; u < artBarber.right; u += 0.048) expect(nav.positionOpen(front(u, 0.094))).toBe(false);
  for (let u = 0.078; u < 2.17; u += 0.041) expect(nav.positionOpen(front(u, 0.506))).toBe(false);
  expect(nav.positionOpen(front(artBarber.post, 0.396))).toBe(false);
  for (const d of [0.967, 1.161, 1.444, 1.774, 2.15]) {
    const a = front(-13.163, d),
      b = front(10.289, d);
    expect(clearPath(nav, a, b, 0.032)).toBe(true);
    expect(clearPath(nav, b, a, 0.032)).toBe(true);
  }
  for (const centre of [artBarber.door, -3.127]) {
    for (let i = -20; i <= 20; i++) {
      const u = centre + i * 0.027;
      const a = front(u, 4.236),
        b = front(u, 0.685);
      expect(clearPath(nav, a, b, 0.025)).toBe(true);
      expect(clearPath(nav, b, a, 0.025)).toBe(true);
    }
  }
  const route = [
    front(-13.163, 2.611),
    front(-5.964, 3.737),
    front(-0.979, 9.317),
    front(-0.129, 4.236),
    front(artBarber.door, 2.171),
    front(artBarber.door, 1.243),
    front(1.026, 1.978),
    front(4.816, 2.561),
    front(10.289, 4.113),
    front(4.043, 1.822),
    front(-4.806, 1.853),
    front(-11.336, 2.442),
  ];
  for (let i = 1; i < route.length; i++) expect(clearPath(nav, route[i - 1], route[i])).toBe(true);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/-1_0.bin.gz')))(
  'grounds the four feet, parking post and thresholds and keeps all paving below the salon floor',
  async () => {
    const { scene } = await model();
    scene.updateMatrixWorld(true);
    const floor = terrainMesh();
    const level = (u: number, d: number) => {
      const p = front(u, d);
      return floor(p.x, p.z)!;
    };
    const base = level(0, 1);
    expect(base).toBeCloseTo(22.005, 3);
    const height = (name: string, u: number, d: number, from: number, direction: number) =>
      new Raycaster(new Vector3(u, from, d), new Vector3(0, direction, 0)).intersectObject(
        scene.getObjectByName('ArtBarber_' + name)!,
      )[0].point.y +
      base -
      level(u, d);
    for (const x of [0.223, 2.021]) {
      for (const z of [0.196, 0.511]) {
        expect(height('Bench', x, z, -1, 1)).toBeLessThan(0);
        expect(height('Bench', x, z, 1, -1)).toBeGreaterThan(0.48);
      }
    }
    expect(height('Parking', artBarber.post, 0.395, -1, 1)).toBeLessThan(0);
    for (const x of [artBarber.door - 0.47, artBarber.door, artBarber.door + 0.47]) {
      const rise = height('Frame', x, 0.067, 0.4, -1);
      expect(rise).toBeGreaterThan(0.047);
      expect(rise).toBeLessThan(0.063);
    }
    expect(height('Lobby', -3.193, -1.304, 0.29, -1)).toBeGreaterThan(0.026);
    for (let u = -1.928; u < 2.07; u += 0.096)
      for (const d of [-0.203, -1.544, -2.14, -2.534]) expect(height('Salon', u, d, 0.155, -1)).toBeGreaterThan(0.013);
  },
);
