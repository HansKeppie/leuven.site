import type { Sections } from './tileCodec.ts';

// Diestsestraat 56–62, from Vital Decosterstraat to the alley. Use the
// existing wall corners, in metres east and south of the city origin.
type Point = [number, number];
const front: Point[] = [
  [343.3125, -57.0625],
  [349.25, -58.375],
  [354.375, -59.4375],
  [359.1875, -60.5],
  [361.875, -61.0625],
];
const back: Point[] = [
  [349.375, -44.5625],
  [354.75, -45.5625],
  [359.4375, -46.375],
  [362.9375, -50.875],
  [365.5, -51.8125],
];
const eaves = [36.1875, 37.125, 37.0625, 37.0625];
const ridges = [39.6875, 39.125, 38.5, 38.5];
const seeds = [109, 19, 144, 216];
// Choose the slate palette for the clipped end and the adjoining roofs.
const slate = [101, 14, 144, 216];
function edge(name: string, l: Point, r: Point, eave: number) {
  const dx = r[0] - l[0],
    dz = r[1] - l[1];
  return {
    name,
    x: (l[0] + r[0]) / 2,
    z: (l[1] + r[1]) / 2,
    yaw: Math.atan2(-dz, dx),
    width: Math.hypot(dx, dz),
    eave,
  };
}
export const diestWalls = [
  ...eaves.map((h, i) => edge('Diest' + (56 + 2 * i), front[i + 1], front[i], h)),
  edge('Vital24', front[0], back[0], eaves[0]),
  edge('Steeg62', back[4], front[4], eaves[3]),
];
const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// The automatic fit put a sloping eave through the top windows at
// number 62. Give both tile levels the same wall tops and roof faces.
// As elsewhere on this block, +Y is up and roof vertices have bit 32.
export function diestRoofs(s: Sections) {
  const { p, a, i, info } = s;
  if (!p || !a || !i) return;
  const old = new Uint8Array(p.length / 4);
  const found = new Set<number>();
  for (let j = 0; j < p.length; j += 4) {
    const x = 500 + p[j] / 16,
      z = -500 + p[j + 2] / 16;
    if (x < 342 || x > 367 || z < -63 || z > -43) continue;
    const n = seeds.indexOf(a[j + 1]);
    if (n < 0) continue;
    if (x === front[n][0] && z === front[n][1]) found.add(n);
    old[j / 4] = 1;
  }
  if (found.size !== 4) return;
  const indices: number[] = [],
    positions: number[] = [],
    attrs: number[] = [];
  for (let n = 0; n < 4; n++) {
    const A = front[n],
      B = front[n + 1],
      C = back[n + 1],
      D = back[n];
    const base = [26.6875, 26.625, 26.625, 26.5625][n],
      h = eaves[n],
      peak = ridges[n];
    const point = ([x, z]: Point, y: number, roof = false) => {
      const at = (p.length + positions.length) / 4;
      positions.push(
        Math.round(16 * (x - 500)),
        Math.round(16 * y),
        Math.round(16 * (z + 500)),
        Math.round(8 * (y - base)),
      );
      attrs.push(0, roof ? slate[n] : seeds[n], Math.round(h - base), roof ? 32 : 0);
      return at;
    };
    function face(...corners: number[]) {
      for (let k = 2; k < corners.length; k++) indices.push(corners[0], corners[k - 1], corners[k]);
    }
    // A small return behind number 60 follows the neighbour's rear wall.
    const inset: Point[] =
      n === 2
        ? [
            [361.6875, -50.375],
            [362.75, -46.9375],
          ]
        : [];
    const ring = [A, B, C, ...inset, D],
      last = ring.length - 1;
    const heights = [
      [h, h, h, h],
      [h, h, 36.4375, 36.4375],
      [h, h, 34.3125, 34.3125, 33.25, 33.25],
      [h, h, 33.9375, 34.3125],
    ][n];
    const high = ring.map((q, j) => point(q, heights[j])),
      low = ring.map((q) => point(q, base - 3));
    for (let j = 0; j < ring.length; j++) {
      const k = (j + 1) % ring.length;
      face(low[j], high[j], high[k], low[k]);
    }
    const roof = ring.map((q, j) => point(q, heights[j], true));
    const [ae, be, ce] = roof,
      de = roof[last];
    if (!n) {
      // Ridge into the block, hipped at the front above the café.
      const near = mix(mix(A, B, 0.48), mix(D, C, 0.48), 0.17),
        far = mix(D, C, 0.48);
      const u = point(near, peak, true),
        v = point(far, peak, true);
      face(ae, u, be);
      face(ae, de, v, u);
      face(be, u, v, ce);
      face(high[2], point(far, peak), high[3]);
    } else {
      // The next three ridges run along the street. The two narrower
      // houses have one continuous pitched roof above their shared wall.
      const d = n === 1 ? 2.36 : 1.75;
      const crest = (a: Point, b: Point) => mix(a, b, d / Math.hypot(b[0] - a[0], b[1] - a[1]));
      const l = crest(A, D),
        r = crest(B, C);
      const u = point(l, peak, true),
        v = point(r, peak, true);
      face(ae, u, v, be);
      face(u, ...roof.slice(2).reverse(), v);
      face(high[last], point(l, peak), high[0]);
      face(high[1], point(r, peak), high[2]);
    }
    if (info) {
      const xs = ring.map((q) => (q[0] - 500) * 4),
        ys = ring.map((q) => -(q[1] + 500) * 4);
      const bounds = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      for (let j = 0; j < info.length; j += 7)
        if (bounds.every((v, k) => Math.abs(info[j + k] - v) <= 1)) info[j + 5] = Math.round(peak * 4);
    }
  }
  s.p = new Int16Array(p.length + positions.length);
  s.p.set(p);
  s.p.set(positions, p.length);
  s.a = new Uint8Array(s.p.length);
  s.a.set(a);
  s.a.set(attrs, a.length);
  // Copy contiguous runs around the four old shells, keeping all
  // unrelated buildings in tile order without boxing the full index.
  const Index = s.p.length / 4 > 65535 ? Uint32Array : Uint16Array;
  const next = new Index(i.length + indices.length);
  let start = 0,
    size = 0;
  for (let j = 0; j < i.length; j += 3) {
    if (!old[i[j]]) continue;
    next.set(i.subarray(start, j), size);
    size += j - start;
    start = j + 3;
  }
  next.set(i.subarray(start), size);
  size += i.length - start;
  next.set(indices, size);
  s.i = next.subarray(0, size + indices.length);
}
