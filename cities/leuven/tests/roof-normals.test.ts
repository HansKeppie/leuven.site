import { expect, it } from 'vitest';
import { roofNormals } from '../../../web/src/engine/roofNormals.ts';
import { isolatedEaves } from '../../../shared/surveyedEaves.ts';
import { correctSurveyedRoofs } from '../../../shared/surveyedRoofs.ts';

it('averages adjoining surveyed roof faces by area while leaving wall and landmark normals empty', () => {
  const positions = new Int16Array([
    0, 0, 0, 0, 0, 0, 4, 0, 4, 0, 0, 0, 0, 2, -4, 0,
    0, 0, 0, 0, 4, 0, 0, 0, 0, -4, 0, 0,
    0, 0, 0, 0, 0, 0, 4, 0, 4, 0, 0, 0,
  ]);
  const materials = new Uint8Array(positions.length);
  for (const i of [0, 1, 2, 3]) materials[i * 4 + 3] = 32;
  for (const i of [7, 8, 9]) materials[i * 4 + 3] = 43;
  const triangles = new Uint16Array([0, 1, 2, 0, 2, 3, 4, 5, 6, 7, 8, 9]);
  const normals = roofNormals(positions, materials, triangles)!;
  expect(Array.from(normals.slice(0, 4))).toEqual([0, 123, 31, 0]);
  expect(Array.from(normals.slice(4, 8))).toEqual([0, 127, 0, 0]);
  expect(normals.slice(16).every(v => v === 0)).toBe(true);
  expect(roofNormals(positions, materials, triangles.subarray(6))).toBeUndefined();
});

it('repairs an isolated surveyed eave on both sides of the seam while preserving gables, corners and broken wall rings', () => {
  function fixture(tip: number, inner: number, kink = false, missingWall = false) {
    const ring = [[0, 5, 0], [2, 5, 0], [4, tip, kink ? 1 : 0], [6, 5, 0], [8, 5, 0], [8, 5, 6], [0, 5, 6]];
    const vertices = [...ring, [4, inner, 3], ...ring, ...ring.map(([x, , z]) => [x, 0, z])];
    const p = Int16Array.from(vertices.flatMap(([x,y,z]) => [x*16, y*16, z*16, y*8]));
    const a = new Uint8Array(p.length);
    for (let i = 0; i < 8; i++) a[i * 4 + 3] = 32;
    const indices = [];
    for (let i = 0; i < 7; i++) {
      const next = (i + 1) % 7;
      indices.push(next,i,7, 15+i,15+next,8+i);
      if (!missingWall || i !== 2) indices.push(15+next,8+next,8+i);
    }
    return Array.from(isolatedEaves(p, a, Uint16Array.from(indices)) ?? new Int8Array(vertices.length));
  }
  for (const [tip, inner, delta] of [[8,5,-48], [2,5,48]]) {
    const offsets = fixture(tip, inner);
    expect(offsets[2]).toBe(delta);
    expect(offsets[10]).toBe(delta);
    expect(offsets.filter(Boolean)).toHaveLength(2);
  }
  expect(fixture(8,8).every(v => v === 0)).toBe(true);
  expect(fixture(8,5,true).every(v => v === 0)).toBe(true);
  expect(fixture(8,5,false,true).every(v => v === 0)).toBe(true);
});

it('decodes signed baked profile offsets and applies matching zero and nonzero displacements at shared eaves', () => {
  const p = new Int16Array([
    0,32,0,0, 0,32,16,0, 16,32,0,0, 8,40,8,0,
    0,32,0,0, 0,32,16,0, 16,32,0,0, 0,0,0,0,
  ]);
  const a = new Uint8Array(p.length);
  for (let i = 0; i < 4; i++) a[i*4+3] = 32;
  const s = {p, a, i: new Uint16Array([]), mapDy: Uint8Array.from([0,240,5,0,0,240,5,0])};
  correctSurveyedRoofs(s);
  expect(Array.from(p).filter((_,i) => i%4 === 1)).toEqual([32,16,37,40,32,16,37,0]);
  expect(Array.from(p).filter((_,i) => i%4 === 3)).toEqual([0,-8,3,0,0,-8,3,0]);
});
