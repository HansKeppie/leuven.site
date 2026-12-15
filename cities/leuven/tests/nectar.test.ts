import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it, vi } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir } from '../../../server/src/core/load.ts';
import { clearPath, WalkGrid } from '../../../shared/game.ts';
import { fittedFrontFixtures, frontPoint, nectar } from '../../../shared/fittedFronts.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const model = () => new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'Nectar.glb')).buffer, '');
const front = (u: number, d: number) => frontPoint(nectar, u, d);

it('keeps one Nectar record at 10 and clears generic wall details across the paired houses', async () => {
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, , , x, z]) => x === nectar.x && z === nectar.z)).toEqual([
      ['Nectar', 'Janseniusstraat', 'beekeeper;honey', nectar.x, nectar.z, nectar.yaw, nectar.right - nectar.left],
    ]);
    for (let u = nectar.left; u < nectar.east; u += 0.083) {
      const p = front(u, 0.14);
      expect(hasDisplay(p.x, p.z)).toBe(true);
    }
    expect(hasDisplay(-461.17, 502.16)).toBe(true);
    expect(hasDisplay(-453.26, 503.16)).toBe(true);
    for (const p of [front(-4.231, 0.04), front(10.773, 0.03), front(0, 1.248)])
      expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});

it('fits two garage doors, recessed entries, honeycomb and bowed rails between the photographed joins', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [19.334, 10.594, 18.238],
    tolerance: 0.005,
    parts: Object.fromEntries(
      ['Piers', 'Steps', 'Gate', 'Door', 'Sign', 'Panels', 'Glass', 'Rails', 'Infill', 'GreyBrick', 'Privet'].map(
        (k) => ['Nectar_' + k, 1],
      ),
    ),
  });
  const bounds = (part: string) => new Box3().setFromObject(scene.getObjectByName('Nectar_' + part)!);
  const pier = bounds('Piers'),
    attic = bounds('Panels');
  expect(pier.min.x).toBeCloseTo(nectar.left, 3);
  expect(pier.max.x).toBeCloseTo(nectar.east, 3);
  expect(bounds('GreyBrick').min.x).toBeCloseTo(nectar.west, 2);
  expect(bounds('Infill').max.x).toBeCloseTo(nectar.left, 3);
  expect(bounds('Door').min.x).toBeCloseTo(nectar.door - 0.477, 3);
  expect(bounds('Door').max.x).toBeCloseTo(nectar.eastDoor + 0.477, 3);
  expect(attic.min.y).toBeGreaterThan(2.94);
  expect(attic.max.y + 21.38).toBeLessThan(31.75);
  const both = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = both;
  });
  const first = (u: number, y: number) =>
    new Raycaster(new Vector3(u, y, 2), new Vector3(0, 0, -1)).intersectObject(scene)[0];
  for (const centre of [nectar.door, nectar.eastDoor]) {
    expect(first(centre, 1.237).object.name).toBe('Nectar_Door');
    expect(first(centre, 1.237).point.z).toBeLessThan(-0.49);
  }
  expect(first(nectar.right, 1.134).object.name).toBe('Nectar_Piers');
  expect(first(-3.151, 1.256).object.name).toBe('Nectar_Privet');
  expect(first(-4.5, 3.5).object.name).toBe('Nectar_GreyBrick');
  expect(first(-6, 0.84).object.name).toBe('Nectar_Glass');
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++) {
      const offset = 0.173 + i * 0.205;
      const y = 1.647 - i * 0.118 - j * 0.236;
      expect(first(nectar.garage + offset, y).object.name).toBe('Nectar_Sign');
      expect(first(5.117 + offset, y).object.name).toBe('Nectar_Gate');
    }
  for (let i = 0; i < 4; i++) {
    const light = first(nectar.garage + ((i - 1.5) * 3.016) / 4, 2.24);
    expect(light.object.name).toBe(i === 3 ? 'Nectar_Sign' : 'Nectar_Gate');
  }
  for (const u of [1.25, 4.12])
    for (const sill of [3.78, 6.972]) {
      const rail = first(u, sill + 0.313);
      expect(rail.object.name).toBe('Nectar_Rails');
      expect(rail.point.z).toBeGreaterThan(0.5);
      expect(first(u, sill + 1.45).object.name).toBe('Nectar_Glass');
    }
  both.dispose();
});

