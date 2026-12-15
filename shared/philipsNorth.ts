import { philipsHomes } from './philipsHomes.ts';
import type { FrontPart } from './oudebaanApproach.ts';
import type { Site } from './livingCity.ts';

// Survey axis from the Oudebaan junction towards Tiensesteenweg.
// Positive u is on the odd-numbered side, v is distance up the hill.
const c = 0.90254,
  s = 0.43061;
export function uphill(u: number, v: number) {
  return { x: 2202.9 + c * u + s * v, z: 1394.67 + s * u - c * v };
}
export function uphillLocal(x: number, z: number) {
  x -= 2202.9;
  z -= 1394.67;
  return { u: c * x + s * z, v: s * x - c * z };
}
function ring(...points: number[]) {
  const out: number[] = [];
  for (let i = 0; i < points.length; i += 2) {
    const { x, z } = uphill(points[i], points[i + 1]);
    out.push(x, z);
  }
  return out;
}
const rect = (a: number, b: number, v: number, end: number) => ring(a, v, b, v, b, end, a, end);

// WGO 2121390 / 1858827 and WBN 2016924. Join the four vertices
// of the original asphalt, tapering into the narrower two-way road.
export const northKerbs = [
  [2208.4375, 1373.875, ...ring(-4.08, 32, -3.91, 48, -3.87, 92, -3.52, 144, -3.53, 202), 2291.875, 1197.375],
  [2298.9375, 1200.6875, ...ring(2.07, 202, 2.08, 170, 1.81, 139, 1.82, 54, 1.73, 34), 2215.5, 1377.1875],
];
export const northRoad = northKerbs.flat();
export { ring as uphillRing };
export const northEnd = [
  ...ring(-5.81, 216.43),
  ...northKerbs[0].slice(-2),
  ...northKerbs[1].slice(0, 2),
  ...ring(5.25, 216.45),
];
export const northWay = [
  ...ring(-6.48, 21.13, -6.45, 44, -6, 76, -5.88, 146, -5.71, 194),
  ...northEnd,
  ...ring(4.52, 199, 4.33, 155, 4.22, 86, 4.24, 34, 5.69, 21.14),
  ...northKerbs[1].slice(-2),
  ...northKerbs[0].slice(0, 2),
];
export const northDrives: number[][] = [],
  northPlanting: FrontPart[] = [],
  northParking: Site[] = [];
export const northLawns = [
  rect(-43, -5.88, 31.7, 198),
  rect(-44, -5.79, 198, 228),
  rect(4.16, 42, 14, 106),
  rect(4.31, 43, 106, 199),
  rect(4.44, 36, 199, 229),
];
function line(kind: FrontPart['kind'], u: number, v: number, x: number, z: number, h: number, d: number) {
  const a = uphill(u, v),
    b = uphill(x, z);
  northPlanting.push({
    kind,
    x: (a.x + b.x) / 2,
    z: (a.z + b.z) / 2,
    h,
    d,
    w: Math.hypot(x - u, z - v),
    angle: Math.atan2(b.z - a.z, b.x - a.x) + (u < 0 ? Math.PI : 0),
  });
}
// Gaps in the fences line up with the door paths and the drives on
// the existing-layout sheet of Leuven's 2023 street plan.
const plots = [
  [-6.65, 32, 55, 1.04],
  [-6.48, 55, 81, 0.78],
  [-6.42, 81, 104, 1.08],
  [-6.4, 104, 124, 0.59],
  [-6.35, 124, 151, 1.93],
  [-6.28, 151, 174, 1.22],
  [-6.13, 174, 197, 0.73],
  [-6.21, 197, 228, 1.7],
  [5.66, 17, 33, 0.98],
  [5.3, 33, 52, 1.31],
  [5.14, 52, 70, 0.85],
  [5.01, 70, 89, 0.63],
  [4.97, 89, 106, 0.92],
  [5.15, 106, 129, 1.32],
  [5.23, 129, 154, 0.64],
  [5.28, 154, 165, 1.61],
  [5.23, 165, 188, 0.49],
  [5.26, 188, 203, 1.71],
  [5.62, 203, 226, 0.55],
];
const breaks: number[][] = [];
function drive(side: number, v: number, w: number, depth: number) {
  const edge = side > 0 ? 4.1 : 5.76;
  northDrives.push(rect(edge * side, side * depth, v - w / 2, v + w / 2));
  breaks.push([side, v - w / 2 - 0.23, v + w / 2 + 0.23]);
}
for (const home of philipsHomes) {
  const side = home.number % 2 ? 1 : -1;
  for (const [x, width] of [
    [home.door, 1.45],
    [home.garage, 3.38],
  ]) {
    if (!x) continue;
    const p = home.point(x, 0);
    const { u, v } = uphillLocal(p.x, p.z);
    drive(side, v, width, Math.abs(u) + 0.25);
    if (x === home.door) {
      const b = v + (home.garage > x ? -1 : 1) * side * 1.33;
      const plot = plots.find(([d, a, e]) => d * side > 0 && a < b && e > b)!;
      line(
        home.number % 3 ? 'postbox' : 'pier',
        plot[0] - side * 0.27,
        b - 0.205,
        plot[0] - side * 0.27,
        b + 0.205,
        1.14,
        0.36,
      );
    }
  }
}
// The long narrow entrances to rear plots are easy to miss from below.
for (const [side, v, w, d] of [
  [-1, 46.6, 4.5, 20],
  [-1, 56.9, 3.36, 42],
  [-1, 125.9, 2.96, 43],
  [-1, 130.3, 3.15, 43],
  [1, 73.45, 3.3, 14],
  [1, 86.9, 3.1, 43],
  [1, 128.8, 3.45, 43],
  [1, 149, 3.65, 20],
  [1, 181.6, 3.7, 24],
  [1, 190.6, 3.55, 43],
  [1, 196.1, 3.39, 43],
])
  drive(side, v, w, d);
