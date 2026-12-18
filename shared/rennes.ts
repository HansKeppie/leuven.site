import type { Point, WalkGrid } from './game.ts';
import type { Sections } from './tileCodec.ts';

// OSM 3680456 and 3680457. Follow the northbound ring in u, east
// towards Brusselsestraat in v. The lower street crosses at a slight skew.
const angle = Math.atan2(6.9, 14.45),
  s = Math.sin(angle),
  c = Math.cos(angle);
export const rennesBearing = -angle;
export function rennesPoint(u: number, v: number) {
  return { x: -1203.294 + u * s + v * c, z: -367.584 - u * c + v * s };
}
export function nearRennes(x: number, z: number) {
  return x > -1246 && x < -1161 && z > -433 && z < -303;
}
export function rennesLocal(x: number, z: number) {
  const u = (x + 1203.294) * s - (z + 367.584) * c;
  const v = (x + 1203.294) * c + (z + 367.584) * s;
  return { u, v };
}
const centre = (u: number) => Math.max(0, (-u - 9) * 0.026);
const span = 10.75;
const edge = 11.04;
const end = 59;
type Height = (x: number, z: number) => number;
function opening(u: number, v: number) {
  return Math.abs(u - 0.066 * v + 0.284) < span;
}
export function rennesRoof(x: number, z: number) {
  if (!nearRennes(x, z)) return -Infinity;
  const { u, v } = rennesLocal(x, z);
  return opening(u, v) && Math.abs(v) < edge ? grade(u) + 0.85 : -Infinity;
}
export function rennesCeiling({ x, y, z }: Point & { y: number }) {
  const roof = rennesRoof(x, z);
  return roof !== -Infinity && y > roof - 1.94 && y < roof;
}
function grade(u: number) {
  return 53.94 - 0.028 * u;
}

// A single skin for rendering, foot contact and tyre contact. The city
// height grid follows the trench under the bridge. Interpolate the ring
// between its banks, blending back below the surveyed surface at each end.
function build(ground: Height) {
  const sp: number[] = [],
    sa: number[] = [],
    si: number[] = [],
    ssurface: number[] = [],
    top: number[] = [],
    banks: number[] = [];
  function vertex(u: number, v: number, y: number, mat = 38, across = 128, along = 0) {
    const p = rennesPoint(u, v);
    sp.push(Math.round((p.x + 1500) * 16), Math.round(y * 16), Math.round((p.z + 500) * 16), Math.round(along * 4));
    sa.push(mat, across, mat === 31 ? 34 : 0, mat === 31 ? 18 : 0);
    ssurface.push(mat === 31 ? 17 : 0);
  }
  function section(at: number, offset: number) {
    const v = offset + centre(at);
    const u = at + (0.066 * v - 0.284) * Math.min(1, (end - Math.abs(at)) / 24);
    const { x, z } = rennesPoint(u, v);
    const mix = Math.max(0, (Math.abs(at) - 33) / (end - 33));
    const y = grade(u) * (1 - mix) + (ground(x, z) - 0.1875) * mix;
    return { u, v, y };
  }
  const stops = [-end, -54, -49, -44, -39, -33, -25, -17, -span, 0, span, 17, 25, 33, 39, 44, 49, 54, end];
  function ribbon(left: number, right: number, mat: number, lift: number, direction: number) {
    const stations = direction === 1 ? stops : [...stops].reverse();
    for (const [i, t] of stations.entries()) {
      for (const [j, lane] of [left, right].entries()) {
        const { u, v, y } = section(t, lane * direction);
        vertex(u, v, y + lift, mat, j * 255, end + t * direction);
      }
      if (!i) continue;
      const base = sp.length / 4 - 4;
      const bank = Math.abs(t) > span || Math.abs(stations[i - 1]) > span;
      for (const d of [1, 3, 0, 0, 3, 2]) {
        const k = base + d;
        si.push(k);
        const point = [-1500 + sp[4 * k] / 16, -500 + sp[4 * k + 2] / 16, sp[4 * k + 1] / 16];
        top.push(...point);
        if (bank) banks.push(...point);
      }
    }
  }
  // Concrete shoulders, median and two independently marked carriageways.
  ribbon(-edge, edge, 27, -0.0625, 1);
  for (const direction of [1, -1]) ribbon(1.31, 9.76, 31, 0, direction);
  function face(a: number[], b: number[], d: number[], e: number[]) {
    const j = sp.length / 4;
    for (const [at, v, h] of [a, b, d, e]) {
      const q = section(at, v);
      vertex(q.u, q.v, q.y + h);
    }
    si.push(j, j + 1, j + 2, j, j + 2, j + 3);
  }
  for (const [i, b] of stops.entries()) {
    if (!i) continue;
    const a = stops[i - 1];
    const over = a >= -span && b <= span;
    const bottom = over ? -0.8125 : -8;
    for (const side of [-1, 1]) {
      const x = edge * side;
      face([a, x, bottom], [b, x, bottom], [b, x, -0.0625], [a, x, -0.0625]);
      for (const v of [1.31 * side, 9.76 * side]) face([a, v, -0.125], [b, v, -0.125], [b, v, 0], [a, v, 0]);
      // Taper the parapets into the open verges before the tie-ins.
      const rail = (t: number) => Math.min(0.8125, (52 - Math.abs(t)) * 0.14);
      if (Math.abs(a) >= 54 && Math.abs(b) >= 54) continue;
      for (const v of [x, x - 0.27 * side]) face([a, v, -0.125], [b, v, -0.125], [b, v, rail(b)], [a, v, rail(a)]);
      face([a, x, rail(a)], [b, x, rail(b)], [b, x - 0.27 * side, rail(b)], [a, x - 0.27 * side, rail(a)]);
    }
    if (over) face([a, -edge, bottom], [b, -edge, bottom], [b, edge, bottom], [a, edge, bottom]);
  }
  for (const t of [-span, span]) face([t, -edge, -8], [t, edge, -8], [t, edge, -0.8125], [t, -edge, -0.8125]);
  return { sp, sa, si, ssurface, top, banks };
}
const corners = [
  [-1206.4375, -360.6875],
  [-1200.125, -374.5],
];
export function rennesTile(tile: Sections, ground: Height) {
  const { sp, sa, si, ssurface } = tile;
  if (!sp || !si) return;
  // Each source span has four stations, two strips and three skirt faces.
  const starts = corners.map(([x, z]) => {
    for (let i = 0; i < sp.length; i += 4)
      if (sp[i] / 16 - 1500 === x && sp[i + 2] / 16 - 500 === z && sa[i] === 27 && sa[i + 4 * 32] === 31) return i / 4;
    return -1;
  });
  if (starts.includes(-1)) return;
  const g = build(ground);
  const base = sp.length / 4;
  tile.sp = Int16Array.from([...sp, ...g.sp]);
  tile.sa = Uint8Array.from([...sa, ...g.sa]);
  tile.ssurface = new Uint8Array(base + g.ssurface.length);
  if (ssurface) tile.ssurface.set(ssurface);
  tile.ssurface.set(g.ssurface, base);
  const keep = Array.from<number>(si).filter((k) => !starts.some((a) => k >= a && k < a + 40));
  tile.si = Uint32Array.from([...keep, ...g.si.map((i) => i + base)]);
}
export function rennesDecks(points: Float32Array, ground: Height, upper?: number[]) {
  // Four stations per ribbon give three pairs of triangles on each
  // pavement and roadway. Copy the other spans without unpacking them.
  const length = 6 * 18;
  const starts: number[] = [];
  for (let i = 0; i + length <= points.length; i += 18) {
    if (points[i + 6] > -1199 || points[i + 6] < -1207) continue;
    if (corners.some(([x, z]) => points[i + 6] === x && points[i + 7] === z)) starts.push(i);
  }
  if (starts.length !== 2) return points;
  const g = build(ground);
  upper?.push(...g.top);
  const [a, b] = starts;
  const result = new Float32Array(points.length - 2 * length + g.banks.length);
  result.set(points.subarray(0, a));
  result.set(points.subarray(a + length, b), a);
  result.set(points.subarray(b + length), b - length);
  result.set(g.banks, points.length - 2 * length);
  return result;
}

