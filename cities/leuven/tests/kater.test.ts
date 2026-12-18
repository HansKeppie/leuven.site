import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { jazzRoom as room, katerPlan as p, katerArrival } from '../../../shared/kater.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

it('replaces the beer display with a door, leaving the tables, stage and posts solid', () => {
  const old = JSON.parse(readFileSync('cities/leuven/static/game/street-details.json', 'utf8')).mechelsestraat;
  expect(old.shops.some((s: { address: string }) => s.address === '51')).toBe(false);
  const nav = playableGrid();
  const here = { ...room.approach };
  const route = [
    room.entry,
    room.at(0, -3.756),
    room.at(-2.81, -3.756),
    room.at(0, -3.756),
    room.at(-0.211, -6.931),
    room.at(0.102, -7.664),
  ];
  for (const goal of [...route, ...route.slice(0, -1).reverse(), room.approach]) {
    room.walk(nav, here, goal.x - here.x, goal.z - here.z);
    expect(Math.hypot(goal.x - here.x, goal.z - here.z)).toBeLessThan(0.005);
    if (goal !== room.approach) expect(katerArrival(goal)).toBe(goal);
  }
  for (const s of [-1, 1]) {
    expect(room.access(2 * s, 0)).toBe(false);
    for (const z of p.beams) expect(katerArrival(room.at(s * p.post, z))).toBeUndefined();
  }
  for (const x of p.stools) expect(room.access(x, p.counter + 0.669)).toBe(false);
  for (const z of p.tables) expect(room.access(3.393, z)).toBe(false);
  expect(room.access(3, -8.351)).toBe(false);
});
it('leaves room for shoulders beneath the awning and between the posts to the bar and bandstand', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Kater.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [9.927, 14.6465, 13.0865],
    tolerance: 0.005,
    parts: { Kater_Front: 1, Kater_ShopGlass: 1, Kater_Room: 1, Kater_Led: 1 },
  });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = new MeshBasicMaterial({ side: DoubleSide });
  });
  // The printed notes must stay on the side walls on both levels.
  // A poster viewed edge-on can pass the lengthwise clearance checks.
  for (const [y, z] of [[2.06, -1.661], [2.06, -6.329], [4.668, -6.234], [4.668, -6.975]]) {
    for (const side of [-1, 1]) {
      const ray = new Raycaster(new Vector3(0, y, z), new Vector3(side, 0, 0));
      const hit = ray.intersectObject(scene)[0];
      expect(hit.distance).toBeGreaterThan(4.59);
      expect(hit.distance).toBeLessThan(4.7);
    }
  }
  for (const y of [0.35, 0.51, 0.888, 1.176, 1.781, 2.095]) {
    for (const offset of [-0.29, 0, 0.29]) {
      const ray = (x: number, z: number, dx: number, dz: number) =>
        new Raycaster(new Vector3(x, y, z), new Vector3(dx, 0, dz)).intersectObject(scene)[0]?.distance ?? Infinity;
      expect(ray(offset, 2.32, 0, -1)).toBeGreaterThan(10.47);
      expect(ray(0, -3.756 + offset, -1, 0)).toBeGreaterThan(3.11);
    }
  }
});
