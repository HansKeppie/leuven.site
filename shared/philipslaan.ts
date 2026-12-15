import type { FrontPart } from './oudebaanApproach.ts';

// Local metres east and south of the junction. The kerb returns follow
// GRB WGO 1681792, 1956471, 1397599 and 1893820. Each end tapers to
// the two exact vertices of the existing road ribbon in tile 2_-2.
export const philipsX = 2200,
  philipsZ = 1395;
export const philipsKerbs = [
  [
    -34.125, -21.75, -15.82, -13.23, -8.87, -10.02, -8.6, -9.92, -3.05, -7.5, -0.79, -7.23, 0.13, -7.57, 2.12, -9.3,
    3.61, -11.73, 4.97, -14.53, 8.4375, -21.125,
  ],
  [
    15.5, -17.8125, 10.13, -12.16, 8.67, -9.08, 7.95, -6.47, 7.97, -5.11, 8.48, -3.48, 9.3, -1.96, 10.49, -0.79, 15.87,
    1.81, 21.31, 4.27, 35.0625, 7.6875,
  ],
  [
    32.3125, 15, 13.63, 6.68, 7.85, 4.41, 6.46, 4.19, 5.09, 4.28, 3.87, 4.7, 2.77, 5.41, 1.83, 6.33, 0.03, 8.83, -3.21,
    14.11, -6.63, 18.91, -10.3125, 24.5,
  ],
  [
    -16.375, 19.6875, -11.71, 15.28, -9.6, 12.33, -7.49, 8.52, -4.9, 2.7, -4.64, 1.38, -4.76, 0.45, -5.43, -0.78, -6.46,
    -1.58, -18.63, -7.48, -37.4375, -14.6875,
  ],
];
export const philipsRoad = philipsKerbs.flat();
export const philipsSouthEnd = [
  -8.22,
  26.16,
  ...philipsKerbs[2].slice(-2),
  ...philipsKerbs[3].slice(0, 2),
  -18.6,
  17.92,
];
export const philipsWay = [
  -32.9,
  -24.42,
  -14.08,
  -16.79,
  -1.55,
  -11.75,
  -0.83,
  -13.73,
  2.07,
  -12.79,
  6.73,
  -21.92,
  ...philipsKerbs[0].slice(-2),
  ...philipsKerbs[1].slice(0, 2),
  17.4,
  -16.93,
  10.73,
  -8.43,
  12.69,
  -4.97,
  17.92,
  -2.67,
  36.76,
  3.24,
  30.95,
  18.48,
  11.96,
  10.32,
  7.5,
  8.35,
  5.87,
  8.49,
  3.56,
  10.48,
  0.22,
  14.47,
  -1.43,
  17.02,
  ...philipsSouthEnd,
  -13.99,
  13.64,
  -13.35,
  12.48,
  -12.76,
  9.81,
  -12.84,
  7.03,
  -13.4,
  4.31,
  -14.61,
  1.64,
  -17.94,
  -3.3,
  -20.04,
  -4.6,
  -38.62,
  -12.16,
];
// Separate the island and parking bays from the pavement which curves
// past them. There is no striped pedestrian crossing on this junction.
// Two round beds and the narrow green strip in front of Oudebaan 351.
const beds = [
  [-20.5, -1.84],
  [-15.72, 6.42],
];
export const philipsLawns = [
  ...beds.map(([x, z]) =>
    Array.from({ length: 20 }, (_, i) => {
      const a = (i * Math.PI) / 10;
      return [x + 1.24 * Math.cos(a), z + 1.24 * Math.sin(a)];
    }).flat(),
  ),
  [-21.62, -0.69, -19.86, -0.18, -18.48, -1.83, -16.46, 0.57, -14.53, 4.87, -16.63, 4.96, -17.24, 6.59],
  [-29.13, -6.63, -20.4, -3.18, -21.2, -2.62, -22.42, -0.75, -28.26, -1.2, -31.06, 0.48],
  [-15.49, 8.52, -14.11, 7.63, -14.42, 11.02, -15.43, 13.43, -18.21, 17.22, -21.14, 15.72],

  [-15.84, -5.34, -6.88, -1.09, -5.86, -0.22, -5.23, 1.28, -5.42, 2.63, -8.73, 9.82, -12.1, 2.1],
  [-1.57, -11.49, -11.4, -15.37, -14.79, -26.36, -8.84, -23.94, -5.27, -31.44, 4.93, -26.91, 1.59, -19.7],
  [-14.14, -16.9, -16.19, -13.85, -20.36, -15.91, -19.24, -19.1],
  [10.33, -8.25, 12.19, -12.34, 17.77, -9.49, 16.3, -3.13, 12.44, -4.96],
  [14.2, -4.28, 16.83, -9.75, 18.43, -7.56, 24.38, -4.73, 24.06, -0.55],
  [16.17, 8.25, 23.52, 11.51, 22.64, 13.81, 15.33, 10.48],
  [15.87, 1.65, 17.81, -2.31, 22.09, -0.36, 20.64, 3.79],
  [-20.15, -15.73, -23.83, -17.21, -24.48, -19.19, -20.95, -17.53],
];
export const philipsParking = [
  [-33.41, -21.65, -25.3, -17.77, -25.1, -19.24, -25.48, -19.98, -32.72, -23.31],
  [21.72, 4.23, 33.78, 7.25, 34.41, 5.62, 23.1, 2.41],
];
// Yield teeth observed on the two Philipslaan approaches in the 2025
// aerial. Direction is the side on which the triangle tips lie.
export const philipsTeeth = [
  [-0.58, -6.79, 3.64, -4.92, -1],
  [1.32, 1.65, 5.22, 3.39, 1],
];
export const philipsPole = { x: philipsX + 8.94, z: philipsZ - 5.67 };
export const philipsYields = [
  [-3.15, -8.47, 2.694],
  [3.49, 6.36, -0.537],
];
export const philipsStreetTrees = [
  [-14.438, -4.125, 10.6],
  [-7.813, 7.25, 13.4],
  [-21.563, -16.313, 9.2],
  [12.188, -2.438, 8.7],
  [13.313, 8.125, 8.3],
  [20.625, 2.313, 11.5],
  [21.875, 12.875, 8],
];
// The seven original street trees are already in the tile.
export const philipsGardenTrees = [
  [-10.36, -20.54, 10.2],
  [-5.29, -26.88, 12.4],
];

