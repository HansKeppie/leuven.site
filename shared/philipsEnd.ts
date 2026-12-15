import { uphill, uphillRing as ring, northEnd, northKerbs } from './philipsNorth.ts';
import type { FrontPart } from './oudebaanApproach.ts';

// Local metres across and along Philipslaan, continuing from the last
// residential plots to WBN 1797400. The turns follow the two surveyed
// edges WGO 5120767 and 5662238. Taper into Tiensesteenweg at the
// existing asphalt vertices on either side of the refuge.
export const endKerbs = [
  [
    2241.4375,
    1151.9375,
    ...ring(
      -59.65,
      234.56,
      -38.87,
      236.23,
      -29.4,
      237.29,
      -20.49,
      238.69,
      -11.28,
      239.95,
      -5.27,
      240.81,
      -4.6,
      240.48,
      -3.69,
      238.82,
      -3.38,
      237.11,
      -3.38,
      233.92,
      -3.56,
      220,
    ),
    ...northKerbs[0].slice(-2),
  ],
  [
    ...northKerbs[1].slice(0, 2),
    ...ring(
      1.99,
      219.12,
      2.26,
      234.05,
      2.31,
      238.76,
      2.63,
      240.23,
      2.89,
      241.01,
      3.55,
      241.85,
      7.75,
      241.9,
      9.19,
      242.03,
      18.72,
      242.93,
      33.32,
      244.68,
    ),
    2346.5625,
    1190.5625,
  ],
  [
    2350.6875,
    1179.4375,
    ...ring(30, 258.45, 20.77, 257.53, 7.8, 256.3, -12.61, 254.38, -41.94, 251.62, -59.5, 249.85),
    2245.5,
    1140.75,
  ],
];
export const endRoad = endKerbs.flat();
export const endWay = [
  ...ring(-69, 232.9, -51.8, 233.35, -28.3, 235.84, -11.06, 237.5, -7.28, 237.86, -5.61, 236.75, -5.53, 233.87),
  ...northEnd,
  ...ring(4.23, 234.09, 4.23, 236.58, 9.67, 237.15, 32.21, 239.51, 42.5, 240.52),
  ...endKerbs[1].slice(-2),
  ...endKerbs[2].slice(0, 2),
  ...ring(40.39, 261.51, 27.68, 260.24, 15.3, 259.25, 7.59, 258.41, -12.77, 256.19, -41.94, 253.84, -71.12, 250.91),
  ...endKerbs[2].slice(-2),
  ...endKerbs[0].slice(0, 2),
];
// Use the existing street-props lamps at GRB posts 556747 and 19667.
// Hang the name plates directly from the corner lamp.
export const endPole = { x: 2298.09, z: 1176.05 };
export const crossingLamp = { x: 2270.3, z: 1165.52 };
export const endSigns = [
  { ...uphill(2.66, 236.39), angle: -0.445, kind: 'yield' },
  { ...uphill(-40.58, 235.26), angle: -1.92, kind: 'zebra' },
  { ...uphill(-35.8, 253.86), angle: 1.22, kind: 'zebra' },
];
// Tiensesteenweg climbs 9.4 cm on the survey grid per metre east.
const course = (u: number, v: number) => [u, v + 0.094 * u];
function stripe(a: number, b: number, v: number, to: number) {
  return ring(...course(a, v), ...course(b, v), ...course(b, to), ...course(a, to));
}
export const endMarks: number[][] = [
  stripe(-66, -40.5, 248.77, 248.96),
  stripe(-36.36, 40.5, 248.77, 248.96),
  stripe(-64, -40.53, 254.12, 254.23),
  stripe(-36.36, 39.6, 254.12, 254.23),
  stripe(-65, -40.48, 242.63, 242.78),
  stripe(-36.36, -6.2, 242.63, 242.78),
  stripe(5.1, 33.8, 242.63, 242.78),
  stripe(-33.8, -12.7, 245.5, 245.63),
];
// Road paint, both zebra crossings and the two separate kerbed ends of
// the pedestrian refuge. Leave a level passage across the centre.
export const endRefuge = [
  ring(
    -36.39,
    241.71,
    -36.51,
    243.32,
    -34.34,
    243.53,
    -33.85,
    243.34,
    -33.61,
    243.04,
    -33.52,
    242.42,
    -33.92,
    241.87,
    -36.32,
    241.65,
  ),
  ring(
    -39.57,
    243.04,
    -39.41,
    241.37,
    -41.54,
    241.08,
    -42.03,
    241.25,
    -42.32,
    241.61,
    -42.37,
    242.2,
    -41.95,
    242.73,
    -39.61,
    243.06,
  ),
];
export const endCycle = stripe(-5.62, 5.27, 240.79, 242.62);
export const endZebra: number[][] = [];
for (let i = 0; i < 15; i++) {
  const v = 241.03 + i * 0.957;
  endZebra.push(stripe(-39.36, -36.63, v, v + 0.46));
}
for (let i = 0; i < 6; i++) {
  const x = -3.18 + i * 0.938;
  endZebra.push(ring(x, 237.59, x + 0.441, 237.59, x + 0.441, 240.22, x, 240.22));
}
for (let i = 0; i < 6; i++) {
  const x = -0.51 + i * 0.442;
  endMarks.push(ring(x, 236.53, x + 0.355, 236.53, x + 0.177, 236.09));
}
for (let i = 0; i < 8; i++) {
  const a = -5.32 + i * 1.35;
  for (const v of [240.65, 242.62]) endMarks.push(stripe(a, a + 0.54, v, v + 0.17));
}
for (let a = -9.5; a < 39.4; a += 2.42) endMarks.push(stripe(a, a + 0.94, 245.49, 245.68));
for (let a = -64; a < -43; a += 2.42) endMarks.push(stripe(a, a + 0.94, 245.49, 245.68));
// Diagonal hatching narrows to the east of the refuge.
for (let a = -33; a < -14; a += 1.27) {
  const w = (2.17 * (-12.7 - a)) / 20.3;
  endMarks.push(
    ring(
      ...course(a, 245.7),
      ...course(a + 0.32, 245.7),
      ...course(a + 0.32 - w, 245.7 + w),
      ...course(a - w, 245.7 + w),
    ),
  );
}
export const endTactile = [
  stripe(-39.28, -36.7, 239.12, 239.84),
  stripe(-39.28, -36.7, 255.98, 256.61),
  ring(-4.42, 237.81, -3.82, 237.81, -3.82, 239.53, -4.42, 239.53),
  ring(2.84, 237.81, 3.44, 237.81, 3.44, 239.53, 2.84, 239.53),
];
export const endLawns = [
  ring(-62, 212, -42, 212, -42, 226, -6, 226, -6, 238, -61, 233),
  ring(-64, 250, -20, 254, -13, 255, -11, 260, 11, 261, 12, 258, 37, 260, 37, 288, -64, 288),
  ring(24, 225, 42, 225, 42, 241, 24, 239),
];
export const endPaths = [
  ring(-15.27, 229.74, -11.74, 229.74, -12.18, 238.17, -15.73, 237.91),
  ring(-22.11, 218, -19.69, 218, -19.83, 237.15, -23.31, 236.79),
  ...[-50, -37, -28].map((u) => stripe(u, u + 1.6, 232.3, 240)),
  stripe(-6.8, -3.49, 255, 269),
  stripe(13.23, 17, 255.4, 271.5),
  stripe(30.58, 35, 233, 241.4),
];
export const endPlanting: FrontPart[] = [];
function hedge(x: number, z: number, u: number, v: number, h: number) {
  const a = uphill(x, z),
    b = uphill(u, v);
  endPlanting.push({
    kind: h > 1.3 ? 'yew' : 'privet',
    x: (a.x + b.x) / 2,
    z: (a.z + b.z) / 2,
    h,
    w: Math.hypot(u - x, v - z),
    d: 0.62,
    angle: Math.atan2(b.z - a.z, b.x - a.x),
  });
}
hedge(-6.22, 228, -6.17, 236.24, 1.21);
hedge(-6.17, 236.24, -8, 237.06, 1.21);
hedge(-8, 237.06, -11.25, 236.73, 1.21);
hedge(-16.52, 236.26, -18.95, 236.03, 1.11);
hedge(-19, 235.95, -18.82, 229.98, 1.42);
hedge(-43.8, 234.24, -43, 222, 1.48);
hedge(-60, 252.95, -23, 256.41, 1.73);
hedge(-21.7, 256.51, -11.3, 257.53, 1.4);
hedge(17.92, 260.15, 26.62, 261.1, 0.95);
hedge(27.5, 261.1, 26.64, 275, 1.58);
export const endTrees = [
  [-41.25, 258.6, 10.4],
  [-34.82, 262.91, 12],
  [-29.13, 258.89, 8.2],
  [-38.3, 272.34, 10.6],
  [-24.55, 269.04, 13.4],
  [-21.12, 277, 11.86],
  [-17.01, 259.67, 9.12],
  [-22.87, 260.54, 6.34],
  [7.8, 264.95, 6.4],
  [2.43, 273.74, 9.8],
  [34.5, 266.4, 12.51],
  [28.68, 267.01, 11.7],
  [29.24, 274.87, 9.27],
  [23.43, 264.39, 6.6],
  [-57.01, 230.31, 5.7],
  [-44.36, 230.55, 8.75],
  [26.24, 234.8, 6.13],
].map(([u, v, h]) => ({ ...uphill(u, v), h }));
