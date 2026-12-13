import {existsSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {tilesCity, tilesDir} from '../../../server/src/core/load.ts';
import {decodeTile} from '../../../shared/tileCodec.ts';
import { expect, it } from 'vitest';
import { correctSurveyedRoofs } from '../../../shared/surveyedRoofs.ts';
import { packedMesh, tracePackedMesh } from '../../../shared/packedMesh.ts';

type XYZ = [number, number, number];
type Roof = (x: number, z: number) => number;
const gable: Roof = (_, z) => 12 + .65 * Math.min(z, 8 - z);

function terrace(profiles: Roof[]) {
  const packed: number[] = [], materials: number[] = [], indices: number[] = [];
  const buildings = profiles.map((profile, building) => {
    const start = packed.length / 4, extent = 12 * building;
    const ring: XYZ[] = [], inner: XYZ[] = [];
    function eave(x: number, z: number) {
      // Bad party-wall and street returns in what should be a straight eave.
      const bad = z === 0 && x === 4 || x === 12 && z === 4;
      ring.push([x, bad ? 3 : profile(x, z), z]);
    }
    for (let z = 0; z < 8; z += 2) eave(0, z);
    for (let x = 0; x < 12; x += 2) eave(x, 8);
    for (let z = 8; z > 0; z -= 2) eave(12, z);
    for (let x = 12; x > 0; x -= 2) eave(x, 0);
    for (let z = 1; z < 8; z += 2) for (let x = 1; x < 12; x += 2) inner.push([x, profile(x, z), z]);
    const roof = [...ring, ...inner], end = start + roof.length, bottom = end + ring.length;
    const vertices = [...roof, ...ring, ...ring.map(([x, , z]) => [x, -3, z])];
    for (const [j, [x, y, z]] of vertices.entries()) {
      packed.push((extent + x) * 16, Math.round(y * 16), z * 16, Math.round(y * 8));
      materials.push(1, building, 16, j < roof.length ? 32 : 0);
    }
    for (let j = 0; j < ring.length; j++) {
      const next = (j + 1) % ring.length;
      indices.push(start + j, start + next, start + ring.length);
      indices.push(bottom + j, bottom + next, end + j, bottom + next, end + next, end + j);
    }
    return {start, end, bottom};
  });
  const p = Int16Array.from(packed), a = Uint8Array.from(materials), i = Uint16Array.from(indices);
  return {p, a, i, buildings};
}

it('gives adjacent buildings independent roof planes with a continuous ridge and matching wall tops', () => {
  const tile = terrace([gable, () => 8]);
  correctSurveyedRoofs(tile);
  const {p: mapP, i: mapI, buildings} = tile;
  const solid = packedMesh(tile)!;
  // A downward shot hits the two different heights on opposite sides of the party wall.
  for (const x of [11, 13]) {
    const hit = tracePackedMesh(solid, 0, 0, {x, y: 30, z: 4}, {x: 0, y: -1, z: 0}, 30, true)!;
    expect(hit.point.y).toBeCloseTo(x < 12 ? gable(x, 4) : 8, 1);
  }
  for (const [b, {start, end, bottom}] of buildings.entries()) {
    const roof = new Set<string>(), wall = new Set<string>();
    let area = 0;
    for (let j = 0; j < mapI.length; j += 3) {
      const tri = mapI.subarray(j, j + 3);
      if (tri[0] < start || tri[0] >= bottom + bottom - end) continue;
      const coords = Array.from(tri, id => Array.from(mapP.subarray(id * 4, id * 4 + 3), n => n / 16));
      if (tri[0] >= end) {
        for (const point of coords) if (point[1] > 0) wall.add(point.join(','));
        continue;
      }
      const [[x0,,z0], [x1,,z1], [x2,,z2]] = coords;
      area += ((x2 - x0) * (z1 - z0) - (x1 - x0) * (z2 - z0)) / 2;
      if (b === 0) expect(Math.min(z0,z1,z2) >= 4 || Math.max(z0,z1,z2) <= 4).toBe(true);
      for (const [x,y,z] of coords) {
        expect(Math.abs(y - (b === 0 ? gable(x, z) : 8))).toBeLessThan(1 / 16);
        roof.add([x,y,z].join(','));
      }
    }
    expect(area).toBe(96);
    expect(wall).toEqual(roof);
  }
});

it('preserves the height step where a lower wing shares the main footprint', () => {
  const tile = terrace([(x) => x < 6 ? 7 : 18]);
  correctSurveyedRoofs(tile);
  const {p: mapP, i: mapI, buildings: [{end}]} = tile;
  const levels = new Set<number>();
  for (let j = 0; j < mapI.length; j += 3) {
    if (mapI[j] >= end) continue;
    const tri = Array.from(mapI.subarray(j, j + 3), id => mapP[id * 4 + 1] / 16);
    expect(new Set(tri).size).toBe(1);
    levels.add(tri[0]);
  }
  expect(levels).toEqual(new Set([7, 18]));
});

it('preserves landmark topology and rejects an incomplete footprint ring', () => {
  const tile = terrace([gable]);
  const {p, a, i, buildings: [{end, bottom}]} = tile;
  const broken = i.slice();
  const closingTriangle = broken.findIndex((v, k) => k % 3 === 0 && v > bottom && broken[k + 1] === bottom);
  broken[closingTriangle + 1]++;
  const incomplete = {...tile, p: p.slice(), i: broken};
  correctSurveyedRoofs(incomplete);
  expect(incomplete.i).toBe(broken);

  for (let j = 0; j < end; j++) a[j * 4 + 3] = 43;
  const original = p.slice();
  correctSurveyedRoofs(tile);
  expect(tile.i).toBe(i);
  expect(tile.p).toEqual(original);
});

it.skipIf(!existsSync(join(tilesDir(), 'meta.json')) || tilesCity() !== 'leuven')(
  'reduces steep folds around Rector De Somerplein and M-Museum while retaining roof coverage', () => {
    const bytes = Uint8Array.from(gunzipSync(readFileSync(join(tilesDir(), 'b/0_-1.bin.gz')))).buffer;
    function area(corrected: boolean) {
      const {s} = decodeTile(bytes, corrected);
      const points: Int16Array = s.p, indices: Uint32Array | Uint16Array = s.i;
      let total = 0, steep = 0;
      for (let i = 0; i < indices.length; i += 3) {
        const a = indices[i] * 4, b = indices[i + 1] * 4, c = indices[i + 2] * 4;
        if (s.a[a + 3] !== 32) continue;
        const x = 500 + (points[a] + points[b] + points[c]) / 48;
        const z = 500 + (points[a+2] + points[b+2] + points[c+2]) / 48;
        if (x < 110 || x > 365 || z < 25 || z > 220) continue;
        const ux = points[b] - points[a], uy = points[b+1] - points[a+1], uz = points[b+2] - points[a+2];
        const vx = points[c] - points[a], vy = points[c+1] - points[a+1], vz = points[c+2] - points[a+2];
        const horizontal = Math.abs(uz*vx - ux*vz);
        total += horizontal;
        if (Math.hypot(uy*vz - uz*vy, ux*vy - uy*vx) > horizontal * Math.tan(65 * Math.PI / 180)) steep += horizontal;
      }
      return {total, steep};
    }
    const before = area(false), after = area(true);
    expect(before.total).toBeGreaterThan(0);
    expect(Math.abs(after.total / before.total - 1)).toBeLessThan(.02);
    expect(after.steep).toBeLessThan(before.steep * .5);
  },
);

it.each([0, .65])('fits a courtyard roof with pitch %s and keeps the yard open', pitch => {
  // A 36 m building wraps around a 12 m courtyard. Each wing is 12 m deep.
  const rings = [
    [[0, 0], [0, 36], [36, 36], [36, 0]],
    [[12, 12], [24, 12], [24, 24], [12, 24]],
  ];
  const border: XYZ[] = rings.flat().map(([x, z]) => [x, 18, z]);
  const roof = [...border];
  for (let x = 1; x < 36; x += 2) for (let z = 1; z < 36; z += 2) {
    const courtyard = Math.max(12 - x, x - 24, 12 - z, z - 24);
    if (courtyard < 0) continue;
    const inset = Math.min(x, z, 36 - x, 36 - z, courtyard);
    const spike = x === 3 && z === 17 ? 9 : 0;
    roof.push([x, 18 + inset * pitch + spike, z]);
  }
  const end = roof.length, bottom = end + border.length;
  const vertices = [...roof, ...border, ...border.map(([x, , z]) => [x, -3, z])];
  const p = Int16Array.from(vertices.flatMap(([x,y,z]) => [x*16, y*16, z*16, y*8]));
  const a = new Uint8Array(p.length), triangles: number[] = [];
  for (let j = 0; j < end; j++) a[j * 4 + 3] = 32;
  for (const start of [0, 4]) for (let i = 0; i < 4; i++) {
    const left = start + i, right = start + (i + 1) % 4;
    triangles.push(bottom+left, bottom+right, end+left, bottom+right, end+right, end+left);
  }
  const tile = {p, a, i: Uint16Array.from(triangles)};
  correctSurveyedRoofs(tile);
  const solid = packedMesh(tile)!;
  const down = (x: number) => tracePackedMesh(solid, 0, 0, {x, y: 40, z: 17}, {x: 0, y: -1, z: 0}, 40, true);
  expect(down(18)).toBeUndefined();
  for (const x of [1, 3, 5, 6, 9, 11]) {
    expect(down(x)?.point.y).toBeCloseTo(18 + pitch * Math.min(x, 12 - x), 1);
  }
  // The courtyard wall faces into the opening, all the way up to the eave.
  const wall = tracePackedMesh(solid, 0, 0, {x: 18, y: 17.9, z: 17}, {x: -1, y: 0, z: 0}, 10, true);
  expect(wall?.point.x).toBe(12);
});
