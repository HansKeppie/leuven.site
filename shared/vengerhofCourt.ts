// North of the Vengerhof junction. The mapped kerbs end at the circle.
// Wegenregister 414012 continues to the T, then 558401 runs 39.8 m east.
export const courtX = 3867,
  courtZ = 2020;
export const courtEnd = [46.88, -44.5];
export function courtPosition(ring: number[]) {
  return ring.map((v, i) => v + (i % 2 ? courtZ : courtX));
}
export const accessWay = [
  -6.25, 40, -2.37, 3.46, -1.66, -4.54, -7.05, -9.57, -6.57, -19.81, -1.61, -25.03, 1.52, -24.86, 3.36, -42.53, -28,
  -45.67, -28.4, -56.14, 46.21, -48.44, 49.29, -46.02, 48.48, -38.49, 10.64, -41.43, 9.21, -24.44, 10.66, -24.36, 14.94,
  -17.82, 14.43, -8.8, 7.04, -3.94, 4.36, 24.72, 3.43, 30.66, 2.79, 40,
];
export const accessKerbs = [
  [
    -4.56, 40, 0.28, -5.79, -4.97, -11.79, -4.3, -19.04, 1.4, -23.67, 1.99, -23.61, 3.86, -44.42, 3.22, -45.75, 1.21,
    -46.31, -28.16, -49.33,
  ],
  [
    -28.36, -54.32, 46.88, -46.94, 48.04, -46.33, 48.32, -45.36, 48.13, -43.27, 47.55, -42.15, 45.98, -41.94, 12.85,
    -45.32, 10.86, -44.63, 9.94, -42.86, 8.08, -23, 8.53, -22.96, 13.07, -17.29, 12.37, -10, 5.91, -5.19, 1.14, 40,
  ],
];
export const accessStreet = accessKerbs.flat();
// WLI 7 is the raised stone edge of a planted disk six metres across.
export const accessBed = [
  3.82, -17.59, 2.04, -16.81, 1.08, -14.44, 1.47, -13.11, 2.42, -12.1, 4.64, -11.65, 6.35, -12.62, 7.05, -15.06, 5.68,
  -17.15,
];
export const accessCovers = [
  [1.57, -18.68],
  [8.37, -17.72],
];
export const accessLamps = [
  [6.36, 1.5],
  [4.39, 21.58],
  [2.28, 41.4],
  [2.26, -25.02],
];
export const accessLawns = [
  [
    -39.49, 20.07, -32.66, -45.32, 3.36, -42.53, 1.52, -24.86, -1.61, -25.03, -6.57, -19.81, -7.05, -9.57, -1.66, -4.54,
    -2.37, 3.46, -4.49, 23.8,
  ],
  [
    10.64, -41.43, 46.17, -37.72, 35.8, 68, 4, 58.78, 1.25, 48.84, 2.79, 40, 4.36, 24.72, 7.04, -3.94, 14.43, -8.8,
    14.94, -17.82, 10.66, -24.36, 9.21, -24.44,
  ],
  [9.5, -52.24, 12.6, -72, 34.8, -73, 30.8, -60.45, 27.7, -51.03],
  [35, -50.42, 37.71, -66.43, 42.38, -65.54, 39.46, -50.01],
].map(courtPosition);
export const accessPaths = [
  // Paired aprons and the paths beside the houses.
  [-1.22, 5.44, -7.24, 4.73, -7.63, 8.1, -1.46, 8.74],
  [-2.26, 14.87, -7.64, 14.32, -7.74, 15.78, -2.49, 16.33],
  [3.59, 24.63, 12.27, 25.47, 12.04, 29.3, 3.31, 28.28],
  [3, 33.42, 11.44, 34.31, 11.14, 35.81, 2.79, 34.85],
  [5.06, 4.68, 13.12, 5.49, 12.82, 9.04, 4.89, 8.3],
  [4.58, 14.99, 13.07, 15.81, 12.76, 17.05, 4.31, 16.32],
  [2.41, -37.52, -6.47, -38.43, -6.69, -31.36, 1.56, -30.45],
  [0.9, -22.24, -3.9, -25.37, -8.79, -26.44, -8.39, -28.04, -5.51, -29.81, -3.61, -29.53, -3.74, -26.98, 2.11, -23.65],
  [12.42, -14.26, 20.27, -13.24, 19.77, -9.8, 12.09, -10.65],
  [10.18, -6.96, 13.96, -5.04, 19.49, -4.36, 19.1, -2.95, 13.51, -3.56, 9.53, -5.89],
  // Unmarked parking and the service apron beyond the public street end.
  [
    46.58, -59.71, 58.77, -59.62, 59.68, -45.91, 56.6, -18.82, 45.09, -20.56, 46.82, -38.37, 49.33, -39.25, 49.91,
    -46.31, 46.18, -48.66,
  ],
  [-24.44, -49.03, -23.64, -45.31, -0.85, -42.94, -0.49, -46.05],
  [13.32, -45.68, 13.21, -42.14, 43.32, -39.36, 43.82, -42.54],
].map(courtPosition);
export const parkingPads = [
  [13.48, -44.99, 43.03, -41.99, 42.81, -39.86, 13.21, -42.72],
  [-23.12, -48.65, 0, -46.27, -0.28, -44.22, -23.3, -46.69],
];
export const accessEdges: number[][] = [];
export const screenWalls: number[][] = [];
function trace(kind: number, r: number[]) {
  const p = courtPosition(r);
  for (let i = 2; i < p.length; i += 2) {
    const edge = [p[i - 2], p[i - 1], p[i], p[i + 1]];
    if (kind < 0) screenWalls.push(edge);
    else accessEdges.push([kind, ...edge]);
  }
}
trace(-1, [-31.85, -44.39, -30.54, -45.22, -7.85, -42.92, -0.42, -42.11]);
trace(-1, [11.01, -41.1, 45.41, -37.52]);
trace(-1, [-31.85, -44.39, -38.96, 19.17]);
trace(0, [-34.48, -22.36, -6.88, -19.13]);
trace(1, [-36.37, 0.15, -3.31, 3.27]);
trace(0, [-23, -1.47, -24.68, 18.86]);
trace(0, [-33.11, -24.39, -15.01, -22.49, -9.51, -21.81]);
trace(0, [44.89, -37.12, 38.44, 44.86]);
trace(1, [16.24, -16.78, 42.32, -14.08]);
trace(0, [8.22, 1.48, 40.46, 4.96]);
trace(1, [5.32, 21.32, 39.11, 24.74]);
trace(0, [3.17, 42.08, 37.22, 45.61]);
trace(3, [-3.72, 17.78, -4.14, 21.22]);
trace(3, [5.99, 10.05, 5.51, 13.76]);
trace(3, [4.21, 30.3, 3.79, 32.96]);
trace(3, [13.7, -2.59, 16.98, -2.01]);
trace(0, [28.43, 24.13, 26.49, 43.19]);
trace(0, [30.56, 5.41, 28.71, 23.14]);
trace(1, [43.03, -37.78, 41.02, -15.35]);
export const accessTrees = [
  [4.1, -14.58, 4.5],
  [-25.93, 6.48, 6],
  [-29.35, 7.86, 5],
  [-33.66, 15.25, 6],
  [-4.8, 1.6, 4.6],
  [12.52, -1.7, 6],
  [9.46, 0.06, 5],
  [34.48, -2.59, 4.5],
  [29.24, 8.81, 5],
  [23.74, 39.54, 3.6],
  [-22.3, -25.54, 4],
  [19.9, -58.63, 8],
  [24.73, -55.76, 6],
].map(([x, z, h]) => [courtX + Math.round(x * 16) / 16, courtZ + Math.round(z * 16) / 16, h]);

