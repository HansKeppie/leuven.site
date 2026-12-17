import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { clearPath } from '../../../shared/game.ts';
import { frontPoint, salons, paus, werf } from '../../../shared/fittedFronts.ts';
import { deWerf } from '../../../shared/werf.ts';
import { hogeschoolRoofs } from '../../../shared/hogeschoolRoofs.ts';
import { packedMesh, tracePackedMesh } from '../../../shared/packedMesh.ts';
import { correctSurveyedRoofs } from '../../../shared/surveyedRoofs.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const file = (kind: string) => join(tilesDir(), kind, '0_-1.bin.gz');
const local = tilesCity() === 'leuven' && ['b', 'm'].every(kind => existsSync(file(kind)));
it.runIf(local)('folds just the two street edges and leaves the rear roof heights intact', () => {
  for (const kind of ['b', 'm']) {
    const tile = decodeTile(Uint8Array.from(gunzipSync(readFileSync(file(kind)))).buffer).s;
    if (kind === 'b') correctSurveyedRoofs(tile);
    const before = tile.p;
    hogeschoolRoofs(tile);
    let count = 0;
    for (let j = 0; j < before.length; j += 4) {
      if (before[j + 1] === tile.p[j + 1]) continue;
      const x = 500 + before[j] / 16, z = 500 + before[j + 2] / 16;
      expect((x >= 97 && x < 121 && z >= 218 && z <= 236 && tile.a[j + 1] === 71) ||
        (x >= 75 && x < 110 && z >= 278 && z <= 322 && tile.a[j + 1] === 136)).toBe(true);
      count++;
    }
    expect(count).toBeGreaterThanOrEqual(8);
    const mesh = packedMesh(tile)!;
    for (const [site, eave, high, run] of [
      [salons, 42, kind === 'b' ? 45.5 : 45.75, 3.6],
      [paus, 44.5, kind === 'b' ? 51.25 : 52.25, 5.2],
    ] as const) {
      for (const u of [site.left + 2, 0, (site.left + site.right) / 2]) {
        for (const d of [0.2, run / 2, run + 0.6]) {
          const point = { ...frontPoint(site, u, -d), y: 120 };
          const hit = tracePackedMesh(mesh, 500, 500, point, { x: 0, y: -1, z: 0 }, 120)!;
          const expected = eave + (high - eave) * Math.min(1, d / run);
          expect(Math.abs(hit.point.y - expected)).toBeLessThan(0.09);
        }
      }
    }
    const indices = tile.i;
    hogeschoolRoofs(tile);
    expect(tile.i).toBe(indices);
  }
});

async function model(file: string, prefix: string, metres: [number, number, number], parts: string[]) {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/' + file + '.glb')).buffer, '',
  );
  checkBlender(scene, { metres, tolerance: 0.02,
    parts: Object.fromEntries(parts.map(kind => [prefix + '_' + kind, 1])) });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse(o => { if (o instanceof Mesh) o.material = material; });
  const bounds = (name: string) => new Box3().setFromObject(scene.getObjectByName(prefix + '_' + name)!);
  const ray = (u: number, y: number) =>
    new Raycaster(new Vector3(u, y, 3), new Vector3(0, 0, -1)).intersectObject(scene)[0];
  return { bounds, ray };
}

it('puts three short awnings around the third-bay bar door at the left of Salons Georges', async () => {
  const { bounds, ray } = await model(salons.file, 'Salons', [28.714, 14.184, 4.633],
    ['Brick', 'Frame', 'Stone', 'Glass', 'Letters', 'Tile']);
  expect(bounds('Brick').min.x).toBeCloseTo(salons.left, 2);
  expect(bounds('Brick').max.x).toBeCloseTo(salons.right, 2);
  expect(bounds('Brick').max.y + 32.28).toBeCloseTo(42, 2);
  for (const x of [-3.3, -0.85, 4.14]) expect(ray(x, 2.77).point.z).toBeGreaterThan(0.5);
  expect(ray(1.3, 2.77).object.name).toBe('Salons_Glass');
  expect(ray(1.3, 0.35).object.name).toBe('Salons_Letters');
  for (const u of [-3.3, 0.02, 4.14]) expect(ray(u, 10.8).object.name).toBe('Salons_Glass');
});

