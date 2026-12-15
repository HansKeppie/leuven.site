import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, nachtuil } from '../../../shared/fittedFronts.ts';
import { storefrontPoint, type CentralStorefront } from '../../../shared/streetDetails.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const fronts: CentralStorefront[] = JSON.parse(readFileSync(dir + 'street-details.json', 'utf8')).centralStorefronts;

it('places the owl above three panes, with a left-hand door and one vertical sign between the two addresses', async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'Nachtuil.glb')).buffer, '');
  checkBlender(scene, {
    metres: [11.434, 13.805, 3.649],
    tolerance: 0.02,
    parts: {
      Nachtuil_Brick: 1,
      Nachtuil_Stone: 1,
      Nachtuil_Glass: 1,
      Nachtuil_Dormer: 1,
      Nachtuil_Surround: 1,
      Nachtuil_Doors: 1,
      Nachtuil_Dining: 1,
      Nachtuil_Screen: 1,
      Nachtuil_Owl: 1,
      Nachtuil_Fittings: 1,
      Nachtuil_Blade: 1,
    },
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = mat;
  });
  const bounds = (part: string) => new Box3().setFromObject(scene.getObjectByName('Nachtuil_' + part)!);
  const front = (x: number, y: number) =>
    new Raycaster(new Vector3(x, y, 3), new Vector3(0, 0, -1)).intersectObject(scene)[0];
  expect(bounds('Stone').min.x).toBeCloseTo(nachtuil.left, 2);
  expect(bounds('Stone').max.x).toBeCloseTo(nachtuil.right, 2);
  expect(bounds('Dormer').max.y).toBeGreaterThan(bounds('Stone').max.y);
  for (const x of [nachtuil.door, nachtuil.side]) {
    const leaf = front(x + 0.061, 1.144);
    expect(leaf.object.name).toBe('Nachtuil_Doors');
    expect(leaf.point.z).toBeLessThan(front(x - 0.575, 1.144).point.z - 0.13);
    expect(front(x - 0.29, 0.978).point.z).toBeGreaterThan(leaf.point.z + 0.05);
  }
  expect(front(-1.466, 1.437).point.z).toBeGreaterThan(0.61);
  for (const x of [-0.61, 0.674, 1.953]) expect(front(x, 1.235).object.name).toBe('Nachtuil_Screen');
  for (const x of [0.045, 1.306]) expect(front(x, 1.235).object.name).toBe('Nachtuil_Dining');
  const owl = bounds('Owl');
  expect(owl.min.y).toBeGreaterThan(bounds('Screen').max.y);
  expect(owl.min.x).toBeGreaterThan(nachtuil.door + 0.56);
  expect(owl.max.y).toBeLessThan(3.57);
  expect(bounds('Blade').max.z).toBeGreaterThan(1.32);
  for (const side of [-1, 1]) {
    const ray = new Raycaster(new Vector3(side * 6, 5.156, 1.049), new Vector3(-side, 0, 0));
    expect(ray.intersectObject(scene)[0].object.name).toBe('Nachtuil_Blade');
  }
  for (const x of [-1.76, 0.49]) for (const y of [5.796, 8.678]) expect(front(x, y).object.name).toBe('Nachtuil_Glass');
  mat.dispose();
});

it('preserves both door approaches and a continuous walking strip along the sloping lane', () => {
  const nav = playableGrid(),
    point = (x: number, d: number) => frontPoint(nachtuil, x, d);
  for (let d = 1.86; d <= 4.54; d += 0.04)
    expect(clearPath(nav, point(-10.2, d), point(8.35, d)), String(d)).toBe(true);
  for (const x of [nachtuil.door, nachtuil.side])
    for (let u = x - 0.38; u < x + 0.38; u += 0.03) {
      expect(clearPath(nav, point(u, 4.35), point(u, 1.164)), String(u)).toBe(true);
      expect(nav.positionOpen(point(u, 0.188))).toBe(false);
    }
  for (const x of [-7, -5.94, -1.47, 0.36, 1.906]) expect(nav.positionOpen(point(x, 0.468))).toBe(false);
});

it('reserves the name for Krakenstraat 8 and keeps the right-hand door to De Valck clear on Tiensestraat', () => {
  const shops: [string, string, string, number, number][] = JSON.parse(readFileSync(dir + 'windows.json', 'utf8'));
  const sites = shops.filter(([name]) => name === 'De Nachtuil');
  expect(sites).toHaveLength(1);
  expect(sites[0].slice(1, 5)).toEqual(['Krakenstraat', 'restaurant', nachtuil.x, nachtuil.z]);
  expect(fronts.some((f) => f.name === 'De Nachtuil' || f.id === 'nachtuil')).toBe(false);
  const site = fronts.find((f) => f.id === 'devalck')!;
  expect(site).toMatchObject({ name: 'De Valck', street: 'Tiensestraat', address: '10' });
  const nav = playableGrid();
  for (let x = 2.08; x <= 2.94; x += 0.03)
    expect(clearPath(nav, storefrontPoint(site, x, 4.26), storefrontPoint(site, x, 1.32)), String(x)).toBe(true);
});
