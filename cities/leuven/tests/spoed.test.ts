import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { emergencyRoom as room, spoedPlan as p, spoedArrival } from '../../../shared/spoed.ts';
import { playableGrid } from './playableGrid.ts';

it('crosses the right-hand lane on foot and keeps both green supports solid', () => {
  const nav = playableGrid();
  const here = { ...room.approach };
  expect(nav.positionOpen(here)).toBe(true);
  for (const goal of [room.entry, room.at(0.6, -5), room.at(0, -10.7), room.entry, room.approach]) {
    room.walk(nav, here, goal.x - here.x, goal.z - here.z);
    expect(Math.hypot(goal.x - here.x, goal.z - here.z)).toBeLessThan(0.005);
    if (goal !== room.approach) expect(spoedArrival(goal)).toBe(goal);
  }
  expect(nav.positionOpen(room.exit)).toBe(true);
  for (const d of [-0.9, -2.36, -7.45]) expect(spoedArrival(room.at(p.divider, d))).toBeUndefined();
  expect(spoedArrival(room.at(-4.57, -3.64))).toBeUndefined();
  expect(spoedArrival(room.at(4, 0))).toBeUndefined();
});

it('keeps the original portal open through the full approach to reception', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Spoed.glb')).buffer,
    '',
  );
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  expect(scene.getObjectByName('Spoed_Room')).toBeTruthy();
  for (const y of [0.65, 1.3, 1.89, 2.27]) {
    const distance = (x: number) =>
      new Raycaster(new Vector3(x, y, 3), new Vector3(0, 0, -1)).intersectObject(scene)[0]?.distance ?? Infinity;
    for (const x of [-0.51, 0, 0.51]) expect(distance(x)).toBeGreaterThan(15);
    expect(distance(p.divider)).toBeLessThan(3);
    expect(distance(3)).toBeLessThan(3);
  }
  for (const z of [-1, -5, -9, -11.4]) {
    const hit = new Raycaster(new Vector3(0.3, 1.57, z), new Vector3(0, -1, 0)).intersectObject(scene)[0];
    expect(hit.point.y).toBeCloseTo(p.floor, 3);
  }
  for (const x of [-5.98, -4.05, -2.9]) {
    const height = (z: number) =>
      new Raycaster(new Vector3(x, 1.57, z), new Vector3(0, -1, 0)).intersectObject(scene)[0].point.y;
    expect(height(-4.25)).toBeCloseTo(p.floor, 3);
    expect(height(-2)).toBeGreaterThan(p.floor);
    expect(height(0.28)).toBeCloseTo(p.floor - 0.28 - 0.16 * x, 1);
  }
  material.dispose();
});
