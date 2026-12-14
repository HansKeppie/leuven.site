import { courtKit } from './courtKit.ts';
import type { Sections } from './tileCodec.ts';

// Indoor Atletiekhal. Origin at the return in the south wall. Local u
// follows the long facade towards the track. v points to the Arena.
export const hall = { x: -782.75, z: 1284.79, yaw: 0.64432798 };
const c = Math.cos(hall.yaw),
  s = Math.sin(hall.yaw);
export function hallPoint(u: number, v: number) {
  return { x: hall.x + u * c - v * s, z: hall.z + u * s + v * c };
}
export function hallLocal(x: number, z: number) {
  return { u: (x - hall.x) * c + (z - hall.z) * s, v: (z - hall.z) * c - (x - hall.x) * s };
}
export const theatre = { u: -45.15, v: 26.8, inner: 15.4, outer: 20.9, start: -2.99, angle: 0.12, count: 32 };
export function seatArc(theta: number, r: number) {
  return { u: theatre.u + r * Math.cos(theta), v: theatre.v + r * Math.sin(theta) };
}
const { site, sites, line, barriers } = courtKit(hallPoint, -hall.yaw);
const front = [{ ...site('Atletiekhal', 0, 0), y: 23 }];
for (let i = 0; i < theatre.count; i++) {
  const a = theatre.start + theatre.angle * (i + 0.5);
  const p = seatArc(a, 18.15);
  sites.push(site('Zitboog', p.u, p.v, Math.PI / 2 - a));
}
for (const r of [theatre.inner + 0.11, theatre.outer - 0.18]) {
  for (let i = 0; i < theatre.count; i++) {
    const a = theatre.start + theatre.angle * i;
    const p = seatArc(a, r),
      q = seatArc(a + theatre.angle, r);
    line(p.u, p.v, q.u, q.v, 0.13, r < 16 ? 0.36 : 2.28);
  }
}
for (const a of [theatre.start, theatre.start + theatre.count * theatre.angle]) {
  const p = seatArc(a, theatre.inner),
    q = seatArc(a, theatre.outer);
  line(p.u, p.v, q.u, q.v, 0.15, 1.52);
}
for (const a of [-2.46, -1.36, -0.28]) {
  const { u, v } = seatArc(a, 21.32);
  sites.push(site('Theaterlicht', u, v, Math.PI * 1.5 - a));
  line(u - 0.04, v, u + 0.04, v, 0.093, 8.35);
}
// The entrance turns the corner under the deep projecting canopy.
line(35.64, -18.95, 35.64, -3.18, 0.54, 0.73);
line(34.85, 1.42, 35.64, 1.42, 0.84, 2.77);
// The lane turns through the gap between the projecting timber screen
// and the corner of the fence. Use the actual face of the fins here.
line(-50.89, -16.22, 0.68, -16.22, 0.072, 8.7);
line(0.68, -16.22, 0.68, -21.59, 0.072, 8.7);
line(0.68, -21.59, 34.8, -21.59, 0.072, 8.7);
const courts = courtKit(hallPoint, -hall.yaw);
export const courtBounds = { west: -36.83, east: -1.64, north: -55.26, south: -18.66 };
const { panels } = courts;
const { west, east, north, south } = courtBounds;
const tennisV = (north + south) / 2;
export const hallTennis = [west + (east - west) / 4, east - (east - west) / 4].map((u) => ({ u, v: tennisV }));
for (const u of [west, east, 18.18]) panels('Gaas', u, north, u, u > 0 ? -25 : south);
panels('Gaas', west, north, 18.18, north);
panels('Gaas', east, -25, 7, -25);
panels('Gaas', 9.4, -25, 18.18, -25);
for (const { u, v } of hallTennis) {
  const half = (east - west) / 4;
  panels('Gaas', u - half, south, u - 1.11, south);
  panels('Gaas', u + 1.11, south, u + half, south);
  courts.sites.push(site('Tennisnet', u, v));
  line(u - 6.25, v, u + 6.25, v, 0.079, 1.08);
}
export const hallPark = courts.sites;
export const hallDetails = [...front, ...sites];
export const hallFixtures = () => [...barriers, ...courts.barriers];
export const passageWalk = [
  [43, -23.14],
  [20, -23.14],
  [-0.42, -23.14],
  [-0.42, -17.18],
  [-18, -17.18],
  [-41, -17.18],
  [-54, -17.18],
];
export function hallGround(x: number, z: number) {
  if (Math.abs(x + 785) > 86 || Math.abs(z - 1270) > 83) return;
  const { u, v } = hallLocal(x, z);
  if (u > west && u < 18.18 && v >= north && v < (u < east ? south : -25)) return 'street';
  if (
    (u > -54 && u < 0.91 && v > south && v < -15.68) ||
    (u > east && u < 37.73 && v > -25 && v < -21.1) ||
    (u > east && u < 1.04 && v > -25 && v < south) ||
    (u > 34.6 && u < 40 && v >= -21.1 && v < 5.4) ||
    (u > -18 && u < 40 && v >= 3.44 && v <= 8.4)
  )
    return 'path';
  if (Math.hypot(u - theatre.u, v - theatre.v) < theatre.inner) return 'grass';
}

