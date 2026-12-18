import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { mok, mokArrival, mokBar, mokPlan } from '../../../shared/mok.ts';
import { tilesDir } from '../../../server/src/core/load.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const at = mokBar.at;
it('walks from the chapel side to the pickup end, through the arch and back', () => {
  expect(mok.name).toBe('MOK');
  expect(mok.width).toBeCloseTo(2 * mokPlan.halfWidth, 4);
  const grid = playableGrid(),
    p = { ...mokBar.approach };
  const route = [mokBar.entry, at(-0.94, -1.84), at(-0.94, -3.49), at(-0.94, -6.47), at(-0.94, -8.77)];
  for (const q of [...route, ...route.slice().reverse(), mokBar.approach]) {
    mokBar.walk(grid, p, q.x - p.x, q.z - p.z);
    expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(0.001);
    if (q !== mokBar.approach) expect(mokArrival(p)).toBe(p);
  }
  for (const [x, z] of [
    [0.5, -0.35],
    [0.4, -2.3],
    [0.86, -4],
    [1.69, -3.49],
    [0.34, -6.93],
    [0.71, -7.52],
    [0.9, -8.55],
  ]) {
    expect(mokBar.access(x - mokPlan.door, z)).toBe(false);
    expect(mokArrival(at(x, z))).toBeUndefined();
  }
});
it('keeps the customer aisle clear under the pendants and the arch in the finished room', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Mok.glb')).buffer,
    '',
  );
  checkBlender(scene, { metres: [4.438, 3.308, 10.666], tolerance: 0.005, parts: { Mok_Room: 1, Mok_Led: 1 } });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = new MeshBasicMaterial({ side: DoubleSide });
  });
  for (const x of [-1.57, -1.392, -1.18]) {
    for (const y of [0.23, 0.83, 1.52, 1.94]) {
      const hit = new Raycaster(new Vector3(x, y, 1.5), new Vector3(0, 0, -1)).intersectObject(scene)[0];
      expect(hit.point.z).toBeLessThan(-9);
    }
  }
  // The number plate sits on the face of the left pier, 53.7 cm out.
  for (const x of [-2.167, -2.093, -2.019]) {
    const plate = new Raycaster(new Vector3(x, 1.796, 1), new Vector3(0, 0, -1)).intersectObject(scene)[0];
    expect(plate.point.z).toBeGreaterThan(0.537);
  }
  const hit = new Raycaster(new Vector3(-1, 1.45, mokPlan.espresso), new Vector3(1, 0, 0)).intersectObject(scene)[0];
  expect(hit.point.x).toBeCloseTo(1.43, 1);
});
it.skipIf(!existsSync(join(tilesDir(), 'g/0_-1.bin.gz')))(
  'keeps floor tiles above the falling grade behind the window',
  () => {
    const mesh = terrainMesh();
    const ground = (x: number, z: number) => {
      const p = at(x, z);
      return mesh(p.x, p.z)!;
    };
    const level = ground(0, 1) + mokPlan.floor;
    for (let i = 0; i < 22; i++)
      for (let j = -10; j <= 10; j++) expect(level - ground(j * 0.216, 0.46 - i * 0.49)).toBeGreaterThan(0.07);
  },
);
