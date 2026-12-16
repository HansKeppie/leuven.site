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
function mesh(cz: number) {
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
  const finishMesh = () => ({ p, a, finish, indices, surface: Float32Array.from(surface) });
  return { strip, face, finishMesh };
}
function build() {
  const { strip, face, finishMesh } = mesh(cz);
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
  return finishMesh();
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

// The second crossing is west of Lei, beside the former Spar. The road
// overlay crosses the stream but the base map has no deck in g/-1_0.
// Follow WBN 1938526 past the fish shop, then turn along the south bank.
const apron: Row = [
  [-418.875, -81.875, 21.9375],
  [-417.1875, -81.5625, 22.0625],
  [-413.9375, -79.625, 22.1875],
  [-410.75, -77.75, 22.1875],
  [-407, -77.375, 22],
];
export const hertogenEdge: Point[] = [...apron.slice(1, 4), [-409.8125, -77.625, 22.125], [-410.5625, -74.75, 22.0625]];
function hertogenSpan() {
  const { strip, face, finishMesh } = mesh(-500);
  // WGO 1419894 and 1954422. The outer columns taper under the road
  // on either bank, before the zebra crossing on the eastern landing.
  const a: Row = [
    [-419.5, -83.8125, 21.9375],
    [-417.375, -83.4375, 22.125],
    [-413, -81.625, 22.1875],
    [-408.5, -79.8125, 22.1875],
    [-406.5, -79.25, 22],
  ];
  const b: Row = [
    [-418.5, -89.1875, 21.9375],
    [-416.375, -88.8125, 22.125],
    [-411.0625, -87.375, 22.1875],
    [-406.875, -86.25, 22.1875],
    [-405, -85.75, 22],
  ];
  const forecourt: Row = [
    [-417.25, -91.375, 22],
    [-415.375, -91.0625, 22.125],
    [-410.375, -90.25, 22.1875],
    [-406.1875, -89.5625, 22.1875],
    [-404.125, -89.25, 22],
  ];
  const kerb = (row: Row, d: number) => row.map(([x, z, y]) => [x, z + d, y]) as Row;
  const l = kerb(a, -0.1875),
    r = kerb(b, 0.1875);
  strip(apron, a, 27, 34);
  strip(a, l, 27, 68);
  strip(l, r, 30, 17);
  strip(r, b, 27, 68);
  strip(b, forecourt, 27, 34);
  // Carry the recessed forecourt through to the existing building.
  const shop: Row = [
    [-415, -96, 22.0625],
    [-413.75, -95.5, 22.1875],
    [-409.5625, -93.875, 22.1875],
    [-406.1875, -92.625, 22.1875],
    [-404, -91.75, 22],
  ];
  strip(forecourt, shop, 27, 34);
  // Solid parapet and projecting coping. Keep vertical faces and caps
  // out of the triangle index used by pedestrians and traffic.
  const raised = ([x, z, y]: Point, h: number, d: number, turn: boolean): Point => [
    x + (turn ? d : 0),
    z + (turn ? 0 : d),
    y + h,
  ];
  for (let j = 1; j < hertogenEdge.length; j++) {
    const u = hertogenEdge[j - 1],
      v = hertogenEdge[j];
    const turn = j === hertogenEdge.length - 1;
    for (const [bottom, top, radius, material] of [
      [-2, 0.8125, 0.1875, 21],
      [0.8125, 0.9375, 0.25, 38],
    ]) {
      const row = (h: number) => [
        raised(u, h, radius, turn),
        raised(v, h, radius, turn),
        raised(v, h, -radius, turn),
        raised(u, h, -radius, turn),
      ];
      const low = row(bottom),
        high = row(top);
      for (let i = 0; i < 4; i++) {
        const k = (i + 1) % 4;
        face([low[i], low[k], high[k], high[i]], material, 0);
      }
      if (material === 38) face(high, material, 0);
    }
  }
  return finishMesh();
}
const hertogen = hertogenSpan();
const paving = new SurfaceTriangles(hertogen.surface);
export function hertogenPath(x: number, z: number) {
  if (x < -419.5 || x > -404 || z < -96 || z > -77.375) return false;
  // Do not open the neighbouring walls on the coarse grid.
  if (z < -90.69 + (x + 415.375) * 0.16 && (x < -414.94 - (z + 91.0625) * 0.35 || z < -95.05 + (x + 413.75) * 0.38))
    return false;
  return paving.elevation(x, z) !== undefined;
}
export function hertogenDeck(points: Float32Array) {
  const result = new Float32Array(points.length + hertogen.surface.length);
  result.set(points);
  result.set(hertogen.surface, points.length);
  return result;
}
export function hertogenTile(tile: Sections) {
  const base = tile.sp.length / 4;
  const count = base + hertogen.finish.length;
  const indices =
    count > 65535
      ? new Uint32Array(tile.si.length + hertogen.indices.length)
      : new Uint16Array(tile.si.length + hertogen.indices.length);
  indices.set(tile.si);
  indices.set(
    hertogen.indices.map((i) => base + i),
    tile.si.length,
  );
  tile.si = indices;
  const courses = new Uint8Array(count);
  if (tile.ssurface) courses.set(tile.ssurface);
  courses.set(hertogen.finish, base);
  tile.ssurface = courses;
  const positions = new Int16Array(count * 4),
    attributes = new Uint8Array(count * 4);
  positions.set(tile.sp);
  positions.set(hertogen.p, base * 4);
  attributes.set(tile.sa);
  attributes.set(hertogen.a, base * 4);
  tile.sp = positions;
  tile.sa = attributes;
}