it('opens both recessed entrances only after loading, keeping the original roof and end walls', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model());
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  try {
    const visit = fittedDisplay(nectar.file, openings);
    expect(openings.size).toBe(0);
    await Promise.resolve();
    visit.shop.position.y = 21.38;
    for (const open of openings) open();
    expect(uRoomCount.value).toBe(old + 1);
    const inside = (u: number, d: number, y: number) => {
      const p = front(u, d);
      const f = uRooms.value[old],
        size = uRoomSize.value[old],
        dx = p.x - f.x,
        dz = p.z - f.y,
        depth = dx * f.z + dz * f.w;
      return y > size.y && y < size.z && depth > -size.w && depth < 0.44 && Math.abs(dx * f.w - dz * f.z) < size.x;
    };
    for (const u of [nectar.door, nectar.garage, 5.117, nectar.eastDoor]) {
      expect(inside(u, -0.024, 22.33)).toBe(true);
      expect(inside(u, -0.79, 21.52)).toBe(true);
      expect(inside(u, 0, 24.691)).toBe(false);
      expect(inside(u, -1.12, 22.33)).toBe(false);
    }
    for (const u of [-3.08, 9.77]) expect(inside(u, 0, 22.33)).toBe(false);
    visit.dispose();
    expect(openings.size).toBe(0);
  } finally {
    load.mockRestore();
    uRoomCount.value = old;
  }
});

it('closes the old gap at 12 and preserves both pavement approaches and all three stops', () => {
  const nav = playableGrid();
  const bare = new WalkGrid(nav.grid, new Uint8Array(nav.bits.length).fill(255), fittedFrontFixtures());
  for (const grid of [bare, nav]) {
    for (let u = nectar.west; u < nectar.east; u += 0.08) expect(grid.positionOpen(front(u, 0.112))).toBe(false);
    let open = 0;
    // Sample all four surveyed edges, including both rear corners, and
    // the interior between them. The back wall is not parallel to the street.
    for (let i = 0; i <= 160; i++) {
      const t = i / 160;
      const left = nectar.west + (-9.58 - nectar.west) * t;
      const right = nectar.left + (-3.89 - nectar.left) * t;
      for (let j = 0; j <= 56; j++) {
        const f = j / 56;
        if (grid.positionOpen(front(left + (right - left) * f, -(17.12 + 0.25 * f) * t))) open++;
      }
    }
    expect(open).toBe(0);
  }
  for (const d of [1.3, 1.476, 1.878, 2.118]) {
    const a = front(-13.163, d),
      b = front(10.289, d);
    expect(clearPath(nav, a, b, 0.036)).toBe(true);
    expect(clearPath(nav, b, a, 0.036)).toBe(true);
  }
  for (const [centre, reach] of [[nectar.door, 0.58], [nectar.garage, 0.66], [nectar.eastDoor, 0.75]]) {
    for (let i = -20; i <= 20; i++) {
      const u = centre + i * 0.027;
      const a = front(u, 4.236),
        b = front(u, reach);
      expect(clearPath(nav, a, b, 0.025)).toBe(true);
      expect(clearPath(nav, b, a, 0.025)).toBe(true);
    }
  }
  const route = [
    front(-13.163, 2.611),
    front(-5.964, 3.737),
    front(-0.179, 6.847),
    front(-0.129, 4.236),
    front(nectar.door, 2.171),
    front(-0.712, 1.636),
    front(1.197, 2.312),
    front(1.844, 1.267),
    front(4.816, 2.561),
    front(10.289, 2.693),
    front(4.043, 1.822),
    front(-4.806, 1.853),
    front(-11.336, 2.442),
  ];
  for (let i = 1; i < route.length; i++) expect(clearPath(nav, route[i - 1], route[i])).toBe(true);
});

it.skipIf(!existsSync(join(tilesDir(), 'g/-1_-1.bin.gz')))(
  'sets the two entry levels and garage sills against the falling pavement',
  async () => {
    const { scene } = await model();
    scene.updateMatrixWorld(true);
    const floor = terrainMesh();
    const level = (u: number, d: number) => {
      const p = front(u, d);
      return floor(p.x, p.z)!;
    };
    const base = level(0, 1);
    expect(base).toBeCloseTo(21.38, 3);
    const rise = (name: string, u: number, d: number) =>
      new Raycaster(new Vector3(u, 0.47, d), new Vector3(0, -1, 0)).intersectObject(
        scene.getObjectByName('Nectar_' + name)!,
      )[0].point.y +
      base -
      level(u, d);
    for (const centre of [nectar.door, nectar.eastDoor]) {
      for (const u of [centre - 0.36, centre, centre + 0.36]) {
        expect(rise('Steps', u, 0.038)).toBeGreaterThan(0.018);
        expect(rise('Steps', u, 0.038)).toBeLessThan(0.042);
        expect(rise('Steps', u, -0.35)).toBeGreaterThan(0.19);
        expect(rise('Steps', u, -0.35)).toBeLessThan(0.223);
      }
    }
    for (const centre of [nectar.garage, 5.117]) {
      for (const u of [centre - 1.357, centre + 1.357]) {
        expect(rise('Gate', u, 0.034)).toBeGreaterThan(0.048);
        expect(rise('Gate', u, 0.034)).toBeLessThan(0.086);
      }
    }
  },
);
