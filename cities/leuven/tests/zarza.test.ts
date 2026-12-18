import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { glassRoom, zarzaArrival, zarzaLevel, zarzaPlan, zarza, zarzaSteps } from '../../../shared/zarza.ts';
import { squareDisplays } from '../../../shared/bondWest.ts';
import { tilesDir } from '../../../server/src/core/load.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const at = glassRoom.at;
it('walks from the door beside the piano into the conservatory and back', () => {
  expect(squareDisplays[16].name).toBe('92');
  expect(zarza.width).toBeGreaterThan(2 * zarzaPlan.halfWidth);
  const grid = playableGrid();
  const p = { ...glassRoom.approach };
  const path = [glassRoom.entry, at(0, -1.84), at(0, -7.3), at(0, -9.69), at(0, -17.33)];
  for (const q of [...path, ...path.slice(0, -1).reverse(), glassRoom.approach]) {
    glassRoom.walk(grid, p, q.x - p.x, q.z - p.z);
    expect(Math.hypot(p.x - q.x, p.z - q.z), JSON.stringify(q)).toBeLessThan(0.001);
    if (q !== glassRoom.approach) expect(zarzaArrival(q)).toBe(q);
  }
  for (const [x, z] of [
    [0, 0],
    [-1.71, -3.3],
    [-1.31, -6.7],
    [1.66, -3.48],
    [-2, -9.6],
    [1.6, -11.64],
    [0.83, -16],
    [-1.7, -13.7],
  ]) {
    const q = at(x, z),
      { u, d } = glassRoom.local(q);
    expect(glassRoom.access(u, d)).toBe(false);
    expect(zarzaArrival(q)).toBeUndefined();
  }
});
it('keeps the path clear and the two panes on the old window line', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Zarza.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [5.8165, 5.8085, 22.8724],
    tolerance: 0.005,
    parts: { Zarza_Room: 1, Zarza_Led: 1, Zarza_Front: 1, Zarza_ShopGlass: 1 },
  });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = new MeshBasicMaterial({ side: DoubleSide });
  });
  const ray = (x: number, y: number, z: number) =>
    new Raycaster(new Vector3(x, y, z), new Vector3(0, 0, -1)).intersectObject(scene)[0];
  for (const x of [-0.019, 1.608]) {
    // Aim above the planter and below the transom.
    const pane = ray(x, 1.754, 2.1);
    expect(pane.object.name).toBe('Zarza_ShopGlass');
    expect(pane.point.z).toBeCloseTo(0.502, 3);
  }
  // The courtyard has depth behind the glass but the doors stay closed.
  const garden = ray(.441, 1.77, -17.48);
  expect(garden.object.name).toBe('Zarza_ShopGlass');
  expect(garden.point.z).toBeCloseTo(-18.408, 2);
  expect(zarzaArrival(at(.44, -19.2))).toBeUndefined();
  for (const h of [0.87, 1.203, 1.876, 2.27, 2.57]) {
    for (const offset of [-0.267, 0, 0.267]) {
      expect(ray(zarzaPlan.door + offset, h, 1.6).point.z).toBeLessThan(-2.01);
      expect(ray(offset, h, -1.84).point.z).toBeLessThan(-18.15);
    }
  }
  for (const z of [-1.84, -9.36, -9.78, -12, -17]) {
    const hit = new Raycaster(new Vector3(0, 1.38, z), new Vector3(0, -1, 0)).intersectObject(scene)[0];
    expect(Math.abs(hit.point.y - zarzaLevel(z))).toBeLessThan(0.11);
  }
});
it.skipIf(!existsSync(join(tilesDir(), 'g/0_0.bin.gz')))('keeps both landings above the uphill site', () => {
  const mesh = terrainMesh();
  const ground = (x: number, d: number) => {
    const point = at(x, d);
    return mesh(point.x, point.z)!;
  };
  const pavement = ground(0, 1);
  for (let i = 0; i <= 46; i++)
    for (let j = -10; j <= 10; j++)
      expect(pavement + zarzaLevel(-i * 0.4) - ground(j * 0.273, -i * 0.4)).toBeGreaterThan(0.05);
  expect(zarzaSteps.tread(2, 0, zarzaLevel(0))).toBeCloseTo(0.152, 4);
  expect(zarzaLevel(-10) - zarzaLevel(-8)).toBeCloseTo(0.34, 4);
});
