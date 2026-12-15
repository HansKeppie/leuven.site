import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { DoubleSide, Mesh, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { hallPoint, hallRoof, hallView, lakenhal } from '../../../shared/lakenhal.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { playableGrid } from './playableGrid.ts';

async function hall() {
  const bytes = readFileSync('cities/leuven/static/game/Lakenhal.glb');
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '');
  const model = scene.getObjectByName('Lakenhal') as Mesh;
  if (!Array.isArray(model.material)) model.material.side = DoubleSide;
  return model;
}
it('keeps the portal, the first paired lights and the walk between both street corners clear', async () => {
  const nav = playableGrid();
  expect(clearPath(nav, hallPoint(0.15, 1.86), hallPoint(59.42, 1.86))).toBe(true);
  expect(clearPath(nav, hallView, hallPoint(29.86, 1.46))).toBe(true);
  const mesh = await hall();
  const profile = (u: number, y: number) => {
    const ray = new Raycaster(new Vector3(u, y, 2), new Vector3(0, 0, -1));
    return ray.intersectObject(mesh)[0].point.z;
  };
  // The apex is higher than both shoulders and has a solid wall above.
  expect(profile(29.86, 4.52)).toBeGreaterThan(0.184);
  expect(profile(29.86, 4.84)).toBeLessThan(0.12);
  for (const side of [-1, 1]) {
    expect(profile(29.86 + side * 1.14, 3.54)).toBeGreaterThan(0.18);
    expect(profile(29.86 + side * 1.14, 4.15)).toBeLessThan(0.13);
    for (const light of [-0.413, 0.413]) expect(profile(29.86 + side * 3.98 + light, 3.1)).toBeGreaterThan(0.16);
  }
});
it.runIf(tilesCity() === 'leuven')('fits all five gates to the sloping pavement', async () => {
  const height = readStreetGround(tilesDir());
  const mesh = await hall();
  for (const u of [3.43, 13.66, 29.86, 46.06, 56.31]) {
    const p = hallPoint(u, 0.24);
    const y = height(p.x, p.z) - lakenhal.y;
    // Look back at the lowest boards and high enough to hit the fanlight.
    for (const h of [0.11, 1.8, 2.4]) {
      const ray = new Raycaster(new Vector3(u + 0.04, y + h, 2), new Vector3(0, 0, -1));
      expect(ray.intersectObject(mesh)[0].point.z).toBeGreaterThan(0.18);
    }
    if (u !== 3.43) {
      const down = new Raycaster(new Vector3(u + 0.517, y + 0.235, 0.369), new Vector3(0, -1, 0));
      const sill = down.intersectObject(mesh)[0].point.y;
      expect(sill - y).toBeGreaterThan(0.024);
      expect(sill - y).toBeLessThan(0.08);
    }
  }
});
it('matches flight clearance to the hip, dormers, central roof and finial', async () => {
  const mesh = await hall();
  for (const [u, d] of [
    [12, -10.15],
    [20, -8.7],
    [29.86, -1],
    [29.86, 0.05],
    [29.86, -9.6],
    [7.03, -1.89],
    [16, -6.84],
    [51, -9.52],
    [29.86, -13.5],
    [39.87, -18.95],
  ]) {
    const down = new Raycaster(new Vector3(u, 39, d), new Vector3(0, -1, 0));
    const top = down.intersectObject(mesh)[0].point.y;
    const p = hallPoint(u, d);
    expect(Math.abs(top + lakenhal.y - hallRoof(p.x, p.z))).toBeLessThan(0.095);
  }
  expect(hallRoof(hallView.x, hallView.z)).toBe(-Infinity);
});
