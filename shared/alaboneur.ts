import { replaceBuildings } from './replaceBuildings.ts';
import type { Sections } from './tileCodec.ts';

// The corner building has a distinct one-storey wing towards the library.
// Local +u is along Hooverplein towards Tiensestraat, +d into the building.
type Corner = [number, number];
const left: Corner = [406.9375, 318.1875], right: Corner = [394.375, 337.4375];
const backLeft: Corner = [415.75, 323.9375], backRight: Corner = [402.5625, 343.3125];
const backJoin: Corner = [408.3125, 334.25];
const w = Math.hypot(right[0] - left[0], right[1] - left[1]);
const c = (right[0] - left[0]) / w, s = (left[1] - right[1]) / w;
const join = c * (backJoin[0] - left[0]) - s * (backJoin[1] - left[1]);
const point = (u: number, d: number): Corner => [left[0] + c * u - s * d, left[1] - s * u - c * d];

export const alaboneur = {
  x: (left[0] + right[0]) / 2,
  z: (left[1] + right[1]) / 2,
  width: w,
  yaw: Math.atan2(s, c),
  eave: 50.8125,
};

// Both versions of this parcel bake the two buildings as one. In the
// detailed tile this leaves a diagonal wall rising eight metres across
// the café. Only replace the recorded footprint and seed in tile 0,-1.
export function alaboneurRoof(tile: Sections) {
  const { p, a, i } = tile;
  if (!p || !a || !i) return;
  const original: Corner[] = [left, right, backLeft, backRight, backJoin];
  const simplified: Corner[] = [left, [394.125, 337.75], backLeft, [402.875, 343.5625]];
  const old = new Uint8Array(p.length / 4);
  const corners = new Set<number>();
  for (let j = 0; j < p.length; j += 4) {
    if (a[j + 1] !== 114 || (a[j + 2] !== 11 && a[j + 2] !== 13)) continue;
    const ring = a[j + 2] === 11 ? simplified : original;
    const n = ring.findIndex(([x, z]) => p[j] === (x - 500) * 16 && p[j + 2] === (z - 500) * 16);
    if (n < 0) continue;
    if (p[j + 1] === 35 * 16) corners.add(n);
    old[j / 4] = 1;
  }
  if (![0, 1, 2, 3].every(n => corners.has(n))) return;
  // The detailed ring is simplified by correctSurveyedRoofs before we
  // see it. Ignore any other triangulation instead of cutting a partial hole.
  let present = false;
  for (let j = 0; j < i.length; j += 3) {
    const marked = old[i[j]] + old[i[j + 1]] + old[i[j + 2]];
    if (marked === 3) present = true;
    else if (marked) return;
  }
  if (!present) return;
  const positions: number[] = [], attrs: number[] = [], indices: number[] = [];
  function face(roof: boolean, ...points: [Corner, number][]) {
    const start = (p.length + positions.length) / 4;
    for (const [[x, z], h] of points) {
      positions.push(Math.round(16 * (x - 500)), Math.round(16 * h), Math.round(16 * (z - 500)), Math.round(8 * (h - 38)));
      attrs.push(2, roof ? 105 : 115, 13, roof ? 32 : 0);
    }
    for (let j = 2; j < points.length; j++) indices.push(start, start + j - 1, start + j);
  }
  function walls(ring: Corner[], h: number) {
    for (let j = 0; j < ring.length; j++) {
      const a = ring[j], b = ring[(j + 1) % ring.length];
      face(false, [a, 35], [b, 35], [b, h], [a, h]);
    }
  }
  const seam = point(join, 0), eave = 42.75, ridge = 47.25;
  const ridgeLeft = point(0, 5.13), ridgeRight = point(join, 5.13);
  walls([left, seam, backJoin, backLeft], eave);
  face(true, [left, eave], [seam, eave], [ridgeRight, ridge], [ridgeLeft, ridge]);
  face(true, [ridgeLeft, ridge], [ridgeRight, ridge], [backJoin, eave], [backLeft, eave]);
  face(false, [backLeft, eave], [left, eave], [ridgeLeft, ridge]);
  const top = alaboneur.eave;
  walls([seam, right, backRight, backJoin], top);
  face(true, [seam, top], [right, top], [backRight, 51], [backJoin, 51]);
  replaceBuildings(tile, old, positions, attrs, indices);
}
