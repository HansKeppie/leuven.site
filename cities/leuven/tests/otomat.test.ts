import { pizzeria } from '../../../shared/baracca.ts';
import { coffeeHouse } from '../../../shared/madmum.ts';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { otomat, otomatOpening, pizzaHall, otomatArrival, otomatPlan } from '../../../shared/otomat.ts';
import { tilesDir } from '../../../server/src/core/load.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const at = pizzaHall.at;
it('opens the mapped Otomat on Tiensestraat', () => {
  const windows = JSON.parse(readFileSync('cities/leuven/static/game/windows.json', 'utf8'));
  expect(windows.filter(([name]: string[]) => name === 'Otomat')).toEqual([
    ['Otomat', 'Tiensestraat', 'restaurant', otomat.x, otomat.z, otomat.yaw, 8.8],
  ]);
});
it('leaves the opening free of the former four-bay shopfront', () => {
  const fronts = JSON.parse(readFileSync('cities/leuven/static/game/corridor-frontage.json', 'utf8'));
  const close = fronts.Tiensestraat.filter(([x, z]: number[]) => Math.hypot(x - otomat.x, z - otomat.z) < 1);
  expect(close).toHaveLength(0);
});
it('walks around the long table, to the kitchen and back between the stools and taps', () => {
  const grid = playableGrid();
  const p = { ...pizzaHall.approach };
  const route = [
    pizzaHall.entry,
    at(2.148, -1.932),
    at(2.148, -8.495),
    at(0, -8.495),
    at(0, -12.196),
    at(0, -8.495),
    at(-2.141, -8.495),
    at(-2.141, -1.92),
    pizzaHall.entry,
  ];
  for (const q of [...route, pizzaHall.approach]) {
    pizzaHall.walk(grid, p, q.x - p.x, q.z - p.z);
    expect(Math.hypot(p.x - q.x, p.z - q.z), JSON.stringify(q)).toBeLessThan(0.001);
    if (q !== pizzaHall.approach) expect(otomatArrival(q)).toBe(q);
  }
  for (const [x, z] of [
    [0, 0],
    [0.5, -1.16],
    [3.58, -5.18],
    [-3.63, -3.96],
    [0, -5.1],
    [1.098, -4.64],
    [-1.056, -3.8],
    [2.124, -11.2],
    [0, -13.21],
  ]) {
    const q = at(x, z),
      { u, d } = pizzaHall.local(q);
    expect(pizzaHall.access(u, d)).toBe(false);
    expect(otomatArrival(q)).toBeUndefined();
  }
});
it('leaves the neighbouring pizza and coffee shops in charge of their own thresholds', () => {
  for (const room of [pizzeria, coffeeHouse]) {
    for (const p of [room.entry, room.approach, room.exit, room.at(0, -3.45)])
      expect(pizzaHall.handles(p)).toBe(false);
  }
});
it('leaves room for shoulders and shoes along both angled aisles and the green doorway', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Otomat.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [10.823, 4.2085, 16.872],
    tolerance: 0.005,
    parts: { Otomat_Front: 1, Otomat_Room: 1, Otomat_Led: 1, Otomat_ShopGlass: 1 },
  });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = new MeshBasicMaterial({ side: DoubleSide });
  });
  for (const h of [0.601, 0.95, 1.203, 1.876, 2.461]) {
    for (const offset of [-0.267, 0, 0.267]) {
      const ray = (x: number, z: number, skew = 0) =>
        new Raycaster(new Vector3(x + offset - z * skew, h, z), new Vector3(skew, 0, -1).normalize()).intersectObject(
          scene,
        )[0].point.z;
      expect(ray(otomatPlan.door, 1.6)).toBeLessThan(-2.01);
      for (const x of [-2.15, 2.15]) expect(ray(x, -2.296, otomatPlan.skew)).toBeLessThan(-9.38);
      expect(ray(0, -8.391, otomatPlan.skew)).toBeLessThan(-12.82);
    }
  }
});
it.skipIf(!existsSync(join(tilesDir(), 'g/0_0.bin.gz')))('keeps the tiles above the full slope', () => {
  const mesh = terrainMesh();
  const ground = (x: number, d: number) => {
    const point = at(x, d);
    return mesh(point.x, point.z)!;
  };
  const level = ground(0, 1) + otomatPlan.floor;
  for (let i = 0; i < 31; i++)
    for (let j = -10; j <= 10; j++) expect(level - ground(j * 0.44, 0.39 - i * 0.51)).toBeGreaterThan(0.046);
  for (const x of [2.171, 2.74, 3.291]) {
    const lower = level - 2 * 0.145 - ground(x, 1.005);
    expect(lower).toBeGreaterThan(0.104);
    expect(lower).toBeLessThan(0.196);
  }
});

it('cuts out the old building at both ends of the skewed passage without opening either neighbour', () => {
  const { x, z, yaw, width, depth } = otomatOpening;
  const cut = (u: number, d: number) => {
    const p = at(u, d);
    const across = (p.x - x) * Math.cos(yaw) - (p.z - z) * Math.sin(yaw);
    const back = (p.x - x) * Math.sin(yaw) + (p.z - z) * Math.cos(yaw);
    return Math.abs(across) < width && back < 0.44 && back > -depth;
  };
  for (const z of [0, -5, -11, -15.09]) {
    for (const k of [-1, 1]) {
      expect(cut(k * 4.39, z)).toBe(true);
      expect(cut(k * 4.52, z)).toBe(false);
    }
  }
});
