import { readFileSync } from 'node:fs';
import { Vector3, Raycaster, DoubleSide, type Mesh, type Material } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { expect, it } from 'vitest';
import { clearPath } from '../../../shared/game.ts';
import { denayer, denayerPoint, denayerHeight, denayerWalk, denayerBikes, forecourt } from '../../../shared/denayer.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();
it('walks both ways between the south bend and rugby and reaches both entrances', () => {
  for (const margin of [-0.42, 0, 0.42]) {
    for (const [i, [u, v]] of denayerWalk.slice(1).entries()) {
      const [a, b] = denayerWalk[i];
      const from = denayerPoint(a + margin, b + margin),
        to = denayerPoint(u + margin, v + margin);
      expect(clearPath(nav, from, to) && clearPath(nav, to, from), String(i)).toBe(true);
    }
    for (const [u, v] of [
      [6.9, 1.6],
      [10.4, 1.6],
      [43, 13.07],
    ]) {
      const end = denayerPoint(u + margin, v);
      expect(clearPath(nav, denayerPoint(u + margin, 16.75), end)).toBe(true);
      expect(forecourt(end.x, end.z)).toBe(true);
    }
  }
  expect(clearPath(nav, denayerPoint(6.9, 1.6), denayerPoint(10.4, 1.6))).toBe(true);
});
it('keeps walkers out of the railings, cycle stands and hedges', () => {
  for (const [u, v] of [
    [3, 4],
    [9.45, 7],
    [11.35, 6.4],
    [39.75, 13],
    [46.25, 12.9],
    [31, 21.28],
    [54, 21.28],
    [64, 21.28],
  ])
    expect(nav.positionOpen(denayerPoint(u, v)), String(u)).toBe(false);
  expect(denayerBikes).toHaveLength(9);
  for (const [, x, z] of denayerBikes) expect(nav.positionOpen({ x, z })).toBe(false);
  expect(denayerHeight(0, 0)).toBeUndefined();
});
it.runIf(tilesCity() === 'leuven')('holds the stair treads, sloping walkway and two landings underfoot', async () => {
  const floor = readStreetGround(tilesDir());
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/DeNayer.glb')).buffer,
    '',
  );
  const hall = scene.getObjectByName('Sporthal') as Mesh;
  (hall.material as Material).side = DoubleSide;
  hall.position.set(denayer.x, denayer.base, denayer.z);
  hall.rotation.y = -denayer.yaw;
  hall.updateMatrixWorld(true);
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
  function check(u: number, v: number) {
    const { x, z } = denayerPoint(u, v);
    ray.ray.origin.set(x, 24.5, z);
    const y = ray.intersectObject(hall)[0].point.y;
    expect(Math.abs(y - floor(x, z)), JSON.stringify({ u, v, y })).toBeLessThan(0.02);
  }
  for (const v of [1.32, 3.8, 4.2, 4.6, 5]) check(6.9, v);
  for (const v of [13, 13.8]) check(43, v);
  for (let i = 0; i < 36; i++) check(10.4, 4.1 + 0.2 * i);
});
