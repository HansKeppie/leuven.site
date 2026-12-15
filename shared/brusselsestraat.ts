import { SurfaceTriangles } from './streetGround.ts';
import type { Sections } from './tileCodec.ts';

// Cross sections from west to east, ordered from the gap between the
// buildings to the open water at Lei. Outside points tuck into each bank.
// Follow WGO 6072737 and 6008976 for the two winding kerbs. The simplified
// river in the ground tile also runs under the small square to the north.
type Point = [number, number, number]; // x, z, height
type Row = [Point, Point, Point, Point, Point];
const south: Row = [
  [-158.5, 2.3125, 21],
  [-156.1875, 3.1875, 21.1875],
  [-151.0625, 5.4375, 21.3125],
  [-145.875, 7.625, 21.3125],
  [-143.75, 8.5, 21.1875],
];
const lower: Row = [
  [-157.9375, 0.1875, 21.0625],
  [-155.25, 1, 21.25],
  [-149.25, 1.625, 21.375],
  [-143.5, 1.5, 21.4375],
  [-140.25, 1, 21.25],
];
const upper: Row = [
  [-155.5625, -6.375, 21.125],
  [-152.625, -5.375, 21.375],
  [-149.25, -3.0625, 21.4375],
  [-141.625, -3.8125, 21.4375],
  [-138.5, -5.375, 21.3125],
];
const square: Row = [
  [-152.125, -13.125, 21.1875],
  [-149.375, -12.8125, 21.4375],
  [-144.25, -11.375, 21.5],
  [-138, -9.9375, 21.5],
  [-135.3125, -9.1875, 21.3125],
];
const north: Row = [
  [-144.9375, -26.5, 21.3125],
  [-142.75, -25.9375, 21.4375],
  [-137.875, -24.6875, 21.5],
  [-133, -23.375, 21.5],
  [-130.75, -22.75, 21.375],
];
// Turn back along both banks past the curved corners. An isolated post
// at either end would leave part of the water in an open walking cell.
export const parapets: Point[][] = [
  south.slice(1, 4),
  [
    [-142.1875, -31.25, 21.375],
    [-142.8125, -27.5, 21.375],
    ...north.slice(1, 4),
    [-133.125, -26.5, 21.375],
    [-132.4375, -31.25, 21.375],
  ],
];

const cx = -500,
  cz = 500;
function build() {
  const p: number[] = [],
    a: number[] = [],
    finish: number[] = [],
    indices: number[] = [],
    surface: number[] = [];
  function face(points: Point[], material: number, course: number) {
    const i = p.length / 4;
    for (const [x, z, y] of points) {
      p.push((x - cx) * 16, y * 16, (z - cz) * 16, 0);
      a.push(material, 128, 0, 0);
      finish.push(course);
    }
    for (const j of [0, 1, 2, 0, 2, 3]) {
      indices.push(i + j);
      if (course) surface.push(...points[j]);
    }
  }
  function strip(s: Row, n: Row, material: number, course: number) {
    for (let i = 0; i < 4; i++) face([s[i], s[i + 1], n[i + 1], n[i]], material, course);
  }
  const kerb = (row: Row, d: number) => row.map(([x, z, y]) => [x, z + d, y]) as Row;
  const l = kerb(lower, -0.1875),
    h = kerb(upper, 0.1875);
  strip(south, lower, 27, 34);
  strip(lower, l, 27, 68);
  strip(l, h, 30, 17);
  strip(h, upper, 27, 68);
  strip(upper, square, 27, 34);
  strip(square, north, 27, 34);
  // Stone facing continues below the waterline at both mouths.
  for (const row of [south, north])
    for (let i = 1; i <= 2; i++) {
      const left = row[i],
        right = row[i + 1];
      face([left, right, [right[0], right[1], 20.25], [left[0], left[1], 20.25]], 21, 0);
    }
  return { p, a, finish, indices, surface: Float32Array.from(surface) };
}
const span = build(),
  path = new SurfaceTriangles(span.surface);
export function dijlePavement(x: number, z: number) {
  return x > -159 && x < -130 && z > -27 && z < 8.5 && path.elevation(x, z) !== undefined;
}

// Replace the five-metre strip, including its original bed, before the
// generic bridge pass. Both assets identify it by its first road vertex.
function start(x: number, z: number, y: number) {
  return x === -153.3125 && z === -3.8125 && y === 21.875;
}
export function brusselsestraatDeck(points: Float32Array) {
  for (let k = 0; k + 35 < points.length; k += 18) {
    if (!start(points[k + 6], points[k + 7], points[k + 8])) continue;
    const result = new Float32Array(points.length - 36 + span.surface.length);
    result.set(points.subarray(0, k));
    result.set(points.subarray(k + 36), k);
    result.set(span.surface, points.length - 36);
    return result;
  }
  return points;
}
export function brusselsestraatTile(tile: Sections) {
  const { sp, sa, si, ssurface } = tile;
  if (!si) return;
  for (let k = 24; k + 5 < sp.length / 4; k++) {
    if (!start(cx + sp[k * 4] / 16, cz + sp[k * 4 + 2] / 16, sp[k * 4 + 1] / 16)) continue;
    const first = k - 24;
    const keep = Array.from(si as Uint16Array).filter((i) => i < first || i >= first + 30);
    if (si.length - keep.length !== 60) return;
    // Reuse the thirty slots so indices of neighbouring bridges stay fixed.
    const base = sp.length / 4;
    const count = base - 30 + span.p.length / 4;
    const p = new Int16Array(count * 4),
      a = new Uint8Array(count * 4),
      finish = new Uint8Array(count);
    p.set(sp);
    a.set(sa);
    if (ssurface) finish.set(ssurface);
    for (let i = 0; i < span.finish.length; i++) {
      const j = i < 30 ? first + i : base + i - 30;
      p.set(span.p.slice(i * 4, i * 4 + 4), j * 4);
      a.set(span.a.slice(i * 4, i * 4 + 4), j * 4);
      finish[j] = span.finish[i];
    }
    for (const i of span.indices) keep.push(i < 30 ? first + i : base + i - 30);
    Object.assign(tile, {
      sp: p,
      sa: a,
      ssurface: finish,
      si: count > 65535 ? Uint32Array.from(keep) : Uint16Array.from(keep),
    });
    return;
  }
}
