import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { shopElevation, soigneurWall } from '../../../web/src/game/winkelstraten.ts';
import { playableGrid } from './playableGrid.ts';

const [x, z, yaw, width] = soigneurWall;
const c = Math.cos(yaw), s = Math.sin(yaw);
const at = (u: number, d: number) => ({ x: x + c * u + s * d, z: z - s * u + c * d });

it('ends at the side street and adjoining house, leaving the pavement and centre approach free', () => {
  expect(at(-width / 2, 0)).toEqual({ x: -199.1875, z: 427.75 });
  expect(at(width / 2, 0)).toEqual({ x: -211.0625, z: 423.5 });
  expect(soigneurWall[4]).toBe(32.125);
  const nav = playableGrid();
  for (let d = 1.65; d < 4.5; d += 0.1) expect(clearPath(nav, at(-8.9, d), at(8.7, d))).toBe(true);
  for (let u = -0.5; u < 0.51; u += 0.05) expect(clearPath(nav, at(u, 5), at(u, 1.45))).toBe(true);
});

it('puts the wordmark on the recessed glass door and the hanging bicycle inside the next pane', async () => {
  const front = shopElevation(soigneurWall)!;
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/' + front.file + '.glb')).buffer, '',
  );
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse(o => { if (o instanceof Mesh) o.material = material; });
  scene.updateMatrixWorld(true);
  const bounds = (name: string) => {
    const geometry = (scene.getObjectByName('Soigneur_' + name) as Mesh).geometry;
    geometry.computeBoundingBox();
    return geometry.boundingBox!;
  };
  const brick = bounds('Brick'), bike = bounds('Bicycle'), lettering = bounds('Letters');
  expect(brick.max.x - brick.min.x).toBeCloseTo(width, 3);
  expect(brick.max.y).toBeCloseTo(front.eave, 3);
  expect(bounds('Frame').max.z).toBeLessThan(0.65);
  expect(Math.max(-lettering.min.x, lettering.max.x)).toBeLessThan(0.6);
  const ray = (u: number, h: number) =>
    new Raycaster(new Vector3(u, h, 2), new Vector3(0, 0, -1)).intersectObject(scene)[0];
  const bay = width / 5;
  for (let i = -2; i <= 2; i++) {
    const u = i * bay;
    expect(ray(u, 1.56).object.name).toBe('Soigneur_Glas');
    expect(ray(u, 0.32).object.name === 'Soigneur_Glas').toBe(i === 0 || i === 2);
    expect(ray(u, 7.23).object.name).toBe('Soigneur_Frame');
    expect(ray(u, 9.81)?.object.name).toBe(Math.abs(i) === 1 ? 'Soigneur_Dormers' : undefined);
  }
  expect(bike.min.x).toBeGreaterThan(-bay - 0.7);
  expect(bike.max.x).toBeLessThan(-bay + 0.7);
  expect(bike.max.z).toBeLessThan(ray(-bay, 1.92).point.z);
  expect(lettering.max.z).toBeGreaterThan(ray(0, 1.56).point.z);
  expect(lettering.max.z).toBeLessThan(ray(bay, 1.56).point.z);
  expect(ray(0, 9.81)).toBeUndefined();
  expect(bounds('Dormers').max.z).toBeLessThan(0);
});
