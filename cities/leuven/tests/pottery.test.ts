import { readFileSync } from 'node:fs';
import { Box3, Mesh, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it } from 'vitest';
import { clearPath } from '../../../shared/game.ts';
import { storefrontPoint, type CentralStorefront } from '../../../shared/streetDetails.ts';
import { playableGrid } from './playableGrid.ts';

it('keeps the approach to the wheel clear along the Minderbroedersstraat side', () => {
  const details = JSON.parse(readFileSync('cities/leuven/static/game/street-details.json', 'utf8'));
  const shop = details.centralStorefronts.find((s: CentralStorefront) => s.id === 'roodhuys');
  expect(shop.street).toBe('Parijsstraat');
  const nav = playableGrid();
  const drop = storefrontPoint(shop, .575, 2.7);
  expect(clearPath(nav, drop, storefrontPoint(shop, .575, 1))).toBe(true);
  expect(clearPath(nav, storefrontPoint(shop, -2, 1.8), storefrontPoint(shop, 2, 1.8))).toBe(true);
});

it('fits the shelf and raises a hollow vase without moving the base off the wheel', async () => {
  const file = readFileSync('cities/leuven/static/game/Potter.glb');
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(file).buffer, '');
  const pot = scene.getObjectByName('Steengoed') as Mesh;
  expect(pot.morphTargetDictionary).toEqual({ Pull: 0, Round: 1, Rim: 2 });
  const wheel = new Box3().setFromObject(scene.getObjectByName('Draaischijf')!);
  const bench = new Box3().setFromObject(scene.getObjectByName('Werkbank')!);
  expect(bench.min.y).toBeCloseTo(0);
  expect(Math.max(-bench.min.z, bench.max.z)).toBeLessThan(.15);
  expect(Math.max(-bench.min.x, bench.max.x)).toBeLessThan(.34);
  const point = new Vector3();
  for (const [step, height] of [.062, .112, .155, .197].entries()) {
    pot.morphTargetInfluences = [1, 2, 3].map(i => Number(step === i));
    const box = new Box3().setFromObject(pot, true);
    expect(box.min.y).toBeCloseTo(wheel.max.y, 4);
    expect(box.max.y - box.min.y).toBeCloseTo(height, 4);
    expect(box.max.x).toBeLessThan(wheel.max.x);
    if (!step) continue; // Only the flat lump has no lip.
    const rim = [];
    for (let i = 0; i < pot.geometry.attributes.position.count; i++) {
      pot.getVertexPosition(i, point);
      if (box.max.y - point.y < .0001) rim.push(Math.hypot(point.x, point.z));
    }
    expect(Math.max(...rim) - Math.min(...rim)).toBeCloseTo(.007, 4);
  }
});
