import type { Point, WalkGrid } from './game.ts';
import type { Sections } from './tileCodec.ts';

type Height = (x: number, z: number) => number;

// u follows the upper road north, v crosses it towards Leuven. Each
// lower road is skewed a few degrees from perpendicular.
function crossing(
  x: number,
  z: number,
  angle: number,
  span: number,
  skew: number,
  bias: number,
  grade: (u: number) => number,
  centre: (u: number) => number,
) {
  const s = Math.sin(angle),
    c = Math.cos(angle);
  const point = (u: number, v: number) => ({ x: x + u * s + v * c, z: z - u * c + v * s });
  const local = (px: number, pz: number) => ({ u: (px - x) * s - (pz - z) * c, v: (px - x) * c + (pz - z) * s });
  const axis = (v: number) => skew * v + bias;
  return { x, z, point, local, axis, bearing: -angle, span, centre, grade };
}
// OSM 3680456 and 3680457. The south approach bends toward the east.
const ring = crossing(
  -1203.294,
  -367.584,
  Math.atan2(6.9, 14.45),
  10.75,
  0.066,
  -0.284,
  (u) => 53.94 - 0.028 * u,
  (u) => Math.max(0, (-u - 9) * 0.026),
);
// OSM 15215444 and 15215449 carry the motorway across two carriageways
// of Brusselsesteenweg, with a cycle path outside each.
const motorway = crossing(
  -1895.0859375,
  -614.703125,
  0.4429,
  21.8,
  0.108,
  0.41,
  (u) => 65.04 - 0.029 * u,
  () => 0,
);
type Crossing = ReturnType<typeof crossing>;
export const rennesBearing = ring.bearing,
  rennesPoint = ring.point,
  rennesLocal = ring.local;
export const motorwayPoint = motorway.point,
  motorwayBearing = motorway.bearing,
  motorwayLocal = motorway.local;
const edge = 11.04,
  end = 59;
function crossingAt(x: number, z: number) {
  if (x > -1246 && x < -1161 && z > -433 && z < -303) return ring;
  if (x > -1939 && x < -1851 && z > -680 && z < -549) return motorway;
}
export function nearWestBridge(x: number, z: number) {
  return crossingAt(x, z) !== undefined;
}
export function westBridgeRoof(x: number, z: number) {
  const road = crossingAt(x, z);
  if (!road) return -Infinity;
  const { u, v } = road.local(x, z);
  return Math.abs(u - road.axis(v)) < road.span && Math.abs(v) < edge ? road.grade(u) + 0.85 : -Infinity;
}
export function westBridgeCeiling({ x, y, z }: Point & { y: number }) {
  const roof = westBridgeRoof(x, z);
  return roof !== -Infinity && y > roof - 1.94 && y < roof;
}

