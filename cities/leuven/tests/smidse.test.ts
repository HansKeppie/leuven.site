import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { smidse, frontPoint } from '../../../shared/fittedFronts.ts';
import { playableGrid } from './playableGrid.ts';
import { checkBlender } from './checkBlender.ts';

it('turns the two doors and hanging sign into the court and keeps the street wall glazed', async () => {
  const data = readFileSync('cities/leuven/static/game/DeSmidse.glb');
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, '');
  checkBlender(scene, {
    metres: [34.65, 10.89, 35.64],
    tolerance: 0.02,
    parts: {
      Smidse_Brick: 1,
      Smidse_Concrete: 1,
      Smidse_Glass: 1,
      Smidse_Frames: 1,
      Smidse_Doors: 1,
      Smidse_Anvil: 1,
      Smidse_Directory: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = material;
  });
  const bounds = (kind: string) => new Box3().setFromObject(scene.getObjectByName('Smidse_' + kind)!);
  const street = (u: number, y: number) =>
    new Raycaster(new Vector3(u, y, 3), new Vector3(0, 0, -1)).intersectObject(scene)[0].object.name;
  const court = (d: number, y: number) =>
    new Raycaster(new Vector3(-15, y, d), new Vector3(1, 0, 0)).intersectObject(scene)[0].object.name;
  // Street windows share the same sill and upper-floor join.
  for (const u of [-5.11, 0.4, 5.91, 11.43, 16.94]) {
    expect(street(u, 0.69)).toBe('Smidse_Concrete');
    expect(street(u, 1.64)).toBe('Smidse_Glass');
    expect(street(u, 6.32)).toBe('Smidse_Brick');
    expect(street(u, 8.17)).toBe('Smidse_Glass');
  }
  expect(street(-8.86, 2.1)).toBe('Smidse_Directory');
  expect(bounds('Directory').min.x).toBeGreaterThan(smidse.left);
  expect(bounds('Brick').max.x).toBeCloseTo(smidse.right, 2);
  expect(bounds('Concrete').max.y + 19.23).toBeGreaterThan(29.625);
  for (const d of [-8.44, -12.56]) {
    expect(court(d, 1.54)).toBe('Smidse_Doors');
    expect(court(d, 3.83)).toBe('Smidse_Glass');
    expect(court(d, 8.17)).toBe('Smidse_Glass');
  }
  expect(court(-12.41, 4.87)).toBe('Smidse_Anvil');
  expect(bounds('Anvil').min.y).toBeGreaterThan(4);
});

it('keeps both approaches and numbered doorways clear between the bollards', () => {
  const nav = playableGrid();
  const at = (u: number, d: number) => frontPoint(smidse, u, d);
  for (let d = 1.97; d < 3.51; d += 0.1) expect(clearPath(nav, at(-15, d), at(22, d))).toBe(true);
  for (let u = -14.84; u < -13.25; u += 0.1) expect(clearPath(nav, at(u, 3.5), at(u, -20))).toBe(true);
  for (const depth of [-8.16, -12.41])
    for (let d = depth - 0.8; d < depth + 0.8; d += 0.1) expect(clearPath(nav, at(-14.6, d), at(-11.49, d))).toBe(true);
  for (const d of [-10.36, -14.56]) expect(nav.positionOpen(at(-10.68, d))).toBe(false);
});
