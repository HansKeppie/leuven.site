import type { Fixture } from './game.ts';
import type { Sections } from './tileCodec.ts';

// The four asphalt vertices at the joins in g/0_0 put the axis here.
// Positive side is the footway looking downstream towards the basin.
const x0 = 128.71875,
  z0 = -795.46875;
const bearing = Math.atan2(11.71875, 13.53125);
const c = Math.cos(bearing),
  s = Math.sin(bearing);
export function vaartstraatPoint(d: number, side = 0) {
  return { x: x0 + c * d + s * side, z: z0 - s * d + c * side };
}

// Replace only the isolated Vaartstraat road and two adjacent footbridges.
// The next bridge, the banks and the intersecting street remain untouched.
function oldSpan(x: number, z: number) {
  const u = x - x0,
    v = z - z0;
  if (Math.abs(u) > 19 || Math.abs(v) > 16) return false;
  const d = c * u - s * v,
    l = s * u + c * v;
  return d >= -0.65 && d <= 18.05 && l >= -8.1 && l <= 6.9;
}

const walls = [-6.25, 7.125];
const endStation = 16.5;
export function vaartstraatFixtures() {
  const fixtures: Fixture[] = [];
  for (const side of walls)
    for (let k = 0; k <= endStation / 0.375; k++) {
      const radius = k % 8 === 0 || k * 0.375 === endStation ? 0.243 : 0.145;
      fixtures.push({ ...vaartstraatPoint(k * 0.375, side), radius, parts: [{ radius, bottom: 0, top: 1.04 }] });
    }
  return fixtures;
}

