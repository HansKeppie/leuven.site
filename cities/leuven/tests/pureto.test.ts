import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { shopElevation, type StreetWall } from '../../../web/src/game/winkelstraten.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const streets = JSON.parse(readFileSync(dir + 'winkelstraten.json', 'utf8')) as Record<string, StreetWall[]>;
const row = streets.Tiensestraat;
const wall = row.find(w => shopElevation(w)?.file === 'Pureto')!;
const [x, z, yaw, width] = wall;
const c = Math.cos(yaw), s = Math.sin(yaw);
const at = (u: number, d: number) => ({ x: x + c * u + s * d, z: z - s * u + c * d });

it('joins the neighbours at 15 and 19 and leaves both approaches clear', () => {
  const nav = playableGrid();
  for (const sign of [-1, 1]) {
    const edge = at(sign * width / 2, 0);
    const joins = row.filter(w => w !== wall).map(([a, b, angle, span]) =>
      Math.hypot(edge.x - a + sign * Math.cos(angle) * span / 2, edge.z - b - sign * Math.sin(angle) * span / 2),
    );
    expect(Math.min(...joins)).toBeLessThan(0.002);
  }
  for (let d = 1.65; d < 4; d += 0.1) expect(clearPath(nav, at(-6.3, d), at(6.6, d))).toBe(true);
  for (let u = 1.6; u <= 2.2; u += 0.04) expect(clearPath(nav, at(u, 4), at(u, 1.22))).toBe(true);
});

it('meets the brick bow above two tall windows and a lower right-hand door', async () => {
  const front = shopElevation(wall)!;
  expect(front.width).toBe(width);
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(dir + front.file + '.glb')).buffer, '',
  );
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse(o => { if (o instanceof Mesh) o.material = material; });
  scene.updateMatrixWorld(true);
  const bounds = (name: string) => {
    const geometry = (scene.getObjectByName('Pureto_' + name) as Mesh).geometry;
    geometry.computeBoundingBox();
    return geometry.boundingBox!;
  };
  const brick = bounds('Brick'), stone = bounds('Stone');
  expect(brick.max.x - brick.min.x).toBeCloseTo(width, 3);
  expect(brick.min.y).toBeLessThan(stone.max.y);
  expect(brick.max.y).toBeCloseTo(front.eave, 1);
  const rays = (u: number, h: number) =>
    new Raycaster(new Vector3(u, h, 2), new Vector3(0, 0, -1)).intersectObject(scene);
  for (const u of [-1.91, 0, 1.91]) expect(rays(u, 1.66)[0].object.name).toBe('Pureto_Glas');
  for (const u of [-1.91, 0]) expect(rays(u, 0.43)[0].object.name).toBe('Pureto_Stone');
  expect(rays(1.91, 0.43)[0].object.name).toBe('Pureto_Glas');
  const sign = rays(-0.25, 2.5);
  expect(sign[0].object.name).toBe('Pureto_Glas');
  expect(bounds('Letters').max.y).toBeLessThan(3);
  for (const h of [6.9, 10.7]) {
    expect(rays(0, h)[0].point.z).toBeGreaterThan(rays(2.12, h)[0].point.z + 0.27);
  }
  for (let u = -2.94; u <= 2.94; u += 0.11) {
    for (const h of [0.1, 1.71]) expect(rays(u, h)[0].point.z).toBeLessThan(0.63);
  }
});
