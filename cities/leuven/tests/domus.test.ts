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
  checkBlender(scene, { metres: [4.96, 5.92, 13.29], tolerance: 0.14, parts: { Domus_Room: 1, Domus_Led: 1 } });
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