for (const [u, start, end, h] of plots) {
  const side = Math.sign(u);
  const openings = breaks.filter(([s]) => s === side).sort((a, b) => a[1] - b[1]);
  const hedge = (v: number, to: number) => {
    if (to - v < 0.52) return;
    const kind = h > 1.3 ? 'yew' : h < 0.6 ? 'wall' : h === 0.85 ? 'picket' : 'privet';
    line(kind, u, v, u, to, h, kind === 'wall' ? 0.25 : kind === 'picket' ? 0.14 : 0.59);
    if (to - v > 6.5 && h < 1.6) {
      const mid = (v + to) / 2;
      line('shrub', u + side * 2, mid - 0.91, u + side * 2, mid + 0.91, 1.04, 1.48);
    }
  };
  let at = start;
  for (const [, a, b] of openings) {
    if (b < start || a > end) continue;
    hedge(at, a);
    at = Math.max(at, b);
  }
  hedge(at, end);
}
for (const [u, v, d, h] of [
  [-6.38, 53.79, -30, 1.42],
  [-6.48, 59.15, -41, 1.68],
  [-6.32, 80.8, -19, 1.4],
  [-6.34, 104, -34, 1.66],
  [-6.54, 133.1, -40, 1.67],
  [-6.39, 150.13, -33, 1.23],
  [-6.28, 173, -28, 1.5],
  [-6.3, 197, -23, 1.59],
  [5.4, 33, 28, 1.2],
  [5.22, 52.4, 25, 1.55],
  [5.2, 70.8, 32, 1.24],
  [5.3, 89.3, 33, 1.37],
  [5.1, 106, 41, 1.62],
  [5.15, 126.3, 42, 1.72],
  [5.23, 154.1, 40, 1.82],
  [5.35, 164.8, 24, 1.44],
  [5.5, 187.54, 37, 1.6],
  [5.28, 201.1, 34, 1.77],
])
  line('yew', u, v, d, v, h, 0.63);

// Front and side gardens, including the unbuilt plots on either side
// of the shared access lanes. Crown sizes and planting are estimates.
export const northTrees = [
  [-12, 34, 8.5],
  [-15, 42.7, 7.5],
  [-19.7, 51.25, 14.4],
  [-29, 48.8, 13.2],
  [-10, 60.9, 6.1],
  [-29, 66, 9],
  [-30.5, 73.8, 12.4],
  [-10.6, 76, 8.7],
  [-18.6, 83, 10],
  [-8.75, 87.6, 6.1],
  [-10.2, 101.39, 7.8],
  [-33.25, 97.3, 15.2],
  [-29.8, 108, 14.5],
  [-24, 123, 9],
  [-16, 136.7, 15],
  [-9.3, 141, 12.5],
  [-21, 140.2, 16.3],
  [-28.33, 137.6, 15.7],
  [-35, 143.5, 12],
  [-12.6, 147.2, 10.6],
  [-27.3, 152, 13.4],
  [-30, 168.6, 11.3],
  [-11.3, 172, 6.2],
  [-15.7, 194, 10],
  [-11, 201, 14.3],
  [-21.5, 206.3, 14.4],
  [-13.73, 213, 7.9],
  [-23.2, 219, 8.9],
  [8.98, 30.2, 9.3],
  [8.49, 37.3, 7.4],
  [27.5, 42, 10.4],
  [8.83, 53.7, 6.7],
  [29.5, 58, 8.1],
  [9.3, 68.6, 9.4],
  [9.62, 82.8, 8.2],
  [33, 91.7, 14.24],
  [9.18, 103.21, 7.9],
  [27.5, 113, 13],
  [35.8, 119, 12],
  [13, 123.51, 7.7],
  [13.17, 133.33, 11.6],
  [8.87, 145.96, 7.16],
  [35.31, 149.11, 14.9],
  [16.29, 158.56, 12],
  [9.02, 162.12, 9.75],
  [17.22, 178.32, 7.6],
  [15.2, 185.6, 10.12],
  [33, 198.85, 12],
  [9.22, 204.3, 7.7],
].map(([u, v, h]) => ({ ...uphill(u, v), h }));
// Keep two continuous pedestrian routes past the occupied forecourts.
for (const [u, v, seed] of [
  [-11.35, 46.65, 6],
  [-9.67, 65.32, 21],
  [-9.2, 98.05, 31],
  [8.03, 26.76, 8],
  [7.97, 57.05, 15],
  [8.3, 73.45, 12],
  [10.49, 135.87, 4],
  [12.25, 149, 40],
  [9.37, 181.55, 28],
  [7.39, 210.28, 3],
]) {
  const { x, z } = uphill(u, v);
  northParking.push(['car', x, z, (seed % 2 ? Math.PI : 0) - Math.atan2(s, c), seed]);
}
