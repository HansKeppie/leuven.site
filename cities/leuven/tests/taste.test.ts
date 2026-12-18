import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { taste, tasteOpenings, salon, tasteArrival, tastePlan } from '../../../shared/taste.ts';
import { tilesDir } from '../../../server/src/core/load.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const at = salon.at;
it('opens the mapped Taste on Naamsestraat', () => {
  const windows = JSON.parse(readFileSync('cities/leuven/static/game/windows.json', 'utf8'));
  expect(windows.filter(([name]: string[]) => name === 'Taste')).toEqual([
    ['Taste', 'Naamsestraat', 'restaurant', taste.x, taste.z, taste.yaw, 8.8],
  ]);
});
it('turns under the archway and reaches the bar without crossing the tables or steps', () => {
  const grid = playableGrid();
  const p = { ...salon.approach };
  const path = [salon.entry, at(1.291, -3.42), at(-1.51, -3.42), at(-1.51, -6.8), at(-1.51, -9.207)];
  for (const q of [...path, ...path.slice(0, -1).reverse(), salon.approach]) {
    salon.walk(grid, p, q.x - p.x, q.z - p.z);
    expect(Math.hypot(p.x - q.x, p.z - q.z), JSON.stringify(q)).toBeLessThan(0.001);
    if (q !== salon.approach) expect(tasteArrival(q)).toBe(q);
  }
  for (const [x, z] of [
    [0, 0],
    [1.56, -4.27],
    [3.58, -1.45],
    [-1.16, -1.58],
    [-3.29, -4.43],
    [-0.237, -7.582],
    [-3.35, -8.13],
    [-1.51, -10.19],
  ]) {
    const q = at(x, z),
      { u, d } = salon.local(q);
    expect(salon.access(u, d)).toBe(false);
    expect(tasteArrival(q)).toBeUndefined();
  }
});
it('leaves a full shoulder width through the door and around the two corners', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Taste.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [9.02, 3.907, 12.7135],
    tolerance: 0.005,
    parts: { Taste_Front: 1, Taste_Room: 1, Taste_Led: 1, Taste_ShopGlass: 1 },
  });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = new MeshBasicMaterial({ side: DoubleSide });
  });
  for (const h of [0.516, 0.912, 1.203, 1.876, 2.13]) {
    for (const offset of [-0.267, 0, 0.267]) {
      const ray = (x: number, z: number, dx: number, dz: number) =>
        new Raycaster(new Vector3(x, h, z), new Vector3(dx, 0, dz)).intersectObject(scene)[0].distance;
      expect(ray(tastePlan.door + offset, 1.6, 0, -1)).toBeGreaterThan(5.32);
      expect(ray(tastePlan.door, -3.42 + offset, -1, 0)).toBeGreaterThan(3.127);
      expect(ray(-1.51 + offset, -3.42, 0, -1)).toBeGreaterThan(6.128);
    }
  }
});
it.skipIf(!existsSync(join(tilesDir(), 'g/0_0.bin.gz')))('keeps the tiles above the full slope', () => {
  const mesh = terrainMesh();
  const ground = (x: number, d: number) => {
    const point = at(x, d);
    return mesh(point.x, point.z)!;
  };
  const level = ground(0, 1) + tastePlan.floor;
  for (let i = 0; i < 31; i++) {
    for (let j = -10; j <= 10; j++) {
      const d = 0.22 - i * 0.4,
        u = j * 0.45;
      if (d < -tastePlan.frontDepth && (u > tastePlan.rearRight || u < tastePlan.rearLeft)) continue;
      expect(level - ground(u, d)).toBeGreaterThan(0.046);
    }
  }
  for (const x of [0.71, 1.291, 1.87]) {
    const lower = level - 0.158 - ground(x, 0.686);
    expect(lower).toBeGreaterThan(0.104);
    expect(lower).toBeLessThan(0.196);
  }
});
it('keeps the neighbouring buildings intact behind the two wide front rooms', () => {
  const cut = (u: number, d: number) =>
    tasteOpenings.some(({ x, z, width, depth }) => {
      const point = at(u, d);
      const across = (point.x - x) * Math.cos(taste.yaw) - (point.z - z) * Math.sin(taste.yaw);
      const back = (point.x - x) * Math.sin(taste.yaw) + (point.z - z) * Math.cos(taste.yaw);
      return Math.abs(across) < width && back < 0.44 && back > -depth;
    });
  for (const [x, d, expected] of [
    [-4.39, -4.82, true],
    [4.39, -4.82, true],
    [-4.39, -5.1, false],
    [1.44, -5.1, false],
    [1.33, -11.67, true],
    [-4.12, -11.67, true],
  ] as const) {
    expect(cut(x, d)).toBe(expected);
    expect(!!salon.visit(at(x, d))).toBe(expected);
  }
});
