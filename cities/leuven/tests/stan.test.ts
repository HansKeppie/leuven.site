import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { clearStanGable } from '../../../shared/stanRoof.ts';
import { playableGrid } from './playableGrid.ts';
import { WalkGrid } from '../../../shared/game.ts';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { stanGlazing, stanPlan, stanRoom as room, stanArrival } from '../../../shared/stan.ts';
import { frontPoint } from '../../../shared/fittedFronts.ts';
import { checkBlender } from './checkBlender.ts';

it('keeps the footpaths outside both glass walls and accepts the straight route in', () => {
  for (const side of [stanGlazing[0], stanGlazing[2]]) {
    for (const u of [-0.83, 0, 0.81]) {
      const pavement = frontPoint(side, u, 0.72);
      const local = room.local(pavement);
      expect(room.visit(pavement)?.inside).toBeFalsy();
      expect(room.access(local.u, local.d)).toBeUndefined();
      expect(room.visit(frontPoint(side, u, -0.92))?.inside).toBe(true);
    }
  }
  for (const [x, z] of stanPlan.tables) expect(stanArrival(room.point(x, z))).toBeUndefined();
  for (const x of stanPlan.stools) expect(room.access(x, -4.86)).toBe(false);
  for (const [x, z] of [
    [0, -1.88],
    [0, -3.02],
    [1.7, -3.57],
    [2.43, -4.01],
    [-0.78, -3.55],
  ])
    expect(stanArrival(room.point(x, z)), [x, z].join(',')).toBeDefined();
  const here = room.point(0, 1.12);
  const target = room.point(0, -6);
  room.walk(
    new WalkGrid({ x0: 140, z0: 935, width: 20, height: 20, step: 1 }, new Uint8Array(50)),
    here,
    target.x - here.x,
    target.z - here.z,
  );
  expect(room.local(here).d).toBeCloseTo(-3.1, 0);
});
it('keeps shoulders clear of the glass, chairs and low shelves on the way to the bar', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Stan.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [11.381, 9.877, 8.357],
    tolerance: 0.005,
    parts: {
      Stan_Front: 1,
      Stan_FrontTrim: 1,
      Stan_Room: 1,
      Stan_Brick: 1,
      Stan_Roof: 1,
      Stan_ShopGlass: 1,
      Stan_Led: 1,
    },
  });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = new MeshBasicMaterial({ side: DoubleSide });
  });
  for (const h of [0.31, 0.59, 0.917, 1.175, 1.691, 1.96]) {
    for (const offset of [-0.275, 0, 0.275]) {
      const ray = (x: number, z: number, dx: number, dz: number) =>
        new Raycaster(new Vector3(x, h, z), new Vector3(dx, 0, dz)).intersectObject(scene)[0]?.distance ?? Infinity;
      expect(ray(offset, 1.16, 0, -1)).toBeGreaterThan(4.21);
      expect(ray(0, -3.015 + offset, 1, 0)).toBeGreaterThan(1.63);
      expect(ray(1.7 + offset, -3.015, 0, -1)).toBeGreaterThan(0.862);
    }
  }
});

it.runIf(tilesCity() === 'leuven' && existsSync(join(tilesDir(), 'b', '0_-1.bin.gz')))(
  'clears only the duplicate gable and leaves both pavements walkable',
  () => {
    const bytes = gunzipSync(readFileSync(join(tilesDir(), 'b', '0_-1.bin.gz')));
    const raw = decodeTile(Uint8Array.from(bytes).buffer).s;
    const indices = raw.i.slice();
    const suspect = (i: number) =>
      raw.a[4 * i] === 3 &&
      raw.a[4 * i + 1] === 153 &&
      raw.a[4 * i + 2] === 8 &&
      raw.p[4 * i] === -5548 &&
      raw.p[4 * i + 2] === 7022;
    const start = indices.findIndex(suspect);
    expect(start).toBeGreaterThan(0);
    clearStanGable(raw);
    expect(raw.i.length).toBe(indices.length - 42);
    expect(raw.i.slice(0, start).every((v: number, i: number) => v === indices[i])).toBe(true);
    expect(raw.i.subarray(start).every((v: number, i: number) => v === indices[i + start + 42])).toBe(true);
    const live = decodeTile(Uint8Array.from(bytes).buffer, true).s;
    expect(
      live.i.some((i: number) => live.a[4 * i + 1] === 153 && live.p[4 * i] === -5548 && live.p[4 * i + 2] === 7022),
    ).toBe(false);
    const nav = playableGrid();
    for (const bay of stanGlazing)
      for (let u = -bay.width; u < bay.width; u += 0.16) expect(nav.positionOpen(frontPoint(bay, u, 1.35))).toBe(true);
  },
);