// Clipped hedges follow the boundaries, with gaps at the paths and
// enough room for a pedestrian on the public side of each garden.
export const philipsPlanting: FrontPart[] = [];
for (const [x, z, u, v, h] of [
  [-11.44, -15.97, -7.2, -14.49, 0.89],
  [-5.48, -13.68, -1.9, -12.14, 1.33],
  [-1.9, -12.14, 1.18, -19.62, 1.33],
  [2.28, -21.87, 4.42, -26.91, 1.04],
  [10.96, -8.51, 12.79, -5.47, 0.74],
  [12.79, -5.47, 17.1, -3.51, 0.74],
  [19.43, -2.36, 23.89, -0.97, 0.72],
  [-27.91, -5.69, -22.07, -3.39, 1.14],
  [-18.86, -0.99, -17.2, 1.68, 0.64],
  [-17.2, 1.68, -15.89, 4.48, 0.64],
  [-14.89, 9.24, -15.95, 13.53, 0.92],
  [-15.95, 13.53, -18.44, 16.56, 0.95],
]) {
  philipsPlanting.push({
    kind: h > 1 ? 'yew' : 'privet',
    x: philipsX + (x + u) / 2,
    z: philipsZ + (z + v) / 2,
    w: Math.hypot(u - x, v - z),
    d: 0.57,
    h,
    angle: Math.atan2(v - z, u - x),
  });
}
for (const [x, z] of beds) {
  philipsPlanting.push({ kind: 'shrub', x: philipsX + x, z: philipsZ + z, w: 1.55, d: 1.52, h: 1.14, angle: x });
}
