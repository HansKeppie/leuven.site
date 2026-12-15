import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { brasserie, fittedFronts, frontPoint } from '../../../shared/fittedFronts.ts';
import { playableGrid } from './playableGrid.ts';
import { checkBlender } from './checkBlender.ts';

const dir = 'cities/leuven/static/game/';
const shops = JSON.parse(readFileSync(dir + 'windows.json', 'utf8')) as [
  string,
  string,
  string,
  number,
  number,
  number,
  number,
][];
it('has one original window per fitted model, on the same bearing', () => {
  for (const site of fittedFronts) {
    const spans = shops.filter(([, , , x, z]) => x === site.x && z === site.z);
    expect(spans).toHaveLength(1);
    expect(spans[0][5]).toBe(site.yaw);
  }
});

async function study(file: string, prefix: string, metres: [number, number, number], parts: string[]) {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + file + '.glb')).buffer, '');
  checkBlender(scene, {
    metres,
    tolerance: 0.02,
    parts: Object.fromEntries(parts.map((kind) => [prefix + '_' + kind, 1])),
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((o) => {
    if (o instanceof Mesh) o.material = material;
  });
  const bounds = (name: string) => new Box3().setFromObject(scene.getObjectByName(prefix + '_' + name)!);
  const ray = (u: number, y: number, d = 3) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(0, 0, -1)).intersectObject(scene)[0];
  return { bounds, ray };
}
it('covers the Naamsesteenweg wall, with a glazed door under dormer four and its terrace to the left', async () => {
  const { bounds, ray } = await study(
    brasserie.file,
    'Brasserie',
    [17.61, 10.31, 13.07],
    ['Lime', 'Base', 'Stone', 'Joinery', 'Tile', 'Glass', '500', 'Terrace', 'Screen'],
  );
  const tile = bounds('Tile');
  expect(tile.min.x).toBeCloseTo(brasserie.left, 2);
  expect(tile.max.x).toBeCloseTo(brasserie.right, 2);
  expect(tile.min.y + 48.507).toBeGreaterThan(52.75);
  expect(bounds('Lime').max.y).toBeGreaterThan(tile.max.y);
  for (const u of [-6.19, -3.58, -0.86, 2.03, 7.27]) expect(ray(u + 0.2, 5.64).object.name).toBe('Brasserie_Glass');
  expect(ray(2.23, 0.73).object.name).toBe('Brasserie_Glass');
  expect(ray(4.86, 0.56).object.name).toBe('Brasserie_Base');
  expect(bounds('Terrace').max.x).toBeLessThan(1.02);
  expect(bounds('Screen').max.x).toBeLessThan(1.02);
});
it('keeps the steps clear while the screen and all four tubs block passage', () => {
  const nav = playableGrid();
  const at = (u: number, d: number) => frontPoint(brasserie, u, d);
  for (let d = 2.61; d < 4.2; d += 0.05) expect(clearPath(nav, at(-10, d), at(11, d))).toBe(true);
  for (let u = 1.6; u < 2.5; u += 0.05) expect(clearPath(nav, at(u, 4), at(u, 1.19))).toBe(true);
  for (let u = -7.5; u < 0.78; u += 0.05) expect(nav.positionOpen(at(u, 1.56))).toBe(false);
  for (const u of [-7.14, -4.72, -2.36, -0.04]) expect(nav.positionOpen(at(u, 2.3))).toBe(false);
});