// Construct the road, flush returns and both pavements in packed sixteenths,
// then extract the walkable faces from those same vertices. The end courses
// run below the adjoining terrain, overlapping the existing approach ribbons.
function build() {
  const p: number[] = [],
    a: number[] = [],
    indices: number[] = [],
    finish: number[] = [],
    surface: number[] = [];
  type Point = [number, number, number]; // distance, lateral offset, height
  function vertex([d, l, y]: Point, material: number, across = 128, width = 0, info = 0, course = 0) {
    const { x, z } = vaartstraatPoint(d, l);
    p.push(
      Math.round((x - 500) * 16),
      Math.round(y * 16),
      Math.round((z + 500) * 16),
      material === 21 ? 288 : Math.round(d * 4),
    );
    a.push(material, across, width, info);
    finish.push(course);
  }
  function triangle(i: number, j: number, k: number, walk = false) {
    indices.push(i, j, k);
    if (walk) for (const m of [i, j, k]) surface.push(500 + p[m * 4] / 16, -500 + p[m * 4 + 2] / 16, p[m * 4 + 1] / 16);
  }
  function face(material: number, l: Point, r: Point, x: Point, y: Point, info = 0) {
    const first = p.length / 4;
    for (const pos of [l, r, x, y]) vertex(pos, material, 128, 0, info);
    triangle(first, first + 1, first + 2);
    triangle(first, first + 2, first + 3);
  }
  // [station, asphalt height, kerb rise] in metres. The side paths
  // formerly ended abruptly above the quays at stations 0 and 12.
  const profile = [
    // Ease the climb at the western toe by one packed height step.
    [-2, 19, 0],
    [0, 19.125, 0],
    [3, 19.3125, 0.0625],
    [6, 19.4375, 0.0625],
    [9, 19.5, 0.0625],
    [12, 19.375, 0.0625],
    [15, 19.25, 0.0625],
    [16.5, 19.125, 0.0625],
    [18, 19.0625, 0],
    [20, 18.9375, 0],
  ];
  const left = walls[0] - 0.125,
    right = walls[1] + 0.125;
  // Return the outer edge to the quay at the end posts. The inner edge
  // stays level with the kerb, so a turn along the bank has no drop.
  function crossfall(d: number, offset: number) {
    if (Math.abs(offset) < 3) return 0;
    if (d === 12) return 0.125;
    if (d === 15 || d === 16.5) return offset < 0 ? 0.25 : 0.1875;
    return d === 18 ? 0.125 : 0;
  }
  // Paired ribbon vertices are also the source of the map traffic lanes.
  for (const [lo, hi, mat, course] of [
    [left, -2.5, 27, 34],
    [-2.5, -2.3125, 27, 68],
    [-2.3125, 2.3125, 30, 17],
    [2.3125, 2.5, 27, 68],
    [2.5, right, 27, 34],
  ]) {
    let prev = p.length / 4;
    for (const [d, h, curb] of profile) {
      for (const offset of [lo, hi]) {
        const y = h + (Math.abs(offset) > 2.32 ? curb : 0) - crossfall(d, offset);
        vertex([d, offset, y], mat, offset === lo ? 0 : 255, Math.round((hi - lo) * 4), mat === 30 ? 17 : 0, course);
      }
      if (p.length / 4 > prev + 2) {
        triangle(prev + 1, prev + 3, prev, true);
        triangle(prev, prev + 3, prev + 2, true);
        prev += 2;
      }
    }
  }
  for (let i = 1; i < profile.length; i++) {
    const [d, h, curb] = profile[i],
      [u, y, r] = profile[i - 1];
    const low = y - 0.5,
      end = h - 0.5;
    face(38, [u, left, low], [u, right, low], [d, right, end], [d, left, end]);
    for (const side of [left, right])
      face(
        21,
        [u, side, low],
        [u, side, y + r - crossfall(u, side)],
        [d, side, h + curb - crossfall(d, side)],
        [d, side, end],
      );
  }
  for (const [d, h] of [profile[0], profile.at(-1)!])
    face(38, [d, left, h - 0.5], [d, left, h], [d, right, h], [d, right, h - 0.5]);
  // Closed limestone panels and iron rails. End posts have four faces so
  // there is no view into a hollow slab from either towing path.
  function beam(
    mat: number,
    side: number,
    width: number,
    u: number,
    v: number,
    lo: number,
    hi: number,
    height: number,
    info = 0,
  ) {
    const l = side - width * 0.5,
      r = side + width * 0.5;
    const A: Point = [u, l, lo],
      B: Point = [u, r, lo],
      C: Point = [v, r, hi],
      D: Point = [v, l, hi];
    const E: Point = [u, l, lo + height],
      F: Point = [u, r, lo + height],
      G: Point = [v, r, hi + height],
      H: Point = [v, l, hi + height];
    face(mat, A, B, C, D, info);
    face(mat, E, H, G, F, info);
    face(mat, A, E, F, B, info);
    face(mat, B, F, G, C, info);
    face(mat, C, G, H, D, info);
    face(mat, D, H, E, A, info);
  }
  // Masonry abutments sit inside the banks, down past the waterline.
  for (const [u, v, a, b] of [
    [-1.5, 2.25, 17, 17.5],
    [13.5, 17.25, 17.5, 17],
  ]) {
    beam(21, 0, 14.375, u, v, a, b, 1.4375);
  }
  const spans = profile.filter(([d]) => d >= 0 && d <= endStation);
  for (const side of walls) {
    for (let i = 0; i + 1 < spans.length; i++) {
      const [u, y, r] = spans[i],
        [v, h, k] = spans[i + 1];
      const lo = y + r - crossfall(u, side),
        hi = h + k - crossfall(v, side);
      beam(21, side, 0.25, u, v, lo - 0.0625, hi - 0.0625, 0.5);
      beam(38, side, 0.375, u, v, lo + 0.4375, hi + 0.4375, 0.125);
      for (const a of [0.6875, 0.9375]) beam(38, side, 0.125, u, v, lo + a, hi + a, 0.0625, 254);
      for (let j = 1; j * 0.375 < v - u; j++) {
        const d = u + (3 * j) / 8,
          q = lo + ((hi - lo) * (d - u)) / (v - u);
        beam(38, side, 0.125, d - 0.0625, d + 0.0625, q + 0.5625, q + 0.5625, 0.375, 254);
      }
    }
    for (const [d, h, k] of spans) {
      const foot = h + k - crossfall(d, side);
      beam(21, side, 0.375, d - 0.1875, d + 0.1875, foot - 0.0625, foot - 0.0625, 1.0625);
      beam(38, side, 0.5, d - 0.25, d + 0.25, foot + 1, foot + 1, 0.125);
    }
  }
  return { p, a, indices, finish, surface };
}
let bridge: ReturnType<typeof build> | undefined;

