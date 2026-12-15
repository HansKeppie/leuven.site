import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { Mesh, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { removeGardenDecks, removeGardenSpans } from '../../../shared/vaartkomSpans.ts';
import { approachTile } from '../../../shared/bridgeApproaches.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { afloat } from '../../../web/src/game/boating.ts';
import { clearPath } from '../../../shared/game.ts';
import { atPier, quay, quayHeight, steps, waterline } from '../../../shared/vaartkom.ts';
import { playableGrid } from './playableGrid.ts';

const dir = tilesDir();
const live = tilesCity() === 'leuven' && existsSync(join(dir, 'walk-clearance.bin.gz'));
it('admits a walker between the rails, along both arms of the pier and to the new seats', () => {
  const grid = playableGrid();
  for (const delta of [-0.38, 0, 0.38]) {
    expect(clearPath(grid, quay(5 + delta, -2), quay(5 + delta, 30))).toBe(true);
    expect(clearPath(grid, quay(steps + delta, -3), quay(steps + delta, 2.4))).toBe(true);
    expect(clearPath(grid, quay(12.81, 2.16 + delta), quay(27.08, 2.16 + delta))).toBe(true);
    expect(clearPath(grid, quay(-14, 11 + delta), quay(-1, 11 + delta))).toBe(true);
    expect(clearPath(grid, quay(-1.95 + delta, 10), quay(-1.95 + delta, 20))).toBe(true);
  }
  for (const u of [3.68, 6.32]) for (const d of [1, 4, 22, 25, 27]) expect(grid.positionOpen(quay(u, d))).toBe(false);
  for (const heading of [0, Math.PI / 2, Math.PI]) expect(afloat(7, 14, heading)).toBe(false);
  expect(afloat(10, 14, 0)).toBe(true);
  for (const sign of [-1, 1]) {
    for (let d = -0.16; d <= 1.38; d += 0.05) expect(grid.positionOpen(quay(steps + sign * 1.05, d))).toBe(false);
  }
  for (const u of [12.41, 27.47]) for (const d of [0.18, 2.91]) expect(grid.positionOpen(quay(u, d))).toBe(false);
  for (const u of [13, 19, 26.9]) {
    expect(atPier(quay(u, 2.57))).toBe(true);
    if (live) expect(grid.positionOpen(quay(u, -0.14))).toBe(false);
    expect(grid.positionOpen(quay(u, 3.2))).toBe(false);
  }
  expect(grid.positionOpen(quay(-3.76, 17.31))).toBe(false);
  expect(grid.positionOpen(quay(6.14, 11))).toBe(false);
});

it('matches six treads, the landing and both levels of the lookout to the exported Blender faces', async () => {
  const data = readFileSync('cities/leuven/static/game/Haven.glb');
  const model = await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, '');
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
  const ground = live ? readStreetGround(dir) : undefined;
  function check(name: string, u: number, d: number, expected: number) {
    const mesh = model.scene.getObjectByName(name) as Mesh;
    const base = waterline + (name === 'H_Tuin' ? 1.23 : 0);
    ray.ray.origin.set(u, 5, d);
    const top = ray.intersectObject(mesh)[0].point.y + base;
    const { x, z } = quay(u, d);
    expect(top).toBeCloseTo(expected, 4);
    expect(quayHeight(x, z)).toBeCloseTo(top, 4);
    if (ground) expect(ground(x, z)).toBeCloseTo(top, 4);
  }
  for (let i = 0; i < 6; i++)
    for (const u of [steps - 0.42, steps, steps + 0.42]) check('P_Steiger', u, -0.13 + 0.275 * i, 18.765 - i * 0.123);
  for (let i = 3; i < 75; i++) check('P_Steiger', 12.23 + i * 0.198, 2.18, 18.0295);
  for (let i = 0; i < 59; i++) check('H_Tuin', -8.26 + i * 0.137, 11, 18.941);
  for (let d = 0.25; d < 27.68; d += 0.1) {
    const y = 18.941 + Math.min(0, d - 5.155) * 0.045 - Math.max(0, d - 21.705) * 0.062;
    check('H_Tuin', 5, d, y);
  }
  for (const [u, d] of [
    [-8.6, 11],
    [-1, 5],
    [-2, 21.8],
  ])
    check('H_Tuin', u, d, 18.768);
});

it.runIf(live)(
  'removes both projecting footbridges and their four ramps without disturbing the rest of tile 0_0',
  () => {
    const read = (name: string) => Uint8Array.from(gunzipSync(readFileSync(join(dir, name + '.bin.gz')))).buffer;
    const { s } = decodeTile(read('g/0_0'));
    const original = s.si.length;
    removeGardenSpans(s);
    expect(s.si.length).toBe(original - 60);
    approachTile(s, 500, -500, readStreetGround(dir));
    for (const index of s.si) {
      const x = 500 + s.sp[index * 4] / 16,
        z = -500 + s.sp[index * 4 + 2] / 16;
      if (x > 79 && x < 87 && z > -876 && z < -845) throw Error('Obsolete bridge deck ' + [x, z]);
    }
    const decks = new Float32Array(read('bridge-decks'));
    expect(removeGardenDecks(decks).length).toBe(decks.length - 36);
  },
);
