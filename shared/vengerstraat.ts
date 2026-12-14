// The Vengerstraat fork. Metres east and south of (3895, 2100).
// The three WGO kerbs run clockwise with traffic on their right.
export const vx = 3895,
  vz = 2100;
export const vengerFootway = [
  -22.5, -20.21, -10.3, -12.2, -1.8, -7.7, 0.2, -7.8, 2.2, -8.2, 10, -12.58, 10, 0.9, 13.1, 2.8, 21.5, 8.2, 27.4, 10.6,
  35, 14.4, 35, 27.7, 16.8, 19.1, 1.9, 11.1, -10.8, 2.8, -22.5, -5.18,
];
export const vengerKerbs = [
  [
    -22.5, -16.02, -8.1, -6.6, -4, -4.1, -3.8, -4.3, -0.7, -4.5, -0.4, -4.3, 1.7, -4.5, 3, -4.7, 4.1, -5.1, 9.7, -8.1,
    10, -8.26,
  ],
  [10, -1.2, 9.3, -0.2, 9, 1.5, 9.2, 1.6, 9.9, 4.2, 9.8, 4.3, 14.3, 7, 24, 12.2, 35, 17.6],
  [
    35, 24.3, 21.9, 18, 10.9, 12.1, 4, 8.2, 2.9, 6.1, 1.9, 4.9, 0.4, 4, -1.7, 3.1, -3.1, 2.8, -4.7, 2.8, -11.4, -1.6,
    -22.5, -8.81,
  ],
];
export const vengerRoad = vengerKerbs.flat();
export const vengerPole = { x: vx + 2.18, z: vz - 6.57 };
export const vengerTrees = [
  [3874.5, 2111, 13],
  [3876.5, 2114.25, 10],
  [3878.5, 2111, 9],
  [3871.5, 2114, 7],
  [3876.5, 2108, 5],
  [3873.5, 2117, 4],
  [3870.5, 2099.5, 9],
  [3873.5, 2097.5, 6],
  [3877.5, 2099, 4],
  [3892, 2088.25, 5],
  [3908.25, 2129.5, 9],
  [3909.25, 2125, 4],
];
function local(ring: number[]) {
  return ring.map((v, i) => v + (i % 2 ? vz : vx));
}
export const vengerLawns = [
  local([
    -24, -21.2, -26.7, -30.1, -25.9, -37.6, 9.8, -33.6, 7.7, -11.3, 2.2, -8.2, 0.2, -7.8, -1.8, -7.7, -10.3, -12.2,
  ]),
  local([-22.5, -5.18, -10.8, 2.8, 1.9, 11.1, 12.6, 16.87, -2.62, 42.5, -21, 38, -27, 25, -20, 17, -12.7, 1.51]),
  local([12.6, 16.87, 16.8, 19.1, 35, 27.7, 34, 41.7, 6, 47, -2.62, 42.5]),
  local([-30, -7.6, -22.5, -5.18, -12.7, 1.51, -20, 17, -27, 25, -26, 5.9]),
];
export const vengerPaths = [
  // Cut the field back to the corner walls and leave a drive beyond 98.
  local([12.58, 2.86, 15.78, -2.95, 29.03, -6.32, 28.34, 2, 35.63, 3.7, 34.87, 14.51, 27.2, 10.8, 21.22, 8.61]),
  local([31.62, 25.9, 35, 27.7, 31.43, 35.12, 27.72, 33.41]),
];
export const vengerEdges: ['rail' | 'yew' | 'privet', number, number, number, number, number][] = [
  ['privet', -25.49, -37.1, 9.12, -33.23, 1.08],
  ['yew', -15.91, 7.51, -24.12, 22.94, 1.46],
  ['privet', -12.31, 2.43, -15.58, 7.81, 1.03],
  ['privet', 12.15, 17.14, 16.81, 19.76, 0.81],
  ['privet', 16.81, 19.76, 30.68, 26.24, 0.75],
  ['yew', 16.81, 19.76, 11.05, 31.46, 1.29],
  ['rail', 11.05, 31.46, 5.32, 42.31, 1.01],
];
// Broken white crossing lines across Vengerstraat and the give-way
// markings on Oudebaan. The winter photo shows two rows of six blocks.
export const crossingLines = [
  [4.55, 7.99, 7.34, 3.38],
  [6.62, 9.26, 9.41, 4.65],
];
export const vengerPaint: number[][] = [];
function stripe(x: number, z: number, u: number, v: number, width: number, blocks = 1, ink = 1, teeth = false) {
  const len = Math.hypot(u - x, v - z);
  const a = (u - x) / len,
    b = (v - z) / len;
  for (let i = 0; i < blocks; i++) {
    const m = (len * (i + 0.5)) / blocks,
      half = (len * ink) / (2 * blocks),
      d = width / 2;
    const point = (s: number, t: number) => [vx + x + s * a - t * b, vz + z + s * b + t * a];
    vengerPaint.push(
      teeth
        ? [...point(m - half, 0), ...point(m + half, 0), ...point(m, -width)]
        : [...point(m - half, -d), ...point(m + half, -d), ...point(m + half, d), ...point(m - half, d)],
    );
  }
}
for (const [x, z, u, v] of crossingLines) stripe(x, z, u, v, 0.43, 6, 0.47);
stripe(0.7, -4.02, 4.86, -1.47, 0.5, 8, 0.78, true);
stripe(5.61, -5.59, 8.76, 0.29, 0.12);
stripe(5.89, -5.72, 9.04, 0.16, 0.41, 14, 0.32);
stripe(24.61, 12.9, 30.32, 15.7, 0.12);
stripe(24.61, 12.9, 23.72, 14.68, 0.12);
stripe(23.72, 14.68, 29.4, 17.48, 0.12);
