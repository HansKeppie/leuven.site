import {
  cafeAccess,
  cafeLift,
  cafeSeat,
  hallAccess,
  hallCentre,
  hallKettles,
  hallLift,
  hoornWalk,
  inCafe,
  inHall,
} from '../../../shared/hoornVisit.ts';
import { sluisPaving } from '../../../shared/sluispark.ts';
import { clearPath } from '../../../shared/game.ts';
import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { Raycaster, Scene, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  breweryLocal,
  breweryPoint,
  breweryTerrace,
  brewerySeats,
  cafeDoor,
  deHoorn,
} from '../../../shared/deHoorn.ts';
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

it('shows two separate light boxes along Sluisstraat above a clear pavement', () => {
  for (const d of [0.477, 15.056]) {
    for (const side of [-1, 1]) {
      const ray = new Raycaster(new Vector3(0.39, 3.318, -d + side), new Vector3(0, 0, -side));
      const hit = ray.intersectObjects(file.scene.children)[0];
      expect(hit.object.name).toBe('Metaal');
      expect(hit.point.z).toBeCloseTo(-d + side * 0.063, 2);
    }
    const up = new Raycaster(new Vector3(0.39, 0.4, -d), new Vector3(0, 1, 0));
    // The exported planter prototypes share the origin until placed by the game.
    expect(up.intersectObject(file.scene.getObjectByName('Metaal')!)[0].point.y).toBeCloseTo(2.758, 2);
  }
  const nav = playableGrid();
  for (const u of [3.55, 5.15]) {
    expect(clearPath(nav, breweryPoint(u, 21.68), breweryPoint(u, -5.24), 0.055)).toBe(true);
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

it('keeps the Sluispark lane and doorway open beside the chairs, planters and pond railing', () => {
  const nav = playableGrid();
  const route = [
    { x: -27.86, z: -785.48 },
    breweryPoint(2.12, -17.84),
    breweryPoint(1.84, -5.24),
    breweryPoint(cafeDoor, -5.24),
    breweryPoint(cafeDoor, -1.54),
  ];
  for (const [i, p] of route.entries()) {
    if (i > 0) expect(clearPath(nav, route[i - 1], p, 0.055)).toBe(true);
    if (i > 1) expect(sluisPaving(p.x, p.z)).toBe(true);
  }
  for (const d of [-4.56, -5.92]) expect(clearPath(nav, breweryPoint(-49, d), breweryPoint(1, d), 0.055)).toBe(true);
  for (const u of [cafeDoor - 0.56, cafeDoor + 0.56])
    expect(clearPath(nav, breweryPoint(u, -5.24), breweryPoint(u, -1.54), 0.055)).toBe(true);
  for (const { name, u, d } of breweryTerrace) {
    if (name !== 'Riet') expect(nav.positionOpen(breweryPoint(u, d)), name).toBe(false);
  }
  for (let u = -50.21; u < -16.42; u += 0.05) expect(nav.positionOpen(breweryPoint(u, -7.42))).toBe(false);
  expect(brewerySeats()).toHaveLength(16);
  for (const { x, z, yaw } of brewerySeats()) {
    const table = breweryTerrace.filter((p) => p.name === 'Tafel').map(({ u, d }) => breweryPoint(u, d));
    expect(table.some((t) => Math.hypot(x + 0.695 * Math.sin(yaw) - t.x, z + 0.695 * Math.cos(yaw) - t.z) < 0.08)).toBe(
      true,
    );
  }
});

it('matches the walkable threshold to the Blender ramp and keeps the fixed panes solid', () => {
  const cafe = file.scene.getObjectByName('Cafe')!;
  for (let d = -1.73; d < 0.1; d += 0.025) {
    const ray = new Raycaster(new Vector3(cafeDoor, 1.58, -d), new Vector3(0, -1, 0));
    const hit = ray.intersectObject(cafe)[0];
    expect(deHoorn.y + hit.point.y).toBeCloseTo(19.29 + cafeLift(cafeDoor, d, 19.29), 5);
  }
  expect(cafeAccess(cafeDoor, 0, 0)).toBe(false);
  expect(cafeAccess(cafeDoor, 0, 0.26)).toBe(false);
  expect(cafeAccess(cafeDoor, 0, 1)).toBe(true);
  for (const u of [-19.77, -17.91, -8.51]) expect(cafeAccess(u, 0, 1)).toBe(false);
});

it('can walk to the bar and all three banquettes and back outside, without crossing the furniture', () => {
  const nav = playableGrid();
  const p = breweryPoint(cafeDoor, -4.75);
  const reach = (u: number, d: number) => {
    const goal = breweryPoint(u, d);
    hoornWalk(nav, p, goal.x - p.x, goal.z - p.z, 1);
    expect(Math.hypot(goal.x - p.x, goal.z - p.z), u + ',' + d).toBeLessThan(0.001);
  };
  reach(cafeDoor, 3.8);
  expect(inCafe(cafeDoor, 3.8)).toBe(true);
  reach(-12.15, 4.27);
  expect(cafeAccess(-12.15, 5.41)).toBe(false);
  expect(cafeAccess(-15, 3.48)).toBe(false);
  expect(cafeAccess(-11.4, 1.6)).toBe(false);
  reach(cafeDoor, 3.8);
  for (const u of [-21.29, -24.39, -27.49]) {
    reach(u + 1.53, 3.995);
    reach(u + 1.53, 6.042);
    const seat = cafeSeat(p)!;
    expect(breweryLocal(seat).u).toBeCloseTo(u);
    expect(cafeAccess(u, 6.042)).toBe(false);
    expect(cafeSeat(breweryPoint(u, 4.45))).toBeUndefined();
    reach(u + 1.53, 3.995);
    reach(cafeDoor, 3.995);
  }
  reach(cafeDoor, -4.75);
  expect(inCafe(cafeDoor, -4.75)).toBe(false);
});

it('matches both flights of stairs to the centre of every Blender tread', () => {
  const geometry = file.scene.getObjectByName('Brouwzaal')!;
  for (const [x0, step, count] of [
    [-1.35, 0.327, 20],
    [-20.3, 0.305, 10],
  ]) {
    for (let i = 0; i < count; i++) {
      const u = x0 - step * (i + 0.5);
      for (const d of [hallCentre - 0.79, hallCentre, hallCentre + 0.79]) {
        const ray = new Raycaster(new Vector3(u, 6.53, -d), new Vector3(0, -1, 0));
        const hit = ray.intersectObject(geometry)[0];
        expect(deHoorn.y + hit.point.y).toBeCloseTo(19.2 + hallLift(u, d, 19.2), 4);
      }
    }
  }
  let last = 0;
  for (let u = 1.89; u >= -26; u -= 0.01) {
    const y = 19.14 + hallLift(u, hallCentre, 19.14);
    if (last > 0) expect(y - last).toBeGreaterThanOrEqual(-1e-6);
    if (last > 0) expect(y - last).toBeLessThan(0.007);
    last = y;
  }
  expect(last).toBeCloseTo(24.91, 5);
});

it('stays clear of all eight vessels, both railings and the closed street doors', () => {
  const nav = playableGrid();
  const at = (u: number, d = 0) => breweryPoint(u, hallCentre + d);
  const p = at(5.83);
  function reach(u: number, d = 0) {
    const goal = at(u, d);
    hoornWalk(nav, p, goal.x - p.x, goal.z - p.z, 0, 1);
    expect(Math.hypot(goal.x - p.x, goal.z - p.z), u + ',' + d).toBeLessThan(0.001);
  }
  expect(hallKettles.length).toBe(8);
  expect(hallAccess(0, hallCentre, 0)).toBe(false);
  expect(hallAccess(0, hallCentre, 1)).toBe(true);
  for (const { u, d, radius } of hallKettles) {
    for (let j = 0; j < 24; j++) {
      const a = (j * Math.PI) / 12;
      expect(hallAccess(u + radius * Math.cos(a), d + radius * Math.sin(a))).toBe(false);
    }
  }
  for (const sign of [-1, 1]) {
    for (const x of [-4.6, -7.43, -21.5]) expect(hallAccess(x, hallCentre + sign * 1.236)).toBe(false);
    expect(hallAccess(-23.35, hallCentre + sign * 5.33)).toBe(false);
    reach(-8.641);
    expect(inHall(breweryLocal(p).u, breweryLocal(p).d)).toBe(true);
    reach(-8.641, sign * 7.71);
    reach(-15.27, sign * 7.71);
    reach(-15.27);
    reach(-25.52);
    reach(-25.52, sign * 0.91);
    reach(-25.52);
    reach(5.83);
    expect(inHall(breweryLocal(p).u, breweryLocal(p).d)).toBe(false);
  }
});
