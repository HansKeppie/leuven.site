import { southRoofs } from './philipsSouth.ts';
import type { FrontPart } from './oudebaanApproach.ts';
import { streetFace } from './streetFace.ts';
import { fitStreetRoof, rearExtension } from './streetRoof.ts';
import type { Sections } from './tileCodec.ts';

// Hoegaardsestraat / Philipslaan. The three returns follow GRB road
// edges 1748199, 2019579 and 2041375. Taper to the baked street ends.
export const hx = 1704,
  hz = 1666;
export const westEndKerbs = [
  [
    -15.6875, -37.125, -7.79, -17.05, -6.15, -14.83, -4.19, -12.98, -1.76, -11.41, 0.79, -10.4, 3.54, -9.9, 6.13, -9.92,
    8.42, -10.34, 11.04, -11.34, 19.05, -15.14, 25.21, -18.48, 29.6875, -20.125,
  ],
  [
    33.0625, -13.0625, 29.26, -13.25, 13.62, -5.63, 11.81, -4.49, 9.62, -2.23, 8.49, -0.16, 7.71, 2.88, 7.7, 4.98, 8.52,
    8.28, 9.94, 10.5, 11.91, 12.7, 18.96, 19.78, 28.4375, 26.8125,
  ],
  [
    23.375, 32.6875, 16.85, 26.02, 8.54, 17.71, 5.61, 14.31, 0.79, 8.25, -2.02, 4.12, -8.94, -6.89, -13.12, -14.63,
    -22.8125, -34,
  ],
];
export const westEndRoad = westEndKerbs.flat();
export const westEndWay = [
  -25.14,
  -32.97,
  -13.17,
  -38.28,
  -4.97,
  -18.33,
  -2.7,
  -15.59,
  1.13,
  -13.42,
  3.13,
  -12.93,
  5.17,
  -12.88,
  7.55,
  -13.15,
  9.81,
  -14.07,
  18.48,
  -18.1,
  28.25,
  -23.09,
  ...westEndKerbs[0].slice(-2),
  ...westEndKerbs[1].slice(0, 2),
  34.06,
  -10.87,
  26,
  -8.15,
  14.98,
  -2.61,
  12.49,
  -0.51,
  10.99,
  2.8,
  11.34,
  6.87,
  12.33,
  8.4,
  14.01,
  11,
  19.41,
  17.25,
  30.73,
  24.52,
  21.82,
  34.69,
  12.86,
  24.6,
  4.25,
  15.51,
  -0.98,
  8.78,
  -2.4,
  6.69,
  -8.42,
  -2.74,
  -14.67,
  -13.92,
];
// Three unmarked, lowered crossings at the edge of the paved table.
// Each pair runs from the outer to the inner kerb across the street.
export const loweredCrossings = [
  [-13.12, -14.63, -7.79, -17.05],
  [11.04, -11.34, 13.62, -5.63],
  [9.94, 10.5, 5.61, 14.31],
];
export const pavedTable = [
  ...westEndKerbs[0].slice(2, 20),
  ...westEndKerbs[1].slice(4, 20),
  ...westEndKerbs[2].slice(6, 14),
];
export const tunnelWay = [-0.31, 6.43, -1.05, 8.75, -19.11, 22.99, -20.86, 20.78, -3.16, 6.03];
export const westEndLawns = [
  [
    -27.06, -32.3, -24.86, -33.16, -14.67, -13.92, -8.42, -2.74, -2.4, 6.69, -10.28, 13.04, -18, 14.57, -26.48, 3.74,
    -36, -13.2,
  ],
  [-0.98, 8.78, 4.25, 15.51, 12.86, 24.6, 21.82, 34.69, 11.2, 45.16, -18.7, 22.97],
  [
    14.71, -3.2, 19.26, -5.75, 21.87, -6.52, 25.66, 0.08, 31.7, 13.53, 39.6, 26.7, 34.05, 28.12, 19.4, 17.25, 14.01, 11,
    12.33, 8.4, 10.92, 6.31, 10.72, 2.61, 11.71, 0.09, 12.89, -1.53,
  ],
  [12.87, -15.41, 8.82, -24.48, 6.35, -31.06, 10.36, -32.29, 16.21, -17.15],
  [-4.18, -19.93, -10.99, -35.49, -7.12, -38.37, -0.3, -21.5],
  [16.4, -17.22, 26.06, -21.55, 24.41, -24.29, 14.84, -20.37],
];
export const westEndPaths = [
  [22.29, -6.74, 28.44, -9.64, 31.84, -2.94, 25.36, 0.51],
  [28.58, -9.64, 32.1, -11.08, 35.22, -4.46, 31.84, -2.94],
  [17.71, -17.78, 16.78, -20.13, 18.19, -20.89, 19.22, -18.62],
  [23.52, -20.21, 21.35, -24.93, 22.71, -25.5, 25.06, -20.98],
];
export const westEndTrees = [
  [-23.14, -25.41, 11],
  [-20.67, -19.43, 12.5],
  [-14.64, -9.17, 13.8],
  [-11.55, -0.84, 10.4],
  [-7.04, 5.02, 10.2],
  [-13.3, 4.63, 9.1],
  [-10.83, 7.78, 8.53],
  [-5.64, 16.03, 11.3],
  [-0.75, 17.11, 13.5],
  [1.77, 22.77, 14],
  [7.83, 28.19, 10.7],
  [15.48, 32.29, 9.4],
  [13.2, 39, 12.9],
  [10.17, -22.42, 9.21],
  [18.09, 11.35, 10.97],
  [21.4, 17.81, 10.3],
  [27.73, 21.2, 8.36],
];
export const westEndPlanting: FrontPart[] = [];
for (const [u, v, a, b, h] of [
  [14.98, -2.2, 12.65, 0.27, 0.87],
  [12.65, 0.27, 11.62, 3.36, 0.91],
  [11.62, 3.36, 12.25, 6.54, 1.15],
  [12.25, 6.54, 15.63, 11.2, 1.24],
  [15.63, 11.2, 19.83, 15.76, 1.28],
  [19.83, 15.76, 31.43, 25.92, 1.44],
  [23.02, -4.67, 30.7, 11.2, 1.14],
  [30.7, 11.2, 36.73, 24.88, 1.62],
  [14.34, -16.97, 10.41, -26.5, 1.63],
  [16.27, -17.88, 12.86, -26.45, 1.34],
  [-8.71, 8.86, -16.5, 0.76, 1.04],
  [-11.29, 10.86, -16.86, 3.35, 1.45],
  [-4.4, 14.32, 1.04, 20.44, 1.45],
  [-7.51, 16.54, -3.63, 22.86, 1.26],
]) {
  westEndPlanting.push({
    kind: h > 1.3 ? 'yew' : 'privet',
    x: hx + (u + a) / 2,
    z: hz + (v + b) / 2,
    w: Math.hypot(a - u, b - v),
    h,
    d: 0.74,
    angle: Math.atan2(b - v, a - u),
  });
}
export const westEndPole = { x: 1706.82, z: 1654.19 };
export const cyclePortal = streetFace(1694.98, 1681.11, 1693.02, 1678.61, 36.0625);
export const portalLength = 12.08;
for (const side of [-1, 1]) {
  for (let i = 0; i < 12; i++) {
    const at = cyclePortal.point(side * (4.64 + 2.42 * i), 1.41 + 0.38 * Math.cos(4 * i + side));
    const r = 1.44 + 0.63 * Math.sin(i + side);
    westEndPlanting.push({ kind: 'shrub', ...at, w: 1.75 * r, h: 1.02 * r, d: 1.02 * r, angle: cyclePortal.angle });
  }
}

