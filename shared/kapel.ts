import { courtKit } from './courtKit.ts';
import type { Sections } from './tileCodec.ts';

// u crosses the short path from the oval to the river. v follows the five
// enclosures south, starting at the centre of the northernmost court.
export const kapel = { x: -573.64, z: 1198.52, yaw: Math.atan2(2.68, 17.42), base: 22.89 };
const c = Math.cos(kapel.yaw),
  s = Math.sin(kapel.yaw);
export function kapelPoint(u: number, v: number) {
  return { x: kapel.x + u * c - v * s, z: kapel.z + u * s + v * c };
}
export function kapelLocal(x: number, z: number) {
  return { u: (x - kapel.x) * c + (z - kapel.z) * s, v: (z - kapel.z) * c - (x - kapel.x) * s };
}
const row = courtKit(kapelPoint, -kapel.yaw);
export const riverCourts = [-0.45, 10.72, 42.3, 53.42].map((v) => ({ u: 0, v }));
export const centreCourt = { u: 3.26, v: 26.5 };
export const middlePoint = (u: number, v: number) => kapelPoint(centreCourt.u + v, centreCourt.v - u);
const middle = courtKit(middlePoint, Math.PI / 2 - kapel.yaw);
row.padel(riverCourts);
middle.padel([{ u: 0, v: 0 }]);
export const riversidePadel = [...row.sites, ...middle.sites];
export const chapelDetails = [{ ...row.site('Kapel', 0, 0), y: kapel.base }];
// Entrance shrubs on the west wall leave the middle steps clear.
row.line(7.46, 63.31, 7.63, 65.76, 0.66, 2.7);
row.line(7.99, 70.78, 8.16, 73.22, 0.66, 2.7);
export const kapelFixtures = () => [...row.barriers, ...middle.barriers];
export function chapelHeight(x: number, z: number) {
  if (Math.abs(x + 577) > 4 || Math.abs(z - 1267) > 4) return;
  const { u, v } = kapelLocal(x, z);
  const a = u - 8.48,
    b = v - 68.24;
  const side = 0.06945 * a + 0.99759 * b,
    depth = -0.99759 * a + 0.06945 * b;
  if (Math.abs(side) < 2.41 && depth >= 0.2265 && depth < 1.5075)
    return kapel.base + 0.24 - 0.105 * Math.floor((depth - 0.2265) / 0.427);
}
export function riversideSurface(x: number, z: number) {
  if (Math.abs(x + 578) > 25 || Math.abs(z - 1231) > 44) return;
  const { u, v } = kapelLocal(x, z);
  if (u > -13.6 && u < 10.5 && v > -6.1 && v < 59.63) {
    if (
      (Math.abs(u) < 10 && riverCourts.some((court) => Math.abs(v - court.v) < 5)) ||
      (Math.abs(u - centreCourt.u) < 5 && Math.abs(v - centreCourt.v) < 10)
    )
      return 'street';
    return 'path';
  }
  if (u >= -4 && u < 8.5 && Math.abs(v - 68.24) <= 2.65) return 'path';
}
export const riverWalk = [
  [11.6, -7.8],
  [12.15, 10.6],
  [12.54, 32.32],
  [12.28, 53.95],
  [21.33, 61.66],
  [25.13, 65.87],
];

// The baked survey still has a small L-shaped building over the first
// court and a nine-metre extrusion on the low chapel. Only adjust those
// footprints, including the pick heights of their near-layer boxes.
export function chapelShell({ p, a, info }: Sections, cx: number, cz: number) {
  if (!p || !a) return;
  for (let j = 0; j < p.length; j += 4) {
    const shed = a[j] === 0 && a[j + 1] === 35 && (a[j + 2] === 3 || a[j + 2] === 4);
    const chapel = a[j] === 7 && a[j + 1] === 253 && a[j + 2] === 9;
    if (!shed && !chapel) continue;
    const { u, v } = kapelLocal(cx + p[j] / 16, cz + p[j + 2] / 16);
    if (shed ? u < -9 || u > 2.5 || v < -6.5 || v > 13 : u < 8 || u > 20 || v < 61 || v > 74) continue;
    if (p[j + 1] > 360) {
      p[j + 1] = shed ? 348 : 418;
      p[j + 3] = shed ? 0 : 26;
    }
    a[j] = 0;
    a[j + 2] = shed ? 0 : 3;
  }
  if (info)
    for (let j = 0; j < info.length; j += 7) {
      if (info[j] === -304 && info[j + 1] === 909 && info[j + 5] === 127) info[j + 5] = 107;
      if (info[j] === -330 && info[j + 1] === 1158 && info[j + 5] === 106) {
        info[j + 4] = 84;
        info[j + 5] = 87;
      }
    }
}
