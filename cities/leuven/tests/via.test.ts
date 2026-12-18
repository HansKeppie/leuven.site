import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { viaPlan as p, travelCafe as room, viaArrival } from '../../../shared/via.ts';
import { checkBlender } from './checkBlender.ts';

it('accepts links all the way around the atlas, rejecting tables, bar, stools, piers and guides', () => {
  const arrival = (x: number, z: number) => viaArrival(room.at(x, z));
  for (const z of p.greenTables) expect(arrival(-4.547, z)).toBeUndefined();
  for (const x of p.windowTables) expect(arrival(x, -1.04)).toBeUndefined();
  for (const x of p.mapTables) expect(arrival(x, -5.203)).toBeUndefined();
  for (const x of p.stools) expect(arrival(x, p.bar + 0.554)).toBeUndefined();
  for (const z of p.posts) expect(arrival(p.centre, z)).toBeUndefined();
  for (const [x, z] of [
    [4.51, -8.01],
    [-2.63, -8.05],
    [1.999, -5.88],
    [2.99, -10.84],
  ])
    expect(arrival(x, z)).toBeUndefined();
  for (const [x, z] of [
    [p.door, -1.84],
    [-1.95, -3.284],
    [-2.81, -6.361],
    [3.643, -3.57],
    [2.234, -8.541],
  ])
    expect(arrival(x, z)).toBeDefined();
  for (let i = 0; i < 60; i++) expect(arrival(1.192, -3.558 - i * 0.09)).toBeDefined();
});

it('fits shoulders through the entrance and between both houses on the way to the guides', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/ViaVia.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [11.615, 3.845, 12.794],
    tolerance: 0.005,
    parts: { ViaVia_Front: 1, ViaVia_ShopGlass: 1, ViaVia_Room: 1, ViaVia_Led: 1 },
  });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = new MeshBasicMaterial({ side: DoubleSide });
  });
  for (const height of [0.314, 0.636, 0.975, 1.174, 1.671, 1.914]) {
    for (const offset of [-0.283, 0, 0.283]) {
      const ray = (x: number, z: number, dx: number, dz: number) =>
        new Raycaster(new Vector3(x, height, z), new Vector3(dx, 0, dz)).intersectObject(scene)[0]?.distance ??
        Infinity;
      expect(ray(p.door + offset, 1.16, 0, -1)).toBeGreaterThan(7.51);
      expect(ray(-2.613, -3.558 + offset, 1, 0)).toBeGreaterThan(6.41);
      expect(ray(1.192 + offset, -3.558, 0, -1)).toBeGreaterThan(5.128);
      expect(ray(1.192, -8.541 + offset, 1, 0)).toBeGreaterThan(2.409);
    }
  }
});