it('keeps the college gate between the two wings with no pub door on its left', async () => {
  const { bounds, ray } = await model(paus.file, 'Paus', [53.468, 18.882, 6.052],
    ['Lime', 'Gate', 'Stone', 'Joinery', 'Glass', 'Tile']);
  expect(bounds('Lime').min.x).toBeCloseTo(paus.left, 2);
  expect(bounds('Lime').max.x).toBeCloseTo(paus.right, 2);
  expect(bounds('Lime').max.y + 34.477).toBeCloseTo(44.5, 2);
  expect(ray(0.02, 1.71).object.name).toBe('Paus_Lime');
  expect(ray(0.02, 2.77).object.name).toBe('Paus_Glass');
  expect(ray(4.84, 1.71).object.name).toBe('Paus_Gate');
  expect(ray(0.02, 10.8).object.name).toBe('Paus_Tile');
  expect(ray(5.09, 10.8).object.name).toBe('Paus_Gate');
});

it('opens the café door and keeps the curtained entrance, projecting bay and canopy at De Werf', async () => {
  const { bounds, ray } = await model(werf.file, 'Werf', [16.84, 12.52, 8.633],
    ['Lime', 'Brick', 'Door', 'Frame', 'Glass', 'Letters', 'Canopy', 'Lanterns', 'Room', 'Led', 'ShopGlass']);
  expect(bounds('Brick').min.x).toBeCloseTo(werf.left, 2);
  expect(bounds('Brick').max.x).toBeCloseTo(werf.right, 2);
  expect(bounds('Lime').max.y + 34.29).toBeCloseTo(44.1875, 2);
  expect(bounds('Lanterns').min.y).toBeGreaterThan(2.5);
  // The mapped ground rises by 0.46 m under the far window.
  expect(deWerf.y).toBeGreaterThan(.46);
  expect(ray(0.02, deWerf.y + 1.92).point.z).toBeLessThan(-6);
  expect(ray(0.02, 1.71).object.name).toBe('Werf_Room');
  expect(ray(0.02, 1.71).point.z).toBeLessThan(-6);
  expect(ray(-2.01, 1.71).object.name).toBe('Werf_ShopGlass');
  expect(ray(0.32, 1.53).point.z).toBeCloseTo(-4.596, 2);
  expect(ray(1.3, 1.71).object.name).toBe('Werf_Letters');
  expect(ray(6.53, 1.71).object.name).toBe('Werf_Door');
  expect(ray(1.3, 5.21).point.z).toBeGreaterThan(ray(1.3, 8.17).point.z + 0.4);
  expect(ray(4.84, 10.8).object.name).toBe('Werf_Frame');
});

it('keeps a clear pavement along each elevation and access from the square', () => {
  const grid = playableGrid();
  for (const [site, door] of [[salons, 1.61], [paus, 5.09], [werf, 0]] as const) {
    for (let d = 2; d <= 2.9; d += 0.1) {
      expect(clearPath(grid, frontPoint(site, site.left, d), frontPoint(site, site.right, d))).toBe(true);
    }
    expect(clearPath(grid, frontPoint(site, door, 3.6), frontPoint(site, door, 1.85))).toBe(true);
  }
});

it('walks through De Werf to the bar and a window seat without crossing furniture or windows', () => {
  const grid = playableGrid();
  const p = { ...deWerf.approach };
  expect(grid.positionOpen(p)).toBe(true);
  expect(grid.positionOpen(deWerf.exit)).toBe(true);
  const go = (u: number, d: number) => {
    const target = deWerf.point(u, d);
    deWerf.walk(grid, p, target.x - p.x, target.z - p.z);
    const q = deWerf.local(p);
    expect(q.u).toBeCloseTo(u);
    expect(q.d).toBeCloseTo(d);
  };
  go(0, -4.18);
  expect(deWerf.visit(p)?.inside).toBe(true);
  go(0, -2.72);
  go(-3.29, -2.72);
  go(-3.29, -1.42);
  go(-3.29, -2.72);
  go(0, -2.72);
  go(0, 3.35);
  expect(deWerf.visit(p)?.inside).toBe(false);
  for (const [u, d] of [[0, -4.53], [-2, -.22], [2.91, -3.2], [-7.3, -1.4], [4.1, -6.3], [0, -6.9]]) {
    expect(deWerf.access(u, d)).toBe(false);
  }
  expect(deWerf.access(5.88, 0)).toBeUndefined();
});
