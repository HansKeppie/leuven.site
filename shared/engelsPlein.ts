import supports from './engelsPiers.json' with { type: 'json' };
import type { Fixture, Point } from './game.ts';
import type { Sections } from './tileCodec.ts';

export { supports };

// GRB KNW 6878 and 78095 either side of the road. u follows the
// Lüdenscheidsingel towards the canal. v points towards Victor Broosplein.
export const engelsAngle = Math.atan2(16.16, 29.46);
const c = Math.cos(engelsAngle),
  s = Math.sin(engelsAngle);
export function engelsPoint(u: number, v: number) {
  return { x: 241.065 + c * u - s * v, z: -976.82 + s * u + c * v };
}
export function engelsLocal(x: number, z: number) {
  return { u: c * (x - 241.065) + s * (z + 976.82), v: c * (z + 976.82) - s * (x - 241.065) };
}
// Heights sampled on the one-metre DHMV II surface raster at the
// successive pairs of columns. Keep the two existing road approaches.
export const viaductGrade = (u: number) => 32.94 - 0.028 * u;
const fit = (u: number) => Math.max(0, Math.min(1, (u + 224) / 76, (238 - u) / 90));
export function engelsFixtures(): Fixture[] {
  const fixtures: Fixture[] = [];
  for (const [u, v] of supports) {
    const paired = Math.abs(v) > 4;
    for (const offset of [-1, 0, 1]) {
      const p = engelsPoint(paired ? u + 0.65 * offset : u, paired ? v : v + 1.23 * offset);
      const radius = paired ? 0.835 : 1.04;
      fixtures.push({ ...p, radius, parts: [{ radius, bottom: 0, top: viaductGrade(u) - 20 }] });
    }
  }
  return fixtures;
}
export function nearEngels(x: number, z: number) {
  return x > 26 && x < 469 && z > -1116 && z < -837;
}
// The temporary scaffold placements came from the elevated road and
// would otherwise occupy the grass and paving below it.
export function engelsObstruction(kind: string, x: number, z: number) {
  if ((kind !== 'works' && kind !== 'seat') || !nearEngels(x, z)) return false;
  const { u, v } = engelsLocal(x, z);
  if (kind === 'seat') return supports.some(([a, b]) => Math.abs(u - a) < 2.1 && Math.abs(v - b) < 1.9);
  return Math.abs(u) < 140 && Math.abs(v) < 24;
}
export function onEngelsDeck({ x, z }: Point) {
  if (!nearEngels(x, z)) return false;
  const { u, v } = engelsLocal(x, z);
  return u >= -165 && u <= 165 && Math.abs(v) < 12.4;
}
export function engelsCeiling(p: Point & { y: number }) {
  if (!onEngelsDeck(p)) return false;
  return p.y > viaductGrade(engelsLocal(p.x, p.z).u) - 4.5;
}
export function engelsRoof(x: number, z: number) {
  if (!nearEngels(x, z)) return -Infinity;
  const { u, v } = engelsLocal(x, z);
  return Math.abs(v) <= 12.6 && u >= -165 && u <= 165 ? viaductGrade(u) + 0.75 : -Infinity;
}

// Identify the three source ribbons by the first pavement and lane
// corners. The eastbound carriageway has a joint over the canal.
const ribbons = [
  { x: -5.4375, z: -1093.375, roadX: -5.6875, roadZ: -1092.1875, n: 56, side: 1 },
  { x: 383.5625, z: -902.375, roadX: 383, roadZ: -901.3125, n: 12, side: 1 },
  { x: 456.9375, z: -857.3125, roadX: 457.5, roadZ: -858.375, n: 66, side: -1 },
];
const pack = (n: number) => Math.round(n * 16) / 16;
function fitted(x: number, z: number, y: number, offset: number, side: number, outside: boolean, lane: boolean) {
  const { u, v } = engelsLocal(x, z),
    f = fit(u);
  const target = side * (outside ? (lane ? 11.02 : 12.18) : lane ? 1.18 : 0.14);
  const dv = (target - v) * f;
  return [pack(x - s * dv), pack(z + c * dv), pack(y + f * (viaductGrade(u) + offset - y))];
}
export function engelsTile(tile: Sections) {
  const { sp: original, sa } = tile;
  if (!original) return;
  const sp = (tile.sp = original.slice());
  for (let k = 0; k < sp.length; k += 4) {
    if (sa[k] !== 27 || sa[k + 1] !== 0 || sp[k + 3]) continue;
    const row = ribbons.find((r) => r.x === 500 + sp[k] / 16 && r.z === -500 + sp[k + 2] / 16);
    if (!row) continue;
    const { n, side, roadX, roadZ } = row;
    const road = k + 32 * n;
    if (500 + sp[road] / 16 !== roadX || -500 + sp[road + 2] / 16 !== roadZ) continue;
    // The top strip, two parapets, underside and road have the same
    // station count. Carry the original slab depth around both edges.
    for (let strip = 0; strip < 5; strip++)
      for (let j = 0; j < 2 * n; j++) {
        const i = k + 4 * (strip * 2 * n + j);
        const outside = strip === 2 || (strip !== 1 && j % 2 === 1);
        const offset = strip === 4 ? 0 : strip === 0 ? -0.125 : strip === 3 || j % 2 ? -1.3125 : 0.625;
        const [x, z, y] = fitted(
          500 + sp[i] / 16,
          -500 + sp[i + 2] / 16,
          sp[i + 1] / 16,
          offset,
          side,
          outside,
          strip === 4,
        );
        sp[i] = (x - 500) * 16;
        sp[i + 1] = y * 16;
        sp[i + 2] = (z + 500) * 16;
      }
  }
  return original;
}
// Match every visible top triangle in the independent collision file.
// The order per pair is B,D,A, A,D,C.
export function engelsDecks(points: Float32Array, ground: (x: number, z: number) => number, upper?: number[]) {
  for (let k = 0; k + 17 < points.length; k += 18) {
    if (points[k + 7] > -840 || points[k + 7] < -1100) continue;
    const r = ribbons.find((q) => q.x === points[k + 6] && q.z === points[k + 7]);
    if (!r) continue;
    const size = (r.n - 1) * 18;
    if (points[k + size + 6] !== r.roadX || points[k + size + 7] !== r.roadZ) continue;
    for (let j = 0; j < 2 * size; j += 3) {
      const i = k + j,
        lane = j >= size;
      const outside = j % 18 < 6 || j % 18 === 12;
      const [x, z, y] = fitted(points[i], points[i + 1], points[i + 2], lane ? 0 : -0.125, r.side, outside, lane);
      upper?.push(x, z, y);
      // The ramps still join both levels. Bury only the ring-road faces
      // on the walking grid, leaving the neighbouring canal bridge intact.
      const { u } = engelsLocal(x, z);
      const mix = Math.max(0, Math.min(1, (u + 218) / 26, (238 - u) / 23));
      points[i] = x;
      points[i + 1] = z;
      points[i + 2] = y + mix * Math.min(0, ground(x, z) - y - 4);
    }
    k += size * 2 - 18;
  }
  return points;
}