// A position on either ramp unambiguously belongs to the ring. Inside
// the overlap keep the side the player came from, even through a U-turn.
// For a fresh location link in the overlap, use the saved bearing.
export class RennesTravel {
  private onRing?: boolean;
  private edgeDistance = 0;
  private source?: WalkGrid;
  private filtered?: WalkGrid;
  reset() {
    this.onRing = undefined;
  }
  get upper() {
    return this.onRing === true;
  }
  update({ x, z, yaw }: Point & { yaw: number }) {
    if (!nearRennes(x, z)) return this.reset();
    const { u, v } = rennesLocal(x, z);
    const across = Math.abs(v - centre(u));
    if (Math.abs(u) > end + 2 || across > edge + 6) return this.reset();
    this.edgeDistance = across;
    if (across > edge) this.onRing = false;
    else if (!opening(u, v)) this.onRing = true;
    else this.onRing ??= Math.abs(Math.cos(yaw - rennesBearing)) > 0.7071;
  }
  permits({ x, z }: Point) {
    if (!nearRennes(x, z)) return true;
    const { u, v } = rennesLocal(x, z);
    const across = Math.abs(v - centre(u));
    if (this.upper) return Math.abs(u) > 46 || across < Math.max(edge - 0.62, this.edgeDistance);
    // Allow a saved position close to the concrete to step back out.
    if (this.onRing === false && across > this.edgeDistance && this.edgeDistance >= edge) return true;
    if (across > edge + 0.36 || Math.abs(u) > 46) return true;
    return Math.abs(u - 0.066 * v + 0.284) < span - 0.43;
  }
  grid(base: WalkGrid) {
    if (this.onRing === undefined) return base;
    if (this.source !== base) {
      this.source = base;
      const selection: WalkGrid = Object.create(base);
      selection.positionOpen = (p, ignore) => this.permits(p) && base.positionOpen(p, ignore);
      this.filtered = selection;
    }
    return this.filtered!;
  }
}