// Front edge in the live mesh, from left to right as seen from the road.
// Eaves and openings are estimated. Peaks use the Flemish surface survey.
export const accessHomes = [
  {
    number: 3,
    door: -2.14,
    garage: 5.08,
    key: 222,
    x: -7.125,
    z: 20.3125,
    front: [-7.125, 20.3125, -5.6875, 6.125],
    base: 47.625,
    eaves: 5.25,
    peak: 8.5,
  },
  {
    number: 4,
    door: 2.18,
    garage: -4.76,
    key: 89,
    x: 11.8125,
    z: 26.1875,
    front: [11.8125, 26.1875, 10.625, 39.375],
    base: 47.5625,
    eaves: 5.875,
    peak: 9.375,
  },
  {
    number: 6,
    door: 4.59,
    garage: -4.38,
    key: 231,
    x: 11.875,
    z: 18.125,
    front: [12.75, 5.3125, 11.875, 18.125],
    base: 47.6875,
    eaves: 5.3125,
    peak: 8.8125,
  },
  {
    number: 7,
    door: -4.33,
    garage: 2.01,
    key: 198,
    x: -4.25,
    z: -38.9375,
    front: [-5.5, -26.6875, -4.25, -38.9375],
    base: 47.75,
    eaves: 5.625,
    peak: 9.375,
  },
  {
    number: 8,
    door: 2.12,
    garage: -4.89,
    key: 96,
    x: 30.1875,
    z: 2.5,
    front: [19.75, -13.1875, 18.25, 1.25],
    base: 47.75,
    eaves: 5.9375,
    peak: 10.3125,
  },
];

// Driveways and paths run across the outer cells of the baked walk
// grid. Recover only the strip in front of each measured entrance.
export const landings = accessHomes.flatMap((home) => {
  const [x, z, u, v] = home.front;
  const span = Math.hypot(u - x, v - z),
    c = (u - x) / span,
    s = (v - z) / span;
  return [home.door, home.garage].map((t, i) => ({
    number: home.number,
    garage: i === 1,
    x: courtX + (x + u) / 2 + c * t,
    z: courtZ + (z + v) / 2 + s * t,
    c,
    s,
  }));
});
export function accessLanding(x: number, z: number) {
  if (x < courtX - 8 || x > courtX + 21 || z < courtZ - 40 || z > courtZ + 40) return false;
  return landings.some((p) => {
    const u = x - p.x,
      v = z - p.z;
    const d = -u * p.s + v * p.c;
    return d >= 0.86 && d <= 2.54 && Math.abs(u * p.c + v * p.s) < (p.garage ? 1.26 : 0.61);
  });
}
