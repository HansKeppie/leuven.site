import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, rumba } from '../../../shared/fittedFronts.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const doors = [-2.46, rumba.door, rumba.pop];

it('places three recessed doors and the wall monitor below the gallery and the projecting Rumba sign', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Rumba.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [12.632, 14.079, 1.668],
    tolerance: 0.02,
    parts: {
      Rumba_Face: 1,
      Rumba_Glass: 1,
      Rumba_Doors: 1,
      Rumba_Labels: 1,
      Rumba_Gallery: 1,
      Rumba_Letters: 1,
      Rumba_Blade: 1,
      Rumba_Board: 1,
      Rumba_Pipes: 1,
    },
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = mat;
  });
  const bounds = (name: string) => new Box3().setFromObject(scene.getObjectByName('Rumba_' + name)!);
  const front = (x: number, y: number) =>
    new Raycaster(new Vector3(x, y, 3), new Vector3(0, 0, -1)).intersectObject(scene)[0];
  const base = bounds('Doors');
  expect(base.min.x).toBeCloseTo(rumba.left, 2);
  expect(base.max.x).toBeCloseTo(rumba.right, 2);
  expect(bounds('Board').max.x).toBeCloseTo(rumba.left, 2);
  expect(front(-6.43, 2.284).object.name).toBe('Rumba_Board');
  for (const x of doors) {
    const leaf = front(x, 1.286);
    expect(leaf.object.name).toBe('Rumba_Doors');
    expect(leaf.point.z).toBeLessThan(front(x - 0.665, 1.286).point.z - 0.08);
    expect(front(x, 1.73).point.z).toBeGreaterThan(leaf.point.z);
  }
  expect(front(rumba.door - 0.327, 1.23).point.z).toBeGreaterThan(0.296);
  expect(front(rumba.pop - 0.384, 1.23).point.z).toBeGreaterThan(0.296);
  expect(front(0.51, 2.565).point.z).toBeGreaterThan(0.55);
  expect(front(0, 4.248).object.name).toBe('Rumba_Gallery');
  expect(bounds('Gallery').min.y).toBeGreaterThan(3.64);
  expect(bounds('Letters').min.y).toBeGreaterThan(bounds('Gallery').max.y);
  expect(bounds('Letters').max.z).toBeGreaterThan(0.28);
  expect(bounds('Blade').max.z).toBeGreaterThan(1.48);
  for (const side of [-1, 1]) {
    const ray = new Raycaster(new Vector3(side * 6, 7.166, 1.077), new Vector3(-side, 0, 0));
    expect(ray.intersectObject(scene)[0].object.name).toBe('Rumba_Blade');
  }
  for (let i = -2; i <= 2; i++) expect(front(i * 1.392, 11.859).object.name).toBe('Rumba_Glass');
  mat.dispose();
});

it('keeps Kiekenstraat clear in both directions and allows an approach to each of the three doors', () => {
  const nav = playableGrid(),
    point = (x: number, d: number) => frontPoint(rumba, x, d);
  for (let d = 1.28; d < 3.849; d += 0.04)
    expect(clearPath(nav, point(-10.2, d), point(9.14, d)), String(d)).toBe(true);
  for (const x of doors) {
    for (let u = x - 0.465; u <= x + 0.465; u += 0.03) {
      expect(clearPath(nav, point(u, 3.54), point(u, 1.26)), String(u)).toBe(true);
      expect(nav.positionOpen(point(u, 0.271))).toBe(false);
    }
  }
});
