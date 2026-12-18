import { existsSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { besloten, comicPlan, comicArrival, comicShop } from '../../../shared/comics.ts';
import { join } from 'node:path';
import { tilesDir } from '../../../server/src/core/load.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const at = comicShop.at;
it('opens the yellow door, both comic aisles and a way back past the till', () => {
  const shop = JSON.parse(readFileSync(dir + 'street-details.json', 'utf8')).centralStorefronts.find(
    ({ id }: { id: string }) => id === 'besloten',
  );
  expect([besloten.x, besloten.z, besloten.yaw]).toEqual([shop.x, shop.z, ((180 - shop.bearing) * Math.PI) / 180]);
  const grid = playableGrid(),
    p = { ...comicShop.approach };
  const walk = (q: typeof p) => {
    comicShop.walk(grid, p, q.x - p.x, q.z - p.z);
    expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(0.001);
  };
  const path = [
    comicShop.entry,
    at(1.51, -1.84),
    at(1.51, -7.47),
    at(-1.22, -7.47),
    at(-1.52, -6.95),
    at(-1.52, -1.84),
    comicShop.entry,
  ];
  for (const point of [...path, ...path.reverse()]) {
    walk(point);
    expect(comicArrival(p)).toBe(p);
  }
  walk(comicShop.approach);
  // The July 2025 shop profile reports sixty square metres.
  expect(2 * comicPlan.halfWidth * comicPlan.depth).toBeCloseTo(60, 1);
  expect(comicArrival(at(1.47, -9.1))).toBeDefined();
  for (const [x, z] of [
    [-0.82, -3.61],
    [0.52, -6.03],
    [0.2, -9.34],
    [-1.52, -8.67],
    [-1.903, -7.76],
    [2.26, -5.52],
    [0, -0.8],
  ]) {
    expect(comicArrival(at(x, z))).toBeUndefined();
    expect(comicShop.access(x - comicPlan.door, z)).toBe(false);
  }
});
it('keeps the open door and both aisles clear from ankle to eye height', async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'Besloten.glb')).buffer, '');
  checkBlender(scene, { metres: [5.98, 3.32, 10.82], tolerance: 0.1, parts: { Besloten_Room: 1, Besloten_Led: 1 } });
  const mesh = scene.getObjectByName('Besloten_Room') as Mesh;
  const uv = mesh.geometry.getAttribute('uv');
  const issues = new Set<number>();
  for (let i = 0; i < uv.count; i++) {
    if (!uv.getX(i)) continue;
    issues.add(Math.floor(uv.getY(i) * 4) * 8 + Math.floor(uv.getX(i) * 8));
  }
  expect(issues.size).toBe(32);
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = new MeshBasicMaterial({ side: DoubleSide });
  });
  for (const offset of [-0.21, 0, 0.21]) {
    for (const [x, start, end] of [
      [comicPlan.door, 1, -3],
      [1.51, -1.95, -9.3],
      [-1.52, -1.95, -7.35],
    ]) {
      for (const y of [0.37, 1.04, 1.85, 2.24]) {
        const hit = new Raycaster(new Vector3(x + offset, y, start), new Vector3(0, 0, -1)).intersectObject(scene)[0];
        expect(hit.point.z).toBeLessThan(end);
      }
    }
  }
});
it.skipIf(!existsSync(join(tilesDir(), 'g/0_-1.bin.gz')))(
  'keeps the sloping ground below the comic shop floor',
  () => {
    const mesh = terrainMesh();
    const ground = (x: number, z: number) => {
      const p = at(x, z);
      return mesh(p.x, p.z)!;
    };
    const floor = ground(0, 1) + comicPlan.floor;
    for (let i = 0; i < 21; i++)
      for (let j = -10; j <= 10; j++) expect(floor - ground(j * 0.289, -i * 0.5)).toBeGreaterThan(0.03);
  },
);

it('separates the 352 varnished albums from the three posters and aligns the 18 lamps', async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'Besloten.glb')).buffer, '');
  const mesh = scene.getObjectByName('Besloten_Room') as Mesh;
  const { uv, position: p, normal: n } = mesh.geometry.attributes;
  const counts = [0, 0, 0, 0];
  for (let i = 0; i < uv.count; i++) {
    if (!uv.getX(i)) continue;
    const poster = p.getZ(i) > 0.43 || (p.getX(i) > 2.36 && p.getZ(i) > -0.7);
    if (poster) counts[0]++;
    else if (n.getY(i) > 0.99) counts[1]++;
    else if (Math.abs(n.getX(i)) > 0.99) counts[2]++;
    else if (n.getZ(i) > 0.99) counts[3]++;
  }
  expect(counts).toEqual([3 * 4, 92 * 4, 240 * 4, 20 * 4]);
  const lamps = (scene.getObjectByName('Besloten_Led') as Mesh).geometry.attributes.position;
  const disks = new Set();
  for (let i = 0; i < lamps.count; i++) {
    const x = lamps.getX(i),
      y = lamps.getY(i) - comicPlan.floor,
      z = lamps.getZ(i);
    if (y < 1) continue; // Thirteen small bulbs along the front of the till.
    const overhead = Math.abs(x) < 0.3;
    const table = z > -4.82 ? comicPlan.islands[0] : comicPlan.islands[1];
    const center = overhead
      ? table + 0.5 * Math.round((z - table) * 2)
      : -0.91 - 1.59 * Math.round((-z - 0.91) / 1.59);
    const track = overhead ? 0 : Math.sign(x) * 1.82;
    expect(Math.hypot(x - track, z - center)).toBeCloseTo(overhead ? 0.232 : 0.069, 4);
    expect(Math.abs(y - (overhead ? 2.022 : 2.546))).toBeLessThan(0.01);
    disks.add([track, center].join('/'));
  }
  expect(disks.size).toBe(18);
});
