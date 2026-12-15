import type { Fixture } from './game.ts';
import { contains } from './polygon.ts';

// The main avenue crosses the east-west gravel path 7.3 m in from
// Brouwersstraat. Local positive depth faces the street.
export const bruul = { x: -360.8125, z: -346.15625, yaw: -Math.atan2(3.3125, 19.375) };
const c = Math.cos(bruul.yaw),
  s = Math.sin(bruul.yaw);
export function bruulPoint(u: number, d: number) {
  return { x: bruul.x + u * c + d * s, z: bruul.z - u * s + d * c };
}
export function bruulRing(...coords: number[]) {
  const ring: number[] = [];
  for (let i = 0; i < coords.length; i += 2) {
    const { x, z } = bruulPoint(coords[i], coords[i + 1]);
    ring.push(x, z);
  }
  return ring;
}
export const bruulGate = bruulPoint(0, 8.5);
export const parkPaths = [
  // The entrance flares onto the sloping kerb. Taper into the existing
  // narrow ribbon beyond the second lamp.
  bruulRing(-0.88, -27, -1.86, -22.3, -1.86, 5.6, -2.14, 7.36, 2.1, 7.89, 1.86, 5.6, 1.86, -22.3, 0.88, -27),
  bruulRing(
    -16.2,
    -2.83,
    -7,
    -1.92,
    -3.15,
    -1.38,
    -1.8,
    -1.59,
    1.83,
    -1.45,
    3.8,
    -0.81,
    10.71,
    -0.08,
    11.96,
    -0.3,
    12.77,
    -1.31,
    13.54,
    -3.4,
    14.68,
    -2.85,
    13.63,
    0.93,
    12.78,
    2.27,
    11.46,
    2.42,
    3.47,
    1.3,
    1.83,
    1.56,
    -1.82,
    1.51,
    -4.76,
    0.66,
    -9.6,
    -0.12,
    -16.2,
    -1.12,
  ),
];
export function bruulPath(x: number, z: number) {
  return Math.abs(x - bruul.x) < 18 && Math.abs(z - bruul.z) < 28 && parkPaths.some((p) => contains(p, x, z));
}
export const bruulLamps = [
  [1.78, -1.42],
  [1.78, -14.41],
];
export function replacesBruulLamp(x: number, z: number) {
  return (x === -359.97 && z === -344.94) || (x === -357.19 && z === -362.23);
}
export const notice = { u: 3.72, d: -1.05 };
export const saplings = [
  [3.89, -7.11],
  [3.96, -15.88],
  [9.42, -6.27],
];
export function bruulFixtures() {
  const obstacles: Fixture[] = [];
  function post(u: number, d: number, radius: number, top: number) {
    obstacles.push({ ...bruulPoint(u, d), radius, parts: [{ radius, bottom: 0, top }] });
  }
  for (const [x, z] of bruulLamps) post(x, z, 0.11, 4.2);
  for (const [x, z] of saplings) post(x, z, 0.075, 3.35);
  for (const offset of [-0.42, 0, 0.42]) post(notice.u + offset, notice.d, 0.16, 2.25);
  return obstacles;
}

// One instance per post, shrub or sapling, each grounded on its own
// triangle as the slope rises towards the playground.
export function bruulSites() {
  const site = (name: string, u: number, d: number, rotation = bruul.yaw) => ({ name, ...bruulPoint(u, d), rotation });
  const sites = [site('Bruulbord', notice.u, notice.d)];
  for (const [u, d] of bruulLamps) sites.push(site('Parklicht', u, d));
  for (const [i, [u, d]] of saplings.entries()) sites.push(site('JongeBoom', u, d, i * 1.72));
  for (let j = 0; j < 7; j++) sites.push(site('Struik', -2.87 - j * 0.76, -2.36 - j * 0.15, 2.4 * j));
  for (let j = 0; j < 4; j++) sites.push(site('Struik', 3.21, -2.03 - j * 0.74, 1.9 * j));
  return sites;
}
