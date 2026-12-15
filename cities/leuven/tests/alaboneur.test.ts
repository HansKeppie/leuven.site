import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { alaboneurRoof } from '../../../shared/alaboneur.ts';
import { clearPath } from '../../../shared/game.ts';
import { packedMesh, tracePackedMesh } from '../../../shared/packedMesh.ts';
import { correctSurveyedRoofs } from '../../../shared/surveyedRoofs.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { shopElevation, alaboneurWall } from '../../../web/src/game/winkelstraten.ts';
import { playableGrid } from './playableGrid.ts';

const [x, z, yaw, width] = alaboneurWall;
const c = Math.cos(yaw), s = Math.sin(yaw);
const at = (u: number, d: number) => ({
  x: x + c * (u - width / 2) + s * d,
  z: z - s * (u - width / 2) + c * d,
});
const file = (kind: string) => join(tilesDir(), kind, '0_-1.bin.gz');
const local = tilesCity() === 'leuven' && ['b', 'm'].every(kind => existsSync(file(kind)));

it.runIf(local)('splits only the café parcel in the two city meshes', () => {
  for (const kind of ['b', 'm']) {
    const tile = decodeTile(Uint8Array.from(gunzipSync(readFileSync(file(kind)))).buffer).s;
    if (kind === 'b') correctSurveyedRoofs(tile);
    const before = tile.i;
    alaboneurRoof(tile);
    const kept = new Set<number>(tile.i), removed = new Set<number>();
    for (const index of before) if (!kept.has(index)) removed.add(index);
    expect(removed.size).toBe(kind === 'b' ? 15 : 12);
    for (const i of removed) expect(tile.a[i * 4 + 1]).toBe(114);
    const mesh = packedMesh(tile)!;
    const height = (u: number, d: number) =>
      tracePackedMesh(mesh, 500, 500, { ...at(u, -d), y: 120 }, { x: 0, y: -1, z: 0 }, 120)?.point.y;
    expect(height(5, 5.13)).toBeCloseTo(47.25, 1);
    expect(height(7, 0.4)).toBeCloseTo(43.1, 1);
    expect(height(19, 1)).toBeCloseTo(50.83, 1);
    const after = tile.i;
    alaboneurRoof(tile);
    expect(tile.i).toBe(after);
  }
});

it('meets both joints and leaves the pavement and approach to number 26 walkable', () => {
  expect(at(0, 0)).toEqual({ x: 406.9375, z: 318.1875 });
  expect(at(width, 0)).toEqual({ x: 394.375, z: 337.4375 });
  const nav = playableGrid();
  for (let d = 1.7; d <= 4; d += 0.1) expect(clearPath(nav, at(-0.5, d), at(24, d))).toBe(true);
  for (let u = 13.75; u <= 14.7; u += 0.1) expect(clearPath(nav, at(u, 5.5), at(u, 1.65))).toBe(true);
});

it('fits four and three bays around the door and balcony with a blind third bay upstairs', async () => {
  const front = shopElevation(alaboneurWall)!;
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/' + front.file + '.glb')).buffer, '',
  );
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse(o => { if (o instanceof Mesh) o.material = material; });
  scene.updateMatrixWorld(true);
  const brick = (scene.getObjectByName('Alaboneur_Brick') as Mesh).geometry;
  brick.computeBoundingBox();
  expect(brick.boundingBox!.max.x - brick.boundingBox!.min.x).toBeCloseTo(width, 3);
  expect(brick.boundingBox!.max.y).toBeCloseTo(front.eave, 3);
  const ray = (u: number, h: number) => new Raycaster(new Vector3(u - width / 2, h, 2),
    new Vector3(0, 0, -1)).intersectObject(scene)[0]?.object.name;
  for (const x of [2.53, 5.13, 7.73, 10.33, 16.88, 19.29, 21.72]) {
    expect(ray(x, 1.58)).toBe('Alaboneur_Frame');
    expect(ray(x, 3.19)).toBe('Alaboneur_Awning');
    expect(ray(x, 10.4)).toBe(x < 12.7 ? undefined : x === 19.29 ? 'Alaboneur_Brick' : 'Alaboneur_Frame');
  }
  expect(ray(14.49, 1.87)).toBe('Alaboneur_Glas');
  expect(ray(14.22, 5.68)).toBe('Alaboneur_Balcony');
  expect(ray(19.29, 6.71)).toBe('Alaboneur_Brick');
});
