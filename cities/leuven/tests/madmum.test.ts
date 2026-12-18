import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { coffeeArrival, coffeeHouse, coffeePlan, coffeeWindows } from '../../../shared/madmum.ts';
import { frontPoint } from '../../../shared/fittedFronts.ts';
import { pizzeria } from '../../../shared/baracca.ts';
import { tilesDir } from '../../../server/src/core/load.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const at = coffeeHouse.at;
it('opens the right arch, both sides of the counter and the way back past the roaster', () => {
  const grid = playableGrid(),
    p = { ...coffeeHouse.approach };
  const path = [
    coffeeHouse.entry,
    at(1.84, -3.22),
    at(2.42, -3.22),
    at(0.37, -3.22),
    at(-1.06, -3.22),
    at(-1.06, -4.18),
  ];
  for (const q of [...path, ...path.slice().reverse(), coffeeHouse.approach]) {
    expect(coffeeHouse.handles(p)).toBe(true);
    coffeeHouse.walk(grid, p, q.x - p.x, q.z - p.z);
    expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(0.001);
    if (q !== coffeeHouse.approach) expect(coffeeArrival(p)).toBe(p);
  }
  for (const q of [pizzeria.approach, pizzeria.entry, pizzeria.at(0.4, -11.5)])
    expect(coffeeHouse.handles(q)).toBe(false);
  for (const [x, z] of [
    [-2.34, -1.27],
    [-2.2, -3.21],
    [3.3, -2.91],
    [0.37, -4.75],
    [2.67, -0.63],
    [0, -0.8],
  ]) {
    expect(coffeeArrival(at(x, z))).toBeUndefined();
    expect(coffeeHouse.access(x - coffeePlan.door, z)).toBe(false);
  }
});
it('follows the actual window wall from the corner to the next house', () => {
  for (let i = 1; i <= 7; i++) {
    expect(coffeeHouse.visit(frontPoint(coffeeWindows, i, -0.12))?.inside).toBe(true);
    expect(coffeeHouse.visit(frontPoint(coffeeWindows, i, 0.15))?.inside).toBeFalsy();
    expect(coffeeHouse.visit(at(-3.42, -i + 0.32))?.inside).toBeFalsy();
  }
});
it('leaves a clear view through the door, down to the espresso machine', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Madmum.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [11.44, 16.49, 7.8],
    tolerance: 0.12,
    parts: { Madmum_Room: 1, Madmum_ShopGlass: 1, Madmum_Screen: 1, Madmum_FineStone: 1, Madmum_Led: 1 },
  });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = new MeshBasicMaterial({ side: DoubleSide });
  });
  for (const x of [coffeePlan.door - 0.31, coffeePlan.door, coffeePlan.door + 0.31]) {
    for (const y of [0.23, 0.83, 1.52, 2.14]) {
      const hit = new Raycaster(new Vector3(x, y, 1.5), new Vector3(0, 0, -1)).intersectObject(scene)[0];
      expect(hit.point.z).toBeLessThan(-4.38);
    }
  }
  const hit = new Raycaster(new Vector3(0.37, 1.46, -3.4), new Vector3(0, 0, -1)).intersectObject(scene)[0];
  expect(hit.point.z).toBeCloseTo(coffeePlan.counter - 0.081, 1);
});
it.skipIf(!existsSync(join(tilesDir(), 'g/0_-1.bin.gz')))(
  'keeps the tiles above the street on both elevations',
  () => {
    const mesh = terrainMesh();
    const ground = (x: number, z: number) => {
      const p = at(x, z);
      return mesh(p.x, p.z)!;
    };
    const floor = ground(0, 1) + coffeePlan.floor;
    for (let i = 0; i < 17; i++)
      for (let j = -10; j <= 10; j++) {
        const d = -i * 0.4;
        expect(floor - ground(j * (j > 0 ? 0.33 - 0.0418 * d : 0.33), d)).toBeGreaterThan(0.03);
      }
  },
);
