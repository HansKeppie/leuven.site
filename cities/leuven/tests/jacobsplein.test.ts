import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { Mesh } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { clearPath } from '../../../shared/game.ts';
import { footprints } from '../../../shared/livingCity.ts';
import { jacobParking } from '../../../shared/jacobParking.ts';
import { jacob, jacobShell, jacobRoof } from '../../../shared/jacobsplein.ts';
import { packedMesh, tracePackedMesh } from '../../../shared/packedMesh.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { playableGrid } from './playableGrid.ts';

function world(u: number, d: number) {
  const c = Math.cos(jacob.yaw),
    s = Math.sin(jacob.yaw);
  return { x: jacob.x + c * u + s * d, z: jacob.z - s * u + c * d };
}
it('loads the detailed spire at the same height as flight clearance', async () => {
  const data = readFileSync('cities/leuven/static/game/SintJacob.glb');
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, '');
  const { geometry } = scene.getObjectByName('SintJacob') as Mesh;
  geometry.computeBoundingBox();
  expect(geometry.attributes.position.count).toBe(geometry.attributes.color.count);
  const p = world(-30.46, 0);
  expect(geometry.boundingBox!.max.y + jacob.y).toBeCloseTo(jacobRoof(p.x, p.z), 2);
  expect(jacobRoof(p.x, p.z)).toBeCloseTo(66.855, 2);
  for (const [u, d, h] of [
    [-16, 0, 28.59],
    [1.39, 15, 28.59],
    [16, 0, 21.18],
    [8, 7.5, 6.32],
  ]) {
    const q = world(u, d);
    expect(jacobRoof(q.x, q.z)).toBeCloseTo(jacob.y + h, 3);
  }
  expect(jacobRoof(-659, -40)).toBe(-Infinity);
});
it('keeps the parking rows apart with a clear walk through the square and along the kerb', () => {
  const nav = playableGrid();
  for (const [j, car] of jacobParking.entries()) {
    expect(nav.positionOpen({ x: car[1], z: car[2] })).toBe(false);
    for (const other of jacobParking.slice(j + 1)) {
      for (const a of footprints(car))
        for (const b of footprints(other)) {
          if (Math.hypot(a.x - b.x, a.z - b.z) < a.radius + b.radius + 0.35) throw Error('Parking overlap at ' + j);
        }
    }
  }
  expect(clearPath(nav, { x: -698.03, z: 44.09 }, { x: -688.83, z: 10.32 })).toBe(true);
  expect(clearPath(nav, { x: -674.08, z: 50.68 }, { x: -625, z: 63.9 })).toBe(true);
});
const dir = tilesDir();
it.runIf(tilesCity() === 'leuven' && existsSync(join(dir, 'b', '-1_0.bin.gz')))(
  'faces the spire, the nave, the transept and the choir up on all three maps',
  () => {
    for (const kind of ['b', 'm', 'l']) {
      const cx = kind === 'l' ? -2000 : -500;
      const { s } = decodeTile(
        Uint8Array.from(gunzipSync(readFileSync(join(dir, kind, '-1_0.bin.gz')))).buffer,
        kind === 'b',
      );
      if (kind !== 'b') jacobShell(s, cx, cx);
      const mesh = packedMesh(s)!;
      expect(s.p.length).toEqual(s.a.length);
      expect(s.i.every((i: number) => 4 * i < s.p.length)).toBe(true);
      const hit = (u: number, d: number) =>
        tracePackedMesh(mesh, cx, cx, { ...world(u, d), y: 78 }, { x: 0, y: -1, z: 0 }, 68, true)?.point.y;
      expect(hit(-30.46, 0)).toBeCloseTo(64.8, 1);
      for (const [u, d] of [
        [-31, 0.2],
        [-16, 0],
        [1.39, 15],
        [16, 0],
        [22, 2],
        [8, 7.5],
      ]) {
        const p = world(u, d);
        const inset = jacobRoof(p.x, p.z) - hit(u, d)!;
        expect(inset).toBeGreaterThan(0);
        expect(inset).toBeLessThan(0.35);
      }
      expect(hit(1, 24)).toBeUndefined();
    }
  },
);