// A single skin for rendering, foot contact and tyre contact. The city
// height grid follows the trench under the bridge. Interpolate the deck
// between its banks, blending back below the surveyed surface at each end.
function build(bridge: Crossing, ground: Height, collision: boolean) {
  const { point, span, axis, grade, centre } = bridge;
  const road = bridge === ring ? 31 : 32;
  const width = bridge === ring ? 34 : 38;
  const outside = bridge === ring ? 9.76 : 10.23;
  const inside = bridge === ring ? 1.31 : 0.91;
  const sp: number[] = [],
    sa: number[] = [],
    si: number[] = [],
    ssurface: number[] = [],
    top: number[] = [],
    banks: number[] = [];
  function vertex(u: number, v: number, y: number, mat = 38, across = 128, along = 0) {
    const p = point(u, v);
    sp.push(Math.round((p.x + 1500) * 16), Math.round(y * 16), Math.round((p.z + 500) * 16), Math.round(along * 4));
    sa.push(mat, across, mat === road ? width : 0, mat === road ? 18 : 0);
    ssurface.push(mat === road ? 17 : 0);
  }
  function section(at: number, offset: number) {
    const v = offset + centre(at);
    const u = at + axis(v) * Math.min(1, (end - Math.abs(at)) / 24);
    const { x, z } = point(u, v);
    const mix = Math.max(0, (Math.abs(at) - 33) / (end - 33));
    const y = grade(u) * (1 - mix) + (ground(x, z) - 0.1875) * mix;
    return { u, v, y };
  }
  const inner = bridge === ring ? 17 : 24,
    outer = bridge === ring ? 25 : 27;
  const stops = [-end, -54, -49, -44, -39, -33, -outer, -inner, -span, 0, span, inner, outer, 33, 39, 44, 49, 54, end];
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
        if (!collision) continue;
        const point = [-1500 + sp[4 * k] / 16, -500 + sp[4 * k + 2] / 16, sp[4 * k + 1] / 16];
        top.push(...point);
        if (bank) banks.push(...point);
      }
    }
  }
  // Concrete shoulders, median and two independently marked carriageways.
  ribbon(-edge, edge, 27, -0.0625, 1);
  for (const direction of [1, -1]) ribbon(inside, outside, road, 0, direction);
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
      for (const v of [inside * side, outside * side]) face([a, v, -0.125], [b, v, -0.125], [b, v, 0], [a, v, 0]);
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
// Each original span has a bed, two parapets, a soffit and the road.
// The motorway bed is concrete, so only its road has collision triangles.
const sources = [
  {
    bridge: ring,
    count: 4,
    bed: 27,
    road: 31,
    corners: [
      [-1206.4375, -360.6875],
      [-1200.125, -374.5],
    ],
    decks: [
      [-1206.4375, -360.6875],
      [-1200.125, -374.5],
    ],
  },
  {
    bridge: motorway,
    count: 9,
    bed: 38,
    road: 32,
    corners: [
      [-1906.625, -589.25],
      [-1883.6875, -640.375],
    ],
    decks: [
      [-1906.25, -589.0625],
      [-1884.0625, -640.5625],
    ],
  },
];
export function westBridgeTile(tile: Sections, ground: Height) {
  const { sp, sa, si, ssurface } = tile;
  if (!sp || !si) return;
  const omit = new Uint8Array(sp.length / 4);
  const parts: ReturnType<typeof build>[] = [];
  let vertices = sp.length / 4, indices = 0;
  for (const { bridge, corners, count, bed, road } of sources) {
    const starts = corners.map(([x, z]) => {
      for (let i = 0; i < sp.length; i += 4)
        if (sp[i] / 16 - 1500 === x && sp[i + 2] / 16 - 500 === z && sa[i] === bed && sa[i + 4 * 8 * count] === road)
          return i / 4;
      return -1;
    });
    if (starts.includes(-1)) continue;
    for (const start of starts) omit.fill(1, start, start + count * 10);
    const part = build(bridge, ground, false);
    parts.push(part);
    vertices += part.sp.length / 4;
    indices += part.si.length;
  }
  if (!parts.length) return;

  // The worker has already transferred the original buffers. Keep their
  // numbering and append directly to the final, tightly sized attributes.
  for (let i = 0; i < si.length; i++) if (!omit[si[i]]) indices++;
  const positions = new Int16Array(vertices * 4);
  const attributes = new Uint8Array(vertices * 4);
  const surfaces = new Uint8Array(vertices);
  // 0xffff is the restart index in WebGL 2.
  const triangles = si instanceof Uint32Array || vertices > 65535
    ? new Uint32Array(indices)
    : new Uint16Array(indices);
  positions.set(sp);
  attributes.set(sa);
  if (ssurface) surfaces.set(ssurface);
  let base = sp.length / 4, next = 0;
  for (let i = 0; i < si.length; i++) {
    const k = si[i];
    if (!omit[k]) triangles[next++] = k;
  }
  for (const part of parts) {
    positions.set(part.sp, base * 4);
    attributes.set(part.sa, base * 4);
    surfaces.set(part.ssurface, base);
    for (const index of part.si) triangles[next++] = base + index;
    base += part.sp.length / 4;
  }
  tile.sp = positions;
  tile.sa = attributes;
  tile.ssurface = surfaces;
  tile.si = triangles;
}
export function westBridgeDecks(points: Float32Array, ground: Height, upper?: number[]) {
  for (const { bridge, count, decks, bed } of sources) {
    const length = (count - 1) * 18 * (bed === 27 ? 2 : 1);
    const starts: number[] = [];
    for (let i = 0; i + length <= points.length; i += 18) {
      if (Math.abs(points[i + 6] - bridge.x) > 15) continue;
      if (decks.some(([x, z]) => points[i + 6] === x && points[i + 7] === z)) starts.push(i);
    }
    if (starts.length !== 2) continue;
    const g = build(bridge, ground, true);
    upper?.push(...g.top);
    const [a, b] = starts;
    const result = new Float32Array(points.length - 2 * length + g.banks.length);
    result.set(points.subarray(0, a));
    result.set(points.subarray(a + length, b), a);
    result.set(points.subarray(b + length), b - length);
    result.set(g.banks, points.length - 2 * length);
    points = result;
  }
  return points;
}

// A position on either ramp unambiguously belongs to the deck. Inside
// the overlap keep the side the player came from, even through a U-turn.
// For a fresh location link in the overlap, use the saved bearing.
export class WestBridgeTravel {
  private onDeck?: boolean;
  private edgeDistance = 0;
  private source?: WalkGrid;
  private filtered?: WalkGrid;
  reset() {
    this.onDeck = undefined;
  }
  get upper() {
    return this.onDeck === true;
  }
  // Outside the overlap there is only one possible road. Old links
  // inside it still use the bearing, including links from before the fix.
  level({ x, z }: Point): 'upper' | 'lower' | undefined {
    if (this.onDeck === undefined || westBridgeRoof(x,z) === -Infinity) return;
    return this.onDeck ? 'upper' : 'lower';
  }
  update({ x, z, yaw }: Point & { yaw: number }, level?: 'upper'|'lower') {
    const road = crossingAt(x, z);
    if (!road) return this.reset();
    const { u, v } = road.local(x, z);
    const across = Math.abs(v - road.centre(u));
    if (Math.abs(u) > end + 2 || across > edge + 6) return this.reset();
    this.edgeDistance = across;
    if (across > edge) this.onDeck = false;
    else if (Math.abs(u - road.axis(v)) >= road.span) this.onDeck = true;
    else this.onDeck ??= level ? level === 'upper' : Math.abs(Math.cos(yaw - road.bearing)) > 0.7071;
  }
  permits({ x, z }: Point) {
    const road = crossingAt(x, z);
    if (!road) return true;
    const { u, v } = road.local(x, z);
    const across = Math.abs(v - road.centre(u));
    if (this.upper) return Math.abs(u) > 46 || across < Math.max(edge - 0.62, this.edgeDistance);
    // Allow a saved position close to the concrete to step back out.
    if (this.onDeck === false && across > this.edgeDistance && this.edgeDistance >= edge) return true;
    if (across > edge + 0.36 || Math.abs(u) > 46) return true;
    return Math.abs(u - road.axis(v)) < road.span - 0.43;
  }
  grid(base: WalkGrid) {
    if (this.onDeck === undefined) return base;
    if (this.source !== base) {
      this.source = base;
      const selection: WalkGrid = Object.create(base);
      selection.positionOpen = (p, ignore) => this.permits(p) && base.positionOpen(p, ignore);
      this.filtered = selection;
    }
    return this.filtered!;
  }
}
