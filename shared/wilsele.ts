import { SurfaceTriangles } from './streetGround.ts';
import type { Sections } from './tileCodec.ts';

// Aarschotsesteenweg by Pleinstraat. The road in g/1_3 crosses a cut
// in the land. Preserve the avenue over that short gap as a raised
// structure, keeping the channel and the banks underneath intact.
// Left and right edges in metres from the packed road cross sections.
export const wilseleRoad = [
  [1053.0625, -3806.8125, 1061, -3804.0625],
  [1059.8125, -3826.25, 1067.75, -3823.4375],
  [1063.8125, -3837.4375, 1071.75, -3834.5625],
  [1064.875, -3840.25, 1072.75, -3837.4375],
  [1070.375, -3855.4375, 1078.25, -3852.5625],
];
function station(start: number, along: number) {
  return wilseleRoad[start].map((x, i) => Math.round((x + along * (wilseleRoad[start + 1][i] - x)) * 16) / 16);
}

// The shallow crown clears the higher bank. Bury both toes below the
// existing paving so the rendered top and the walking surface meet.
const profile = [
  [...station(0, 0.625), 16.0625],
  [...wilseleRoad[1], 16.3125],
  [...wilseleRoad[2], 16.375],
  [...wilseleRoad[3], 16.375],
  [...station(3, 0.6875), 16.375],
  [...wilseleRoad[4], 16.0625],
];
const vertices: number[] = [], attributes: number[] = [], indices: number[] = [], finish: number[] = [];
const surface: number[] = [];
let length = 0;
for (const [i, [x, z, u, v, y]] of profile.entries()) {
  if (i) length += Math.hypot(x - profile[i - 1][0], z - profile[i - 1][1]);
  for (const [a, b, side] of [[x, z, 0], [u, v, 255]]) {
    vertices.push((a - 1500) * 16, y * 16, (b + 3500) * 16, Math.round(length * 4));
    attributes.push(31, side, 34, 2);
    finish.push(17);
  }
  if (!i) continue;
  const j = (i - 1) * 2;
  // Same diagonal as the source road. Leave its existing lane markers
  // as the single source of moving traffic on this section.
  for (const k of [j, j + 1, j + 3, j, j + 3, j + 2]) {
    indices.push(k);
    const p = k * 4;
    surface.push(1500 + vertices[p] / 16, -3500 + vertices[p + 2] / 16, vertices[p + 1] / 16);
  }
}
// Six packed steps of thickness under the roadway. Separate faces keep
// the asphalt and its edge material distinct.
function panel(corners: number[][]) {
  const k = vertices.length / 4;
  for (const [i, drop] of corners) {
    vertices.push(vertices[4 * i], vertices[4 * i + 1] - drop, vertices[4 * i + 2], 0);
    attributes.push(38, 128, 0, 0);
    finish.push(0);
  }
  indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
}
for (let k = 0; k < (profile.length - 1) * 2; k += 2) {
  panel([[k, 0], [k + 2, 0], [k + 2, 6], [k, 6]]);
  panel([[k + 3, 0], [k + 1, 0], [k + 1, 6], [k + 3, 6]]);
  panel([[k, 6], [k + 2, 6], [k + 3, 6], [k + 1, 6]]);
}
const deck = new SurfaceTriangles(Float32Array.from(surface));

export function wilselePath({ x, z }: { x: number; z: number }) {
  if (Math.abs(x - 1068) >= 12 || Math.abs(z + 3836) >= 21) return false;
  // Leave room for both feet at either edge.
  return deck.elevation(x + 0.375, z + 0.125) !== undefined &&
    deck.elevation(x - 0.375, z - 0.125) !== undefined;
}
export function wilseleDeck(original: Float32Array) {
  const result = new Float32Array(original.length + surface.length);
  result.set(original);
  result.set(surface, original.length);
  return result;
}
export function wilseleTile(tile: Sections) {
  const { sp, sa, si, ssurface } = tile;
  const base = sp.length / 4;
  tile.sp = Int16Array.from([...sp, ...vertices]);
  tile.sa = Uint8Array.from([...sa, ...attributes]);
  tile.si = Uint16Array.from([...si, ...indices.map((i) => i + base)]);
  tile.ssurface = new Uint8Array(base + finish.length);
  if (ssurface) tile.ssurface.set(ssurface);
  tile.ssurface.set(finish, base);
}
