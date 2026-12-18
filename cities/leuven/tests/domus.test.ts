import { existsSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { domus, domusArrival, domusPlan, taproom } from '../../../shared/domus.ts';
import { join } from 'node:path';
import { tilesDir } from '../../../server/src/core/load.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
it('fits the existing mural and leaves a straight walk between the terrace tables', () => {
  const shop = JSON.parse(readFileSync(dir + 'street-details.json', 'utf8')).centralStorefronts.find(
    ({ id }: { id: string }) => id === 'domus',
  );
  expect([domus.x, domus.z, domus.yaw]).toEqual([shop.x, shop.z, ((180 - shop.bearing) * Math.PI) / 180]);
  const grid = playableGrid();
  const p = { ...taproom.approach };
  const go = (q: typeof p) => {
    taproom.walk(grid, p, q.x - p.x, q.z - p.z);
    expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(0.001);
  };
  go(taproom.point(0, -9.82));
  expect(domusArrival(p)).toBe(p);
  go(taproom.at(0.47, -9.82));
  go(taproom.point(0, -9.82));
  go(taproom.approach);
  for (const [x, z] of [
    ...domusPlan.tables,
    domusPlan.bar,
    domusPlan.stair,
    [0.94, -7.4],
    [0.23, -10.51],
    [1.84, -0.64],
  ]) {
    expect(domusArrival(taproom.at(x, z))).toBeUndefined();
    expect(taproom.access(x - domusPlan.door, z)).toBe(false);
  }
});
it('leaves the doorway and the gallery aisle clear and meets the floor at each end', async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'Domus.glb')).buffer, '');
  checkBlender(scene, {
    metres: [4.96, 5.92, 13.29],
    tolerance: 0.14,
    parts: { Domus_Room: 1, Domus_Led: 1, Domus_Goblets: 1 },
  });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = new MeshBasicMaterial({ side: DoubleSide });
  });
  for (const offset of [-0.22, 0, 0.22]) {
    const x = domusPlan.door + offset;
    for (const y of [0.52, 1.88, 2.31]) {
      const hit = new Raycaster(new Vector3(x, y, 1), new Vector3(0, 0, -1)).intersectObject(scene)[0];
      expect(hit.point.z).toBeLessThan(-10.23);
    }
    for (const d of [0.27, -3.3, -9.86]) {
      const hit = new Raycaster(new Vector3(x, 0.49, d), new Vector3(0, -1, 0)).intersectObject(scene)[0];
      expect(hit.point.y).toBeCloseTo(domusPlan.floor, 2);
    }
  }
});

it.skipIf(!existsSync(join(tilesDir(), 'g/0_-1.bin.gz')))(
  'keeps the sloping terrain beneath the floor from the sill to the back wall',
  () => {
    const mesh = terrainMesh();
    function ground(x: number, z: number) {
      const p = taproom.at(x, z);
      return mesh(p.x, p.z)!;
    }
    const floor = ground(0, 1) + domusPlan.floor;
    for (let i = 0; i <= 24; i++)
      for (let j = -4; j <= 4; j++) expect(floor - ground(j * 0.59, -i * 0.51)).toBeGreaterThan(0.03);
  },
);

it('leaves 36 open glass rims below the rails, clear of the tap handles', async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'Domus.glb')).buffer, '');
  const glasses = scene.getObjectByName('Domus_Goblets') as Mesh;
  const pos = glasses.geometry.getAttribute('position');
  const normal = glasses.geometry.getAttribute('normal');
  const counts = Array(36).fill(0);
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k) + 0.832,
      z = -pos.getZ(k) - 10.576;
    const i = Math.round(x / 0.141),
      j = Math.round(z / 0.181);
    const y = pos.getY(k) - domusPlan.floor;
    if (y < 2.023) {
      const r = Math.hypot(x - 0.141 * i, z - 0.181 * j);
      if (r > 0.043 && r < 0.048) counts[i + 12 * j]++;
    }
    if (y < 2.021 || y > 2.254 || Math.hypot(normal.getX(k), normal.getY(k), normal.getZ(k)) < 0.99)
      throw Error('Invalid glass position or surface normal');
  }
  expect(counts).toEqual(Array(36).fill(28));
  const room = scene.getObjectByName('Domus_Room') as Mesh;
  room.material = new MeshBasicMaterial({ side: DoubleSide });
  room.updateMatrixWorld(true);
  for (let i = 0; i < 12; ++i) {
    for (let j = 0; j < 3; ++j) {
      for (const side of [-1, 1]) {
        const centre = new Vector3(-0.832 + 0.141 * i + side * 0.026, 2.26 + domusPlan.floor, -10.576 - j * 0.181);
        const rail = new Raycaster(centre, new Vector3(0, -1, 0)).intersectObject(room)[0];
        expect(rail.point.y - domusPlan.floor).toBeCloseTo(2.243, 2);
      }
    }
  }
  glasses.material = new MeshBasicMaterial({ side: DoubleSide });
  glasses.updateMatrixWorld(true);
  for (const x of [-0.832, 0.719]) {
    const hits = new Raycaster(new Vector3(x, 1.95 + domusPlan.floor, -10.576), new Vector3(0, 1, 0)).intersectObject(
      glasses,
    );
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every((hit) => hit.point.y > 2.12 + domusPlan.floor)).toBe(true);
  }
});