// The first underpass is a little over 12 m long. The second rail
// crossing is further along Norbertijnerweg, outside this junction.
export const shop84 = {
  ...streetFace(1704.625, 1651.8125, 1714.4375, 1647.4375, 35.5625),
  number: 84,
  key: 142,
  corner: [1714.4375, 1647.4375],
  eaves: 6.25,
  peak: 8.4375,
};
export const cornerPair = [
  {
    ...streetFace(1736.8125, 1660, 1730.3125, 1663.0625, 35.625),
    number: 123,
    key: 54,
    corner: [1742.375, 1671.875],
    eaves: 7.625,
    peak: 11.625,
    door: 1.55,
  },
  {
    ...streetFace(1744.0625, 1656.625, 1736.75, 1660.0625, 36.25),
    number: 121,
    key: 50,
    corner: [1736.75, 1660.0625],
    eaves: 7,
    peak: 11,
    door: -1.84,
  },
];
export function westEndRoofs(s: Sections) {
  southRoofs(s);
  const { p, a, info } = s;
  if (!p || !a) return;
  for (const house of [...cornerPair, shop84]) {
    const { base, eaves, peak, key, corner } = house;
    for (let j = 0; j <= s.p.length - 48; j += 4) {
      if (a[j + 1] !== key || p[j + 3] >= 0 || p[j] !== 16 * (corner[0] - 1500) || p[j + 2] !== 16 * (corner[1] - 1500))
        continue;
      if (p[j + 16] !== p[j] || p[j + 18] !== p[j + 2]) continue;
      fitStreetRoof(s, j, base, eaves, peak - eaves, true);
      if (info && house === shop84)
        rearExtension(s, j, { base, ridge: 4.25, rear: 8.5625, workshop: 3.25 }, 17.06, true);
      break;
    }
  }
}

export const bankEnd = 52;
const sine = Math.sin(cyclePortal.angle),
  cosine = Math.cos(cyclePortal.angle);
export function underpassCeiling(p: { x: number; y: number; z: number }) {
  const x = p.x - cyclePortal.x,
    z = p.z - cyclePortal.z;
  if (Math.abs(x) > 14 || Math.abs(z) > 14 || p.y < cyclePortal.base + 3.03) return false;
  const d = x * sine + z * cosine;
  return d > -portalLength - 0.42 && d < 0.42 && Math.abs(x * cosine - z * sine) < 1.9;
}
