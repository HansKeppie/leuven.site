import { inflateSync } from 'node:zlib';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { staal, steelArrival, steelCafe, steelPlan } from '../../../shared/staal.ts';
import { tilesDir } from '../../../server/src/core/load.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';
const at = steelCafe.at;
it('opens one coffee bar on Dirk Boutslaan and retires the Mechelsestraat sign', () => {
  const windows = JSON.parse(readFileSync('cities/leuven/static/game/windows.json', 'utf8'));
  expect(windows.filter(([name]: string[]) => name === 'Koffie en Staal')).toEqual([
    ['Koffie en Staal', 'Dirk Boutslaan', 'cafe', staal.x, staal.z, staal.yaw, 7.55],
  ]);
  const details = JSON.parse(readFileSync('cities/leuven/static/game/street-details.json', 'utf8'));
  expect(details.mechelsestraat.shops.some((s: { name: string }) => s.name === 'Koffie en Staal')).toBe(false);
});
it('walks down the aisle to the bouquet and back past the right side of the window', () => {
  const grid = playableGrid(),
    p = { ...steelCafe.approach };
  const route = [steelCafe.entry, at(-0.32, -3.26), at(-0.32, -7.2), at(-0.32, -10.51), at(0.16, -11.63)];
  for (const q of [...route, ...route.slice().reverse(), steelCafe.approach]) {
    steelCafe.walk(grid, p, q.x - p.x, q.z - p.z);
    expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(0.001);
    if (q !== steelCafe.approach) expect(steelArrival(p)).toBe(p);
  }
  for (const [x, z] of [
    [0, 0],
    [-2.64, -1.34],
    [-2.69, -5.27],
    [-1.85, -3.35],
    [1.45, -8.13],
    [3.17, -8.4],
    [-1.34, -12.1],
    [0, -13.6],
  ]) {
    expect(steelCafe.access(x - steelPlan.door, z)).toBe(false);
    expect(steelArrival(at(x, z))).toBeUndefined();
  }
});
it('fits the steel frame and plants within number 12 and clears the door and the centre aisle', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Staal.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [7.6, 3.914, 18.299],
    tolerance: 0.005,
    parts: { Staal_Room: 1, Staal_Led: 1, Staal_Front: 1, Staal_ShopGlass: 1 },
  });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = new MeshBasicMaterial({ side: DoubleSide });
  });
  for (const h of [0.265, 0.824, 1.51, 2.1])
    for (const offset of [-0.32, 0, 0.32]) {
      const ray = (x: number, z: number) =>
        new Raycaster(new Vector3(x, h, z), new Vector3(0, 0, -1)).intersectObject(scene)[0].point.z;
      expect(ray(steelPlan.door + offset, 2)).toBeLessThan(-2.01);
      expect(ray(-0.286 + offset, -2.16)).toBeLessThan(-11.11);
    }
});
it.skipIf(!existsSync(join(tilesDir(), 'g/0_-1.bin.gz')))('clears the slope between the sill and skylights', () => {
  const mesh = terrainMesh();
  const ground = (x: number, z: number) => {
    const a = at(x, z);
    return mesh(a.x, a.z)!;
  };
  const level = ground(0, 1) + steelPlan.floor;
  for (let i = 0; i < 34; i++)
    for (let j = -10; j <= 10; j++) expect(level - ground(j * 0.373, 0.4 - i * 0.514)).toBeGreaterThan(0.05);
});

it('grounds the rotated steel chair legs and leaves the centre aisle clear', () => {
  // A single unfiltered greyscale chunk, with the shop window in row zero.
  const png = readFileSync('cities/leuven/static/game/materials/staal-floor.png');
  const width = png.readUInt32BE(16),
    height = png.readUInt32BE(20);
  const bytes = inflateSync(png.subarray(41, 41 + png.readUInt32BE(33)));
  expect(bytes.length).toBe((width + 1) * height);
  const shadow = (x: number, d: number) => {
    const row = Math.floor((-d / steelPlan.depth) * height);
    return bytes[row * (width + 1) + 1 + Math.floor((0.5 + x / (2 * steelPlan.halfWidth)) * width)] / 255;
  };
  for (const z of steelPlan.rounds) {
    expect(shadow(-0.32, z)).toBeLessThan(0.02);
    for (const k of [-1, 1])
      for (const u of [-0.202, 0.202])
        for (const d of [-0.19, 0.19]) {
          const a = (k === 1 ? Math.PI : 0) + 0.225;
          expect(
            shadow(
              1.446 + k * 0.185 + u * Math.cos(a) + d * Math.sin(a),
              z + k * 0.621 + d * Math.cos(a) - u * Math.sin(a),
            ),
          ).toBeGreaterThan(0.91);
        }
  }
});
