import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { Raycaster, Scene, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { breweryLocal, breweryPoint } from '../../../shared/deHoorn.ts';
import { brewery } from '../../../web/src/game/deHoorn.ts';
import { shopUniforms } from '../../../web/src/engine/env.ts';
import * as loader from '../../../web/src/game/pedestrian.ts';
import { playableGrid } from './playableGrid.ts';

const file = await new GLTFLoader().parseAsync(
  Uint8Array.from(readFileSync('cities/leuven/static/game/DeHoorn.glb')).buffer,
  '',
);

it('follows the surveyed corner at Sluisstraat 79 without obstructing the public approach', () => {
  for (const [u, d, x, z] of [
    [0, 0, -31.07, -806.34],
    [0, 35.7, -27.03, -841.81],
    [-31.27, 35.99, -58.07, -845.64],
    [-33.71, 0, -64.56, -810.16],
  ]) {
    const p = breweryPoint(u, d);
    expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(0.02);
    expect(breweryLocal(p).u).toBeCloseTo(u);
    expect(breweryLocal(p).d).toBeCloseTo(d);
  }
  const nav = playableGrid();
  for (let d = -5; d <= 38; d += 0.25) expect(nav.positionOpen(breweryPoint(5.5, d))).toBe(true);
});

it('looks through the three Sluisstraat arches and five Burchtstraat arches to the inset glass', () => {
  for (const d of [21.025, 26.895, 32.765]) {
    const ray = new Raycaster(new Vector3(3, 10.43, -d - 0.27), new Vector3(-1, 0, 0));
    const hit = ray.intersectObjects(file.scene.children)[0];
    expect(hit.object.name).toBe('Ramen');
    expect(hit.point.x).toBeCloseTo(-0.296, 2);
  }
  for (let i = 0; i < 5; i++) {
    const ray = new Raycaster(new Vector3(-3.39 - i * 6.254, 10.43, -38), new Vector3(0, 0, 1));
    expect(ray.intersectObjects(file.scene.children)[0].object.name).toBe('Ramen');
  }
});

it('keeps the staggered north glazing and the park-side tower distinct', () => {
  for (const [x, y] of [
    [-46.6, 15],
    [-44.4, 18],
    [-46.6, 22],
  ]) {
    const ray = new Raycaster(new Vector3(x, y, -38), new Vector3(0, 0, 1));
    expect(ray.intersectObjects(file.scene.children)[0].object.name).toBe('Torenramen');
  }
  for (const x of [-47, -41, -35, -28]) {
    const ray = new Raycaster(new Vector3(x, 33.55, 4), new Vector3(0, 0, -1));
    const hit = ray.intersectObjects(file.scene.children)[0];
    expect(hit.object.name).toBe('Torenramen');
    expect(hit.point.z).toBeCloseTo(-0.164, 2);
  }
  const blind = new Raycaster(new Vector3(-28, 34.74, 4), new Vector3(0, 0, -1)).intersectObjects(file.scene.children);
  expect(blind.slice(0, 2).map((h) => h.object.name)).toEqual(['Metaal', 'Torenramen']);
  expect(blind[1].distance - blind[0].distance).toBeCloseTo(0.04, 3);
  const nav = playableGrid();
  for (let d = 0; d < 38; d += 0.1) expect(nav.positionOpen(breweryPoint(-53.11, d))).toBe(true);
});

it('replaces the coarse building only after loading and respects the measured roof steps', async () => {
  const request = vi.spyOn(loader, 'modelFile').mockResolvedValue(file);
  const scene = new Scene(),
    changed = vi.fn();
  const building = brewery(scene, changed);
  const update = (x: number, z: number) => {
    shopUniforms.uRoomCount.value = 0;
    building.update(x, z);
  };
  try {
    update(0, 0);
    expect(request).not.toHaveBeenCalled();
    update(-24.21, -815.79);
    expect(shopUniforms.uRoomCount.value).toBe(0);
    await vi.waitFor(() => expect(changed).toHaveBeenCalledOnce());
    update(-24.21, -815.79);
    expect(request).toHaveBeenCalledWith('DeHoorn');
    expect(shopUniforms.uRoomCount.value).toBeGreaterThan(0);
    expect(scene.getObjectByName('De Hoorn')?.visible).toBe(true);
    for (const [u, d, y] of [
      [-5, 6, 44],
      [-14, 26, 49],
      [-20, 14, 31],
      [-22, 8, 48], // sky terrace canopy
      [-30, 8, 61.25], // three residential floors replace the older stair roof
      [-47, 2, 61.25],
      [-43, 26, 44], // the low office wing remains distinct
    ]) {
      const p = breweryPoint(u, d);
      expect(Math.abs(building.height(p.x, p.z) - y)).toBeLessThan(0.57);
    }
    update(0, 0);
    expect(scene.getObjectByName('De Hoorn')?.visible).toBe(false);
    expect(building.casters).toEqual([]);
    expect(shopUniforms.uRoomCount.value).toBe(0);
  } finally {
    building.dispose();
    shopUniforms.uRoomCount.value = 0;
    request.mockRestore();
  }
  expect(scene.children).toEqual([]);
});
