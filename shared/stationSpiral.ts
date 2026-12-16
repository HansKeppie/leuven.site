import type { Point } from './game.ts';
import type { Sections } from './tileCodec.ts';

// The west end is one continuous path. The old bake treats the turns,
// stairs and bridge as independent arches. Identify the six path strips
// by their packed first left edge, never by file offset.
const strips = [
  [1044.875, -85.8125, 4],
  [1055.5, -87.8125, 6],
  [1040.625, -103.5625, 8],
  [1060.75, -90.75, 4],
  [1086.9375, -119.5, 10],
  [1091, -120.625, 2],
];
const start = (x: number, z: number) => strips.find(([a, b]) => a === x && b === z)?.[2];
export function removeSpiralDecks(points: Float32Array) {
  let write = 0;
  for (let i = 0; i + 17 < points.length; ) {
    const n = start(points[i + 6], points[i + 7]);
    if (n) i += (n - 1) * 18;
    else if (points[i] === 1097.3125 && points[i + 1] === -124.6875) i += 18;
    else {
      if (i !== write) points.copyWithin(write, i, i + 18);
      i += 18;
      write += 18;
    }
  }
  return points.subarray(0, write);
}

export function removeSpiralTile({ sp, sa, si }: Sections) {
  const remove = new Set<number>();
  for (let i = 0; i < sp.length / 4; i++) {
    if (remove.has(i) || sa[4 * i] !== 28 || sa[4 * i + 1] !== 0) continue;
    const n = start(1500 + sp[4 * i] / 16, -500 + sp[4 * i + 2] / 16);
    if (!n) continue;
    // The last pair of the through span shares the short connector's
    // endpoint. Remove only that pair from each of its five ribbons.
    if (n === 2 && sp[4 * i - 8] / 16 + 1500 === 1097.875) {
      for (let j = 0; j < 5; j++) {
        remove.add(i - 20 * j);
        remove.add(i - 20 * j + 1);
      }
    } else for (let j = i - 8 * n; j < i + 2 * n; j++) remove.add(j);
  }
  let write = 0;
  for (let i = 0; i < si.length; i += 3) {
    if (remove.has(si[i]) || remove.has(si[i + 1]) || remove.has(si[i + 2])) continue;
    si[write++] = si[i];
    si[write++] = si[i + 1];
    si[write++] = si[i + 2];
  }
  return si.subarray(0, write);
}

type Section = Point & { y: number; s: number; nx: number; nz: number; width: number };
function build() {
  const line: Section[] = [];
  const radius = 6.15,
    straight = 14.8,
    angle = 0.255;
  const u = Math.sin(angle),
    v = Math.cos(angle);
  const length = 5 + straight * 4 + Math.PI * radius * 3.5;
  function add(x: number, z: number, y: number, width = 1.65) {
    const last = line.at(-1);
    const s = last ? last.s + Math.hypot(x - last.x, z - last.z) : 0;
    line.push({ x, z, y, s, width, nx: 0, nz: 0 });
  }
  // Two parallel tangents joined by half circles. The mouth is just
  // north of the first tangent, beside the station square light poles.
  function oval(along: number, across: number, run: number) {
    add(1044.48 + u * along + v * across, -109.3 + v * along - u * across, 29.6 + (7.11 * run) / length);
  }
  let d = 0;
  for (let turn = 0; turn < 4; turn++) {
    const side = turn % 2 ? -1 : 1,
      start = turn === 0 ? -5 : side === 1 ? 0 : straight;
    const run = turn === 0 ? straight + 5 : straight;
    const steps = Math.ceil(run * 2);
    for (let i = 0; i < steps; i++) oval(start + (side * run * i) / steps, side * radius, d + (run * i) / steps);
    d += run;
    const end = turn === 3 ? 20 : 40;
    for (let i = 0; i < end; i++) {
      const t = (i * Math.PI) / 40;
      oval(start + side * (run + radius * Math.sin(t)), side * radius * Math.cos(t), d + radius * t);
    }
    d += (radius * end * Math.PI) / 40;
  }
  oval(-radius, 0, length);
  // Follow the north face of the station building, then ease onto the
  // existing bridge edge at (1097.59375,-123.53125).
  const a = line.at(-1)!;
  for (let i = 1; i <= 112; i++) {
    const t = i / 112,
      f = 1 - t;
    const bend = (p: number, q: number, r: number, s: number) =>
      f ** 3 * p + 3 * t * f * f * q + 3 * t * t * f * r + t ** 3 * s;
    const ease = Math.max(0, (t - 0.73) / 0.27);
    add(
      bend(a.x, 1063, 1085, 1097.59375),
      bend(a.z, a.z - 5.22, -130.2, -123.53125),
      a.y + (38.125 - a.y) * t,
      1.65 - 0.46 * ease,
    );
  }
  const join = line.length - 1;
  // Continue guiding the rider between the edges of the narrow track
  // crossing until it lands beside the path on the east bank.
  for (const [x, z, y] of [
    [1104.53125, -125.1875, 38.8125],
    [1111.46875, -126.84375, 39.3125],
    [1118.40625, -128.5, 39.5625],
    [1125.28125, -130.15625, 39.5625],
    [1132.21875, -131.8125, 39.1875],
    [1139.15625, -133.46875, 37.65625],
    [1146.09375, -135.125, 34],
    [1153.03125, -136.6875, 30.79],
    // Clear the last blocked railway cell with both tyres before handing
    // motion back to the ground grid.
    [1156.03, -137.4, 30.84],
  ])
    add(x, z, y, 1.19);
  line.forEach((p, i) => {
    const b = line[Math.max(i - 1, 0)],
      c = line[Math.min(i + 1, line.length - 1)];
    const l = Math.hypot(c.x - b.x, c.z - b.z);
    p.nx = (c.z - b.z) / l;
    p.nz = (b.x - c.x) / l;
  });
  line[join].nx = -0.28125 / 1.19;
  line[join].nz = -1.15625 / 1.19;
  return { line, join };
}
export const { line: spiral, join: spiralJoin } = build();

