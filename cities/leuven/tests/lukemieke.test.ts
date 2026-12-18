import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector2, Vector3 } from 'three';
import { lunchRoom, lunchPlan, lunchArrival } from '../../../shared/lukemieke.ts';
import { lukemieke } from '../../../shared/fittedFronts.ts';
import { glassDoor, lunchSwing } from '../../../web/src/game/lunchRoom.ts';
import { playableGrid } from './playableGrid.ts';

it('turns right beyond the door, reaches the buffet and gets back out on the city grid', () => {
  const grid = playableGrid();
  const p = { ...lunchRoom.approach };
  const go = (q: typeof p) => {
    lunchRoom.walk(grid, p, q.x - p.x, q.z - p.z);
    expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(0.001);
  };
  const path = [
    lunchRoom.approach,
    lunchRoom.entry,
    lunchRoom.at(0, -1.84),
    lunchRoom.at(0, -6.09),
    lunchRoom.at(0.32, -8.84),
  ];
  for (const q of path) go(q);
  expect(lunchArrival(p)).toBe(p);
  for (const q of path.reverse()) go(q);
  expect(lunchArrival(p)).toBeUndefined();
  for (const [x, d] of [...lunchPlan.tables, [1.58, -9.6], [-0.91, -8.24], [0, -0.8]]) {
    expect(lunchArrival(lunchRoom.at(x, d))).toBeUndefined();
    expect(lunchRoom.access(x - lukemieke.door, d)).toBe(false);
  }
});
it('moves the glass, lettering and pull out of the doorway and shuts again behind the visitor', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Lukemieke.glb')).buffer,
    '',
  );
  const rail = new Vector2(-1, 0);
  const move = glassDoor(scene, rail);
  const leaf = scene.getObjectByName('Lukemieke_Door')!;
  // Trace the bottom left corner through a reversal from either side.
  for (const side of [-1, 1]) {
    for (const d of [3, 2.44, 2.055, 2.5, 2.055, 1.45, 0, 1.29, 2.055, 3]) {
      move(lunchRoom.point(0, d * side));
      const toe = leaf.localToWorld(new Vector3(-2.509, 0.16, 0.15));
      expect(toe.x).toBeCloseTo(-1.313 + rail.x * 1.196, 6);
      expect(toe.z).toBeCloseTo(0.15 + rail.y * 1.196, 6);
      if (d === 2.055) expect(rail.y).toBeCloseTo(-Math.SQRT1_2, 6);
    }
  }
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = new MeshBasicMaterial({ side: DoubleSide });
  });
  function cast(x: number, y: number) {
    scene.updateMatrixWorld(true);
    return new Raycaster(new Vector3(x, y, 1), new Vector3(0, 0, -1)).intersectObject(scene)[0];
  }
  expect(lunchSwing(lunchRoom.point(0, 1.3))).toBeCloseTo(-Math.PI / 2);
  move(lunchRoom.point(0, 0));
  for (const offset of [-0.26, 0, 0.26])
    for (const y of [0.48, 1.25, 1.92]) expect(cast(lukemieke.door + offset, y).point.z).toBeLessThan(-2);
  for (const q of [lunchRoom.at(0, -3.1), lunchRoom.approach]) {
    move(q);
    expect(cast(lukemieke.door, 0.84).object.name).toBe('Lukemieke_Pane');
  }
});
it('keeps a clear line of sight along the aisle to the buffet', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Lukemieke.glb')).buffer,
    '',
  );
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = new MeshBasicMaterial({ side: DoubleSide });
  });
  scene.updateMatrixWorld(true);
  // The upper storey ends above the hanging panel, clear of the dining room.
  const panel = new Raycaster(new Vector3(0, 3.21, -5.3), new Vector3(0, 0, -1)).intersectObject(scene)[0];
  expect(panel.object.name).toBe('Lukemieke_Room');
  expect(panel.point.z).toBeLessThan(-7.24);
  for (const x of [-0.11, 0.36, 0.78]) {
    const ray = new Raycaster(new Vector3(x, 1.74, -1.8), new Vector3(0, 0, -1));
    expect(ray.intersectObject(scene)[0].point.z).toBeLessThan(-9.7);
    for (const z of [-2, -4, -7.3, -9.77]) {
      const down = new Raycaster(new Vector3(x, 0.41, z), new Vector3(0, -1, 0));
      expect(down.intersectObject(scene)[0].point.y).toBeCloseTo(lunchPlan.floor, 2);
    }
  }
});

it('sets four high rims and a spoon beside each dish in a single dining room mesh', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Lukemieke.glb')).buffer,
    '',
  );
  scene.updateMatrixWorld(true);
  const room = scene.getObjectByName('Lukemieke_Room') as Mesh;
  room.material = new MeshBasicMaterial({ side: DoubleSide });
  const x = lunchPlan.buffet + 0.408;
  function level(u: number, d: number) {
    const ray = new Raycaster(new Vector3(x + u, lunchPlan.floor + 1.31, d), new Vector3(0, -1, 0));
    return ray.intersectObject(room)[0].point.y - lunchPlan.floor;
  }
  expect(lunchPlan.dishes).toHaveLength(4);
  for (const z of lunchPlan.dishes) {
    expect(level(-0.207, z)).toBeCloseTo(1.196, 2);
    expect(level(0, z)).toBeGreaterThan(1.21);
    expect(level(-0.1, z + 0.263)).toBeGreaterThan(1.083);
    expect(level(0.083, z + 0.263)).toBeCloseTo(1.082, 2);
    expect(level(-0.09, z + 0.216)).toBeCloseTo(1.064, 3);
  }
  expect(room.geometry.index!.count / 3).toBeLessThan(75000);
});