// The base mesh gives the outdoor stands four storeys. Sink that shell
// below the lawn. Keep a solid hall inside the timber facade and align
// the two pick boxes with the corrected profile at all settings.
export function indoorShell({ p, a, info }: Sections, cx: number, cz: number) {
  if (!p || !a) return;
  for (let j = 0; j < p.length; j += 4) {
    if (a[j] !== 7 || a[j + 2] !== 14 || !(a[j + 1] === 97 || a[j + 1] === 130)) continue;
    const { u, v } = hallLocal(cx + p[j] / 16, cz + p[j + 2] / 16);
    const arena = a[j + 1] === 130;
    if (arena ? u < -67 || u > -20 || v < 1.7 || v > 41 : u < -51 || u > 35 || v < -21.24 || v > 3.64) continue;
    if (p[j + 1] > 550) {
      p[j + 1] = arena ? 351 : 508;
      p[j + 3] = arena ? 0 : 70;
    }
    a[j + 2] = arena ? 0 : 9;
    a[j] = 0;
  }
  if (info)
    for (let j = 0; j < info.length; j += 7) {
      if (info[j] === -1293 && info[j + 1] === 767 && info[j + 5] === 148) info[j + 5] = 132;
      if (info[j] === -1393 && info[j + 1] === 809 && info[j + 5] === 149) info[j + 5] = 104;
    }
}

// Mature trees behind the stone terraces. Keep the centre of the lawn,
// the court gates and the path at the short end free of trunks.
export function indoorTrees(data: Int16Array, cx: number, cz: number, floor: (x: number, z: number) => number) {
  if (cx !== -500 || cz !== 1500) return data;
  const trees = [
    [-60.4, 8.3, 14],
    [-54.5, 4.4, 15],
    [-47.7, 4.25, 12],
    [-42.1, 4.1, 14],
    [-33.9, 6.1, 13],
    [-26.45, 12.85, 13],
    [-22, 20.2, 15],
    [-24.65, 37.4, 15],
    [-30.9, 46.6, 14],
    [-51.7, 43.2, 13],
    [-60.4, 35.9, 15],
    [-63.5, 29.3, 14],
    [-66.7, 15.55, 14],
    [-58.6, -21.9, 17],
    [-48, -24.6, 13],
  ];
  const all = new Int16Array(data.length + 4 * trees.length);
  all.set(data);
  let offset = data.length;
  for (const [u, v, h] of trees) {
    const { x, z } = hallPoint(u, v);
    all.set([Math.round((x - cx) * 16), Math.round(floor(x, z) * 16), Math.round((z - cz) * 16), h * 10], offset);
    offset += 4;
  }
  return all;
}
