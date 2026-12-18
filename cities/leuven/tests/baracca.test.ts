import { ovenFire } from '../../../web/src/game/counterLight.ts';
import { existsSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { baracca, baraccaPlan, pizzaArrival, pizzeria } from '../../../shared/baracca.ts';
import { join } from 'node:path';
import { tilesDir } from '../../../server/src/core/load.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const at = pizzeria.at;
it('opens the left door and keeps a path past the stools to the kitchen and both sides of the timber screen', () => {
  const shop = JSON.parse(readFileSync(dir + 'street-details.json', 'utf8')).centralStorefronts.find(
    ({ id }: { id: string }) => id === 'baracca',
  );
  expect([baracca.x, baracca.z, baracca.yaw]).toEqual([shop.x, shop.z, ((180 - shop.bearing) * Math.PI) / 180]);
  const grid = playableGrid(),
    p = { ...pizzeria.approach };
  const walk = (q: typeof p) => {
    pizzeria.walk(grid, p, q.x - p.x, q.z - p.z);
    expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(0.001);
  };
  const path = [pizzeria.entry, at(0.5, -1.95), at(0.5, -11.9)];
  for (const point of path) {
    walk(point);
    expect(pizzaArrival(p)).toBe(p);
  }
  walk(path[1]);
  walk(at(2.68, -1.95));
  walk(at(2.68, -11.67));
  walk(at(2.68, -1.95));
  walk(pizzeria.entry);
  walk(pizzeria.approach);
  for (const [x, z] of [
    [-1.42, -6],
    [-4.32, -5.22],
    [-0.51, -5.23],
    [1.98, -8],
    [4.05, -6.76],
    [1.12, -5.52],
    [0.74, -5.52],
    [2.94, -6.34],
    [-2.44, -3.72],
    [0, -0.8],
  ]) {
    expect(pizzaArrival(at(x, z))).toBeUndefined();
    expect(pizzeria.access(x - baraccaPlan.door, z)).toBe(false);
  }
});
it('keeps the open door and both aisles clear from ankle to eye height', async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'Baracca.glb')).buffer, '');
  checkBlender(scene, { metres: [10.35, 3.18, 14.23], tolerance: 0.1, parts: { Baracca_Room: 1, Baracca_Led: 1 } });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = new MeshBasicMaterial({ side: DoubleSide });
  });
  for (const offset of [-0.21, 0, 0.21]) {
    for (const [x, start, end] of [
      [baraccaPlan.door, 1, -3],
      [0.5, -1.95, -12.1],
      [2.68, -1.95, -12.1],
    ]) {
      for (const y of [0.37, 1.04, 1.85, 2.24]) {
        const hit = new Raycaster(new Vector3(x + offset, y, start), new Vector3(0, 0, -1)).intersectObject(scene)[0];
        expect(hit.point.z).toBeLessThan(end);
      }
    }
  }
});
it.skipIf(!existsSync(join(tilesDir(), 'g/0_-1.bin.gz')))('keeps the rising terrain clear of the board floor', () => {
  const mesh = terrainMesh();
  const ground = (x: number, z: number) => {
    const p = at(x, z);
    return mesh(p.x, p.z)!;
  };
  const floor = ground(0, 1) + baraccaPlan.floor;
  for (let i = 0; i < 28; i++)
    for (let j = -10; j <= 10; j++) expect(floor - ground(j * 0.505, -i * 0.5)).toBeGreaterThan(0.03);
});

it('separates all fourteen pairs of flames from the hanging lamps and pins their bases to the logs', async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'Baracca.glb')).buffer, '');
  const led = scene.getObjectByName('Baracca_Led') as Mesh;
  const { position, color } = led.geometry.attributes;
  const bases = new Set<string>();
  let wrong = 0;
  for (let i = 0; i < position.count; i++) {
    const flame = position.getX(i) < -3.8;
    if (flame !== color.getZ(i) < 0.1) wrong++;
    if (!flame) continue;
    const h = position.getY(i) - baraccaPlan.floor - 1.305;
    if (h < 0 || h > 0.311) wrong++;
    if (h < 0.00001) bases.add(position.getX(i).toFixed(5) + ',' + position.getZ(i).toFixed(5));
  }
  expect(wrong).toBe(0);
  expect(bases.size).toBe(14 * 2 * 7);
});

it('keeps the light steady at rest and in step with the fire across a skipped frame and the 16 second wrap', () => {
  const sample = (fps: number) => {
    const fire = ovenFire();
    for (let i = 0; i < 16 * fps; i++) {
      fire.advance(1 / fps);
      expect(Math.abs(fire.heat.value - 1)).toBeLessThanOrEqual(0.3);
    }
    expect(fire.heat.value).toBeCloseTo(1, 6);
    fire.advance(0.1);
    const heat = fire.heat.value;
    for (let i = 0; i < fps; i++) fire.advance(0);
    expect(fire.heat.value).toBe(heat);
    expect(heat).toBeGreaterThan(1.15);
    return heat;
  };
  expect(sample(30)).toBeCloseTo(sample(60), 6);
  expect(sample(120)).toBeCloseTo(sample(60), 6);
});
