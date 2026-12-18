import { taproom } from '../../../shared/domus.ts';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { valckOpening, musselRoom, valckArrival, valckPlan } from '../../../shared/valck.ts';
import { tilesDir } from '../../../server/src/core/load.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const at = musselRoom.at;
it('reaches the bar beside the pulled out chair and leaves through the pale door', () => {
  const grid = playableGrid();
  const p = { ...musselRoom.approach };
  const path = [musselRoom.entry, at(0.075, -1.89), at(0.075, -7.76), at(0, -9.6)];
  for (const q of [...path, ...path.slice(0, -1).reverse(), musselRoom.approach]) {
    musselRoom.walk(grid, p, q.x - p.x, q.z - p.z);
    expect(Math.hypot(p.x - q.x, p.z - q.z), JSON.stringify(q)).toBeLessThan(0.001);
    if (q !== musselRoom.approach) expect(valckArrival(q)).toBe(q);
  }
  for (const [x, z] of [
    [0, 0],
    [1.13, -1.19],
    [0.801, -4.58],
    [-2.08, -5.61],
    [0, -10.51],
    [2, -9.7],
  ]) {
    const q = at(x, z),
      { u, d } = musselRoom.local(q);
    expect(musselRoom.access(u, d)).toBe(false);
    expect(valckArrival(q)).toBeUndefined();
  }
  expect(valckArrival(at(0.801, -3.23))).toBeDefined();
});
it('leaves the adjacent taproom and its door to Domus', () => {
  for (const p of [taproom.entry, taproom.exit, taproom.approach, taproom.at(-2, -11)])
    expect(musselRoom.handles(p)).toBe(false);
});
it('leaves room for shoes and shoulders from the pavement to the bar', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Valck.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [8.93, 3.94, 13.4745],
    tolerance: 0.005,
    parts: { Valck_Room: 1, Valck_Led: 1 },
  });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = new MeshBasicMaterial({ side: DoubleSide });
  });
  for (const h of [0.401, 0.95, 1.203, 1.876, 2.27]) {
    for (const offset of [-0.267, 0, 0.267]) {
      const ray = (x: number, z: number, skew = 0) =>
        new Raycaster(new Vector3(x + offset - z * skew, h, z), new Vector3(skew, 0, -1).normalize()).intersectObject(
          scene,
        )[0].point.z;
      expect(ray(valckPlan.door, 1.6)).toBeLessThan(-2.01);
      expect(ray(0.075, -1.89, valckPlan.skew)).toBeLessThan(-10.09);
    }
  }
});
it.skipIf(!existsSync(join(tilesDir(), 'g/0_0.bin.gz')))('keeps the tiles above the full slope', () => {
  const mesh = terrainMesh();
  const ground = (x: number, d: number) => {
    const point = at(x, d);
    return mesh(point.x, point.z)!;
  };
  const level = ground(0, 1) + valckPlan.floor;
  for (let i = 0; i < 31; i++)
    for (let j = -10; j <= 10; j++) expect(level - ground(j * 0.331, 0.0 - i * 0.41)).toBeGreaterThan(0.053);
  for (const x of [1.74, 2.295, 2.873]) {
    const lower = level - 2 * 0.14 - ground(x, 1.005);
    expect(lower).toBeGreaterThan(0.101);
    expect(lower).toBeLessThan(0.196);
  }
});

it('cuts out the old building at both ends of the skewed passage without opening either neighbour', () => {
  const { x, z, yaw, width, depth } = valckOpening;
  const cut = (u: number, d: number) => {
    const p = at(u, d);
    const across = (p.x - x) * Math.cos(yaw) - (p.z - z) * Math.sin(yaw);
    const back = (p.x - x) * Math.sin(yaw) + (p.z - z) * Math.cos(yaw);
    return Math.abs(across) < width && back < 0.44 && back > -depth;
  };
  for (const z of [0, -5, -11, -12.31]) {
    for (const k of [-1, 1]) {
      expect(cut(k * 3.29, z)).toBe(true);
      expect(cut(k * 3.38, z)).toBe(false);
    }
  }
});
