import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, lukemieke } from '../../../shared/fittedFronts.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

async function elevation(file: string, metres: [number, number, number], parts: string[]) {
  const bytes = readFileSync('cities/leuven/static/game/' + file + '.glb');
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '');
  checkBlender(scene, {
    metres, tolerance: 0.02,
    parts: Object.fromEntries(parts.map((part) => [file + '_' + part, 1])),
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  return (x: number, y: number) => new Raycaster(new Vector3(x, y, 3), new Vector3(0, 0, -1))
    .intersectObject(scene)[0]?.object.name;
}

it('puts the door at the left of Vlamingenstraat 55 below three arched lights', async () => {
  const ray = await elevation(lukemieke.file, [5.78, 9.38, 8.30],
    ['Brick', 'Arches', 'Glass', 'Joinery', 'Stone', 'Sign', 'Slate']);
  expect(ray(lukemieke.door, 0.84)).toBe('Lukemieke_Glass');
  for (const x of [0, 1.91]) expect(ray(x, 0.84)).toBe('Lukemieke_Brick');
  for (const x of [-1.91, 0, 1.91]) {
    expect(ray(x, 6.17)).toBe('Lukemieke_Glass');
    expect(ray(x, 6.48)).toBe('Lukemieke_Arches');
  }
  expect(ray(0.959, 5.65)).toBe('Lukemieke_Sign');
});

const nav = playableGrid();
for (const site of [lukemieke]) {
  it('keeps both approaches and the door clear at ' + site.file, () => {
    const at = (u: number, d: number) => frontPoint(site, u, d);
    for (const depth of [1.6, 1.85, 2.1]) {
      const door = at(site.door, depth);
      for (const end of [site.left - 1, site.right + 1]) {
        expect(clearPath(nav, at(end, depth), door)).toBe(true);
        expect(clearPath(nav, door, at(end, depth))).toBe(true);
      }
      expect(clearPath(nav, door, at(site.door, 1.05))).toBe(true);
    }
  });
}