export function spiralProjection(p: Point, near: number) {
  let best = Infinity,
    at = near,
    y = 0,
    side = 0,
    width = 0,
    x = 0,
    z = 0;
  for (let i = 1; i < spiral.length; i++) {
    const a = spiral[i - 1],
      b = spiral[i];
    if (a.s > near + 7) break;
    if (b.s < near - 7) continue;
    const l = b.s - a.s,
      dx = (b.x - a.x) / l,
      dz = (b.z - a.z) / l;
    const t = Math.max(0, Math.min(l, (p.x - a.x) * dx + (p.z - a.z) * dz));
    const u = a.x + t * dx,
      v = a.z + t * dz,
      d = (p.x - u) ** 2 + (p.z - v) ** 2;
    if (d >= best) continue;
    best = d;
    at = a.s + t;
    x = u;
    z = v;
    y = a.y + ((b.y - a.y) * t) / l;
    side = (p.x - u) * dz - (p.z - v) * dx;
    width = a.width + ((b.width - a.width) * t) / l;
  }
  return { x, z, at, y, side, width, distance: Math.sqrt(best) };
}

// A single heightfield cannot distinguish the two laps or the square
// below them. Only enter via a landing and stay on the current turn.
export class SpiralTravel {
  at?: number;
  update(p: Point) {
    const end = spiral.at(-1)!;
    if (this.at === undefined) {
      if (Math.abs(p.x - 1050) < 3 && Math.abs(p.z + 115) < 5) this.at = 0;
      else if (Math.abs(p.x - end.x) < 4 && Math.abs(p.z - end.z) < 3) this.at = end.s;
      else return;
      const q = spiralProjection(p, this.at);
      if (q.distance > q.width - 0.22 || Math.abs(q.at - this.at) > 2.4) {
        this.at = undefined;
        return;
      }
    }
    const q = spiralProjection(p, this.at);
    if (q.at <= 0.001 || q.at >= end.s - 0.001 || q.distance > 3) {
      this.at = undefined;
      return;
    }
    this.at = q.at;
    const limit = q.width - 0.43;
    if (q.distance > limit) {
      p.x = q.x + ((p.x - q.x) * limit) / q.distance;
      p.z = q.z + ((p.z - q.z) * limit) / q.distance;
    }
  }
  contains(p: Point) {
    if (this.at === undefined) return false;
    const q = spiralProjection(p, this.at);
    return q.distance < q.width - 0.12;
  }
  height(x: number, z: number) {
    if (this.at === undefined) return;
    const q = spiralProjection({ x, z }, this.at);
    if (q.distance < q.width + 0.6) return q.y;
  }
}

// Give the handlebars (or a walker holding forward) the turn of the
// pavement. A deliberate turn across the track always overrides this.
export function spiralHeading(p: Point, at: number, yaw: number, dt: number) {
  const target = (s: number) => {
    const i = spiral.findIndex((q) => q.s >= s);
    if (i === -1) return spiral.at(-1)!;
    if (i === 0) return spiral[0];
    const a = spiral[i - 1],
      b = spiral[i],
      t = (s - a.s) / (b.s - a.s);
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
  };
  const a = target(at - 1),
    b = target(at + 1);
  const alignment = Math.cos(yaw - Math.atan2(a.x - b.x, a.z - b.z));
  if (Math.abs(alignment) < 0.76) return yaw;
  if (at < 1.5 || at > spiral.at(-1)!.s - 1.5) return yaw;
  const aim = target(at + Math.sign(alignment) * 2.25);
  const delta = Math.atan2(p.x - aim.x, p.z - aim.z) - yaw;
  return yaw + Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 7));
}