// Both water polygons stop at the edge of the road. Their two long
// vertical closing faces run straight across the channel. Keep the land
// block draw ranges intact and replace just those faces with an opening.
function openChannel(tile: Sections) {
  const { bp, ba, bi, wp, wa, wi } = tile;
  const closing: number[] = [];
  for (let i = 0; i < bi.length; i += 3) {
    const k = bi[i] * 4;
    if (ba[k] !== 21) continue;
    const u = 500 + bp[k] / 16 - x0,
      v = -500 + bp[k + 2] / 16 - z0;
    const d = c * u - s * v,
      l = s * u + c * v;
    if (d < -1.5 || d > 17 || Math.abs(l) < 6 || Math.abs(l) > 7.25) continue;
    for (let j = i + 1; j < i + 3; j++) {
      const o = bi[j] * 4;
      if (Math.abs(c * (bp[o] - bp[k]) - s * (bp[o + 2] - bp[k + 2])) > 15 * 16) {
        closing.push(i);
        break;
      }
    }
  }
  if (closing.length !== 4) return;
  for (const i of closing) bi[i + 1] = bi[i + 2] = bi[i];
  const base = wp.length / 4;
  tile.wp = new Int16Array(wp.length + 16);
  tile.wp.set(wp);
  tile.wa = new Uint8Array(wa.length + 16);
  tile.wa.set(wa, 0);
  let k = wp.length;
  for (const l of [-7.25, 7.375])
    for (const d of [1.75, 14]) {
      const { x, z } = vaartstraatPoint(d, l);
      tile.wp.set([Math.round((x - 500) * 16), l < 0 ? 288 : 287, Math.round((z + 500) * 16), 0], k);
      tile.wa[k] = 37;
      k += 4;
    }
  tile.wi = new wi.constructor(wi.length + 6);
  tile.wi.set(wi);
  tile.wi.set([base, base + 1, base + 2, base + 2, base + 1, base + 3], wi.length);
}
export function vaartstraatTile(tile: Sections) {
  const { sp, sa, si, ssurface } = tile;
  if (!si) return;
  const keep: number[] = [];
  for (let i = 0; i < si.length; i += 3) {
    const k = 4 * si[i];
    if (oldSpan(500 + sp[k] / 16, -500 + sp[k + 2] / 16)) continue;
    keep.push(si[i], si[i + 1], si[i + 2]);
  }
  // Only swap the known three ribbons and their skirts. Do not patch a
  // different crossing if a future city bake changes this footprint.
  if (si.length - keep.length !== 70 * 3) return;
  openChannel(tile);
  const { p, a, indices, finish } = (bridge ??= build());
  const base = sp.length / 4;
  for (const i of indices) keep.push(base + i);
  tile.sp = new Int16Array(sp.length + p.length);
  tile.sp.set(sp);
  tile.sp.set(p, sp.length);
  tile.sa = new Uint8Array(sa.length + a.length);
  tile.sa.set(sa);
  tile.sa.set(a, sa.length);
  tile.si = tile.sp.length / 4 > 65535 ? Uint32Array.from(keep) : Uint16Array.from(keep);
  tile.ssurface = new Uint8Array(base + finish.length);
  if (ssurface) tile.ssurface.set(ssurface);
  tile.ssurface.set(finish, base);
}
export function vaartstraatDeck(points: Float32Array) {
  const { surface } = (bridge ??= build());
  const result = new Float32Array(points.length + surface.length);
  let kept = 0;
  for (let i = 0; i < points.length; i += 9) {
    if (oldSpan(points[i], points[i + 1])) continue;
    for (let j = i; j < Math.min(points.length, i + 9); j++) result[kept++] = points[j];
  }
  if (points.length - kept !== 20 * 9) return points;
  result.set(surface, kept);
  return result.subarray(0, kept + surface.length);
}
