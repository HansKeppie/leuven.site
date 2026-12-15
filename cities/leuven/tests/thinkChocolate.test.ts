import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { shopElevation, type StreetWall } from '../../../web/src/game/winkelstraten.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const streets = JSON.parse(readFileSync(dir + 'winkelstraten.json', 'utf8')) as Record<string, StreetWall[]>;
const row = streets['Leopold Vanderkelenstraat'];
const wall = row.find(w => shopElevation(w)?.file === 'ThinkChocolate')!;
const [x, z, yaw, width] = wall;
const c = Math.cos(yaw), s = Math.sin(yaw);
const at = (u: number, d: number) => ({ x: x + c * u + s * d, z: z - s * u + c * d });

it('ends at the tea shop and leaves an unobstructed route from Ladeuzeplein', () => {
  const nav = playableGrid();
  for (const sign of [-1, 1]) {
    const edge = at(sign * width / 2, 0);
    const neighbour = row.find(([a, b, angle, span]) =>
      Math.hypot(edge.x - a + sign * Math.cos(angle) * span / 2, edge.z - b - sign * Math.sin(angle) * span / 2) < 0.002,
    );
    expect(neighbour?.[3]).toBe(sign < 0 ? 5.41 : 3.857);
    expect(shopElevation(neighbour!)).toBeUndefined();
  }
  for (let d = 1.65; d < 4; d += 0.1) expect(clearPath(nav, at(-6.3, d), at(6.6, d))).toBe(true);
  for (let u = -2; u <= -1.5; u += 0.05) expect(clearPath(nav, at(u, 4), at(u, 1.32))).toBe(true);
});

it('sets the door between curved cases under one arch and the round sign in the other', async () => {
  const front = shopElevation(wall)!;
  expect(front.width).toBe(width);
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + front.file + '.glb')).buffer, '',
  );
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse(o => { if (o instanceof Mesh) o.material = material; });
  scene.updateMatrixWorld(true);
  const bounds = (name: string) => {
    const geometry = (scene.getObjectByName('ThinkChocolate_' + name) as Mesh).geometry;
    geometry.computeBoundingBox();
    return geometry.boundingBox!;
  };
  const brick = bounds('Brick'), cloth = bounds('Awning'), letters = bounds('Letters');
  expect(brick.max.x - brick.min.x).toBeCloseTo(width, 3);
  expect(brick.max.y).toBeCloseTo(front.eave, 2);
  expect(cloth.min.y).toBeGreaterThan(3.4);
  expect(bounds('Frame').max.z).toBeLessThan(0.55);
  expect(letters.max.x - letters.min.x).toBeLessThan(cloth.max.x - cloth.min.x);
  const ray = (u: number, h: number) =>
    new Raycaster(new Vector3(u, h, 2), new Vector3(0, 0, -1)).intersectObject(scene)[0];
  for (const x of [-2.9, -1.75, -0.83, 2.67]) expect(ray(x, 1.38).object.name).toBe('ThinkChocolate_Glas');
  for (const x of [-2.9, -0.83]) expect(ray(x, 1.38).point.z).toBeGreaterThan(ray(-1.75, 1.38).point.z + 0.2);
  expect(ray(1.71, 1.94).object.name).toBe('ThinkChocolate_Letters');
  expect(ray(0, 1.71).object.name).toBe('ThinkChocolate_Brick');
  expect(ray(0, 1.81).object.name).toBe('ThinkChocolate_Frame');
});
