import { courtKit } from './courtKit.ts';
import type { Site } from './livingCity.ts';

// The corner nearest the oval is the origin. Positive u runs along the
// front towards the rugby field, positive v out towards the forecourt.
export const denayer = { x: -691.13, z: 1362.37, yaw: Math.atan2(34.26, -33.82), base: 23 };
const c = Math.cos(denayer.yaw),
  s = Math.sin(denayer.yaw);
export function denayerPoint(u: number, v: number) {
  return { x: denayer.x + c * u - s * v, z: denayer.z + s * u + c * v };
}
function local(x: number, z: number) {
  return { u: (x - denayer.x) * c + (z - denayer.z) * s, v: (z - denayer.z) * c - (x - denayer.x) * s };
}
export function forecourt(x: number, z: number) {
  if (Math.abs(x + 723) > 42 || Math.abs(z - 1382) > 39) return false;
  const { u, v } = local(x, z);
  return (
    (u >= -5.3 && u <= 14 && v >= 0 && v <= Math.min(18.5, 1.21 * u + 10.2)) ||
    (u >= 13.9 && u <= 75.2 && v >= 11.5 && v <= (u < 25 ? 18.5 : 21.8))
  );
}
// Both entrances have level landings. Set absolute heights so the treads
// stay flat as the terrain slopes away from the building.
export function denayerHeight(x: number, z: number) {
  if (Math.abs(x + 715) > 22 || Math.abs(z - 1373) > 20) return;
  const { u, v } = local(x, z);
  if (u >= 3 && u <= 11.35 && v >= 0 && v <= 11.2) {
    if (v <= 4) return denayer.base + 0.6;
    if (u >= 9.45) return denayer.base + 0.6 - ((v - 4) * 0.64) / 7.2;
    if (v < 5.2) return denayer.base + 0.15 * Math.ceil((5.2 - v) / 0.4);
  }
  if (u >= 39.75 && u <= 46.25 && v >= 11.6 && v < 14) return denayer.base + (v < 13.6 ? 0.38 : 0.23);
}
const { site, sites, line, barriers } = courtKit(denayerPoint, -denayer.yaw);
line(1.74, 1.87, 1.74, 3.03, 0.65, 2.1);
line(12.27, 4.93, 12.27, 10.07, 0.65, 3.65);
line(3, 0.2, 3, 5.2, 0.094, 1.03);
line(11.35, 0.2, 11.35, 11.2, 0.061, 1.03);
line(9.45, 3.98, 9.45, 11.2, 0.061, 1.03);
for (const x of [39.75, 46.25]) line(x, 11.76, x, 14, 0.061, 1.04);
export const denayerBikes: Site[] = [];
for (const start of [27.9, 49.8, 62.4]) {
  for (let i = 0; i < 3; i++) {
    const p = denayerPoint(start + 3.45 * i, 19.65);
    denayerBikes.push(['rack', p.x, p.z, -denayer.yaw + Math.PI / 2, 1795 + Math.round(start * 100) + i]);
  }
  sites.push(site('Haag', start + 3.45, 21.28));
  line(start - 1, 21.28, start + 7.9, 21.28, 0.37, 1.22);
}
export const denayerDetails = [{ ...site('Sporthal', 0, 0), y: denayer.base }, ...sites];
export const denayerFixtures = () => barriers;
export const denayerWalk = [
  [-27.86, 3.56],
  [-3.99, 3.14],
  [0, 9.5],
  [6.9, 16.75],
  [26, 16.75],
  [43, 16.75],
  [73, 16.75],
  [74.28, 29.29],
  [78.22, 29.09],
  [92.37, 8.79],
];
