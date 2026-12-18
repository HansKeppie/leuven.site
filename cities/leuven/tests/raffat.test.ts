import { join } from 'node:path';
import { tilesDir } from '../../../server/src/core/load.ts';
import { checkBlender } from './checkBlender.ts';
import { existsSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Mesh, MeshBasicMaterial, DoubleSide, Raycaster, Vector3 } from 'three';
import {
  peacockRoom as room,
  raffatArrival,
  raffatLevel,
  raffatPace,
  raffatPlan as plan,
  raffat,
} from '../../../shared/raffat.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { playableGrid } from './playableGrid.ts';

const at = room.at;
const lower = at(0, -12.49);
const turn = at(-1.523, -12.49);
const gallery = at(-1.523, -4.42, Math.PI);
const local = (x: number, d: number) => room.local(at(x, d));

it('connects the correct Naamsestraat frontage to the gallery via the return stair', () => {
  const shop = JSON.parse(readFileSync('cities/leuven/static/game/windows.json', 'utf8')).find(
    ([name]: string[]) => name === 'Raffat',
  );
  expect(shop.slice(3, 6)).toEqual([raffat.x, raffat.z, raffat.yaw]);
  const grid = playableGrid();
  const p = { ...room.approach };
  const path = [room.approach, room.entry, at(0, -4), lower, turn, gallery];
  for (const q of [...path, ...path.reverse()]) {
    room.walk(grid, p, q.x - p.x, q.z - p.z);
    expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(0.001);
  }
  expect(raffatArrival(gallery)).toBe(gallery);
  expect(raffatArrival(at(1.51, -4.98))).toBeUndefined();
  expect(raffatLevel(room.local(gallery))).toBeCloseTo(plan.gallery);
  expect(raffatPace(local(-1.55, -8), true)).toBeLessThan(0.5);
  expect(raffatPace(local(-8, -8), true)).toBe(1);
});

it('stops a sprint into the front rail and prevents crossing between the two floors', () => {
  const grid = playableGrid();
  for (const [from, to] of [
    [gallery, room.approach],
    [gallery, at(0.11, -4.43)],
    [at(-1.51, -8), at(0.16, -8)],
    [at(0.04, -8), at(-1.54, -8)],
  ]) {
    const p = { ...from };
    const before = raffatLevel(room.local(p));
    room.walk(grid, p, to.x - p.x, to.z - p.z);
    expect(raffatLevel(room.local(p))).toBeCloseTo(before, 4);
    expect(Math.hypot(p.x - to.x, p.z - to.z)).toBeGreaterThan(0.44);
  }
});

it('matches the walk height to each real tread and leaves headroom along the staircase', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Raffat.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [7.066, 6.984, 15.408],
    tolerance: 0.002,
    parts: { Raffat_Front: 1, Raffat_Led: 1, Raffat_Room: 1, Raffat_Sign_Led: 1 },
  });
  const model = scene.getObjectByName('Raffat_Room') as Mesh;
  model.material = new MeshBasicMaterial({ side: DoubleSide });
  scene.updateMatrixWorld(true);
  for (let i = 0; i < plan.treads; i++) {
    const d = plan.stair + (i + 0.5) * plan.run;
    const pos = local(-1.53, d);
    const y = raffatLevel(pos);
    const hit = new Raycaster(new Vector3(pos.u, y + 0.3, d), new Vector3(0, -1, 0)).intersectObject(model)[0];
    expect(hit.point.y).toBeCloseTo(y, 4);
    const up = new Raycaster(new Vector3(pos.u, y + 0.06, d), new Vector3(0, 1, 0)).intersectObject(model)[0];
    expect(up.point.y - y).toBeGreaterThan(2.11);
  }
});
it.skipIf(!existsSync(join(tilesDir(), 'g/0_-1.bin.gz')))('keeps the dining aisle above the terrain', () => {
  const mesh = terrainMesh();
  const ground = (p: typeof lower) => mesh(p.x, p.z)!;
  const base = ground(at(0, 1));
  for (let i = 0; i <= 65; i++)
    for (let j = -7; j <= 7; j++) {
      const pos = at(j * 0.25, -i * 0.2);
      expect(ground(pos) - base).toBeLessThan(raffatLevel(room.local(pos)) - 0.022);
    }
});
