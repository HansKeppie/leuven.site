import { alongPhilips as along, localPhilips, philipsRing as ring, philipsRect as rect } from './philipsSouth.ts';
import { philipsHouse } from './philipsHomes.ts';
import { fitStreetRoof, foldStreetRoofs } from './streetRoof.ts';
import type { Sections } from './tileCodec.ts';
import type { FrontPart } from './oudebaanApproach.ts';

// WGO 6006593 and 6006401 follow the two returns into Esplanadelaan.
// The end vertices meet the adjoining asphalt in both tile meshes.
export const esplanadeKerbs = [
  [
    1989.4375,
    1523.125,
    ...ring(
      -1.78,
      314,
      -1.71,
      320.35,
      -2.02,
      322.82,
      -3.1,
      325.19,
      -4.78,
      327.26,
      -6.79,
      329,
      -8.4,
      329.79,
      -11.92,
      330.34,
      -15.34,
      330.44,
    ),
    ...ring(-20.23, 330.44, -20.2, 332.28, -33.63, 332.28),
    1998.4375,
    1480.5,
  ],
  [
    2005.25,
    1476.6875,
    ...ring(-32, 336.39, -22.3, 336.3),
    ...ring(
      -15,
      336.3,
      -11.81,
      336.3,
      -11.04,
      336.38,
      -10.1,
      336.53,
      -8.03,
      337.14,
      -5.64,
      338.3,
      -4,
      339.88,
      -2.81,
      341.88,
      -2.2,
      343.72,
      -1.76,
      345.47,
      -1.59,
      348.13,
      -1.54,
      352.3,
    ),
    2037.625,
    1500,
  ],
  [2041, 1507, ...ring(4.42, 348.08, 4.42, 320.4, 4.27, 313), 1992.8125, 1530.1875],
];
export const esplanadeRoad = esplanadeKerbs.flat();
// Include both carriageway corners in the boundary of the wider
// pavement mesh. Using just the outer two points leaves a thin wedge
// of paving across the asphalt where consecutive road sections meet.
export const esplanadeEnd = [
  ...ring(-4.46, 356.73),
  ...esplanadeKerbs[1].slice(-2),
  ...esplanadeKerbs[2].slice(0, 2),
  ...ring(7.52, 356.74),
];
export const esplanadeWay = [
  ...ring(
    -4.94,
    303.28,
    -4.74,
    320.33,
    -4.72,
    321.33,
    -5.38,
    323.79,
    -6.6,
    325.59,
    -8.33,
    327.2,
    -10.3,
    327.98,
    -11.97,
    327.98,
    -19.85,
    328.34,
    -38.38,
    328.47,
    -38.86,
    339.15,
    -31.94,
    338.64,
    -19.22,
    338.36,
    -11.77,
    338.28,
    -10.62,
    338.44,
    -8.29,
    339.18,
    -6.44,
    340.78,
    -5.4,
    342.26,
    -4.59,
    344.86,
    -4.44,
    348.16,
  ),
  ...esplanadeEnd,
  ...ring(7.44, 348.05, 7.46, 334.23, 6.68, 329.48, 6.77, 320.9, 7.42, 320.81, 7.12, 303.26),
  ...esplanadeKerbs[2].slice(-2),
  ...esplanadeKerbs[0].slice(0, 2),
];

// A paved table crosses all three arms. Keep its edges flush for
// cyclists and the four small skateboard wheels at the tile boundary.
export const esplanadeTable = [
  ...esplanadeKerbs[0].slice(6, 18),
  ...esplanadeKerbs[1].slice(4, 22),
  ...ring(4.42, 345.47, 4.42, 322.82),
];
export const tableStripes: number[][] = [];
for (let i = 0; i < 13; i++) {
  const a = -1.42 + 0.44 * i;
  const d = i % 2 ? 0.54 : 1.04;
  tableStripes.push(rect(a, a + 0.17, 322.82 - d, 322.82), rect(a + 0.13, a + 0.3, 345.47, 345.47 + d));
  const b = 330.73 + i * 0.414;
  tableStripes.push(rect(-11.92 - d, -11.92, b, b + 0.164));
}
export const esplanadeBay = rect(-33.54, -21.96, 329.49, 332.13);
export const esplanadePole = along(-5.65, 327.87);

export const esplanadeHomes = [
  philipsHouse(
    38,
    [1990.125, 1516.125],
    [2004.875, 1508.75],
    [2000.8125, 1500.1875],
    87,
    39.4375,
    3.1875,
    6.0625,
    true,
    -2.27,
    0,
    '#ac684a',
    '#e6dbbe',
  ),
  philipsHouse(
    36,
    [2022.1875, 1498.875],
    [2032.75, 1493.9375],
    [2022.1875, 1498.875],
    149,
    39.6875,
    6.8125,
    10.4375,
    true,
    3.7,
    0,
    '#c6af8a',
    '#493f37',
  ),
  philipsHouse(
    65,
    [2021.6875, 1527.875],
    [2005, 1535.9375],
    [2010.1875, 1546.6875],
    47,
    38.8125,
    6.1875,
    9.875,
    false,
    1.8,
    5.84,
    '#96533a',
    '#39474f',
  ),
  philipsHouse(
    59,
    [2043.8125, 1516.0625],
    [2031.4375, 1521.625],
    [2043.8125, 1516.0625],
    130,
    38.875,
    5.8125,
    8.125,
    false,
    -1.64,
    4.25,
    '#d7cfc2',
    '#353c40',
  ),
];
export const esplanadeTwo = philipsHouse(
  2,
  [2015.375, 1484.4375],
  [2018.8125, 1491.6875],
  [2018.8125, 1491.6875],
  15,
  39.75,
  6.75,
  10.375,
  true,
  -1.93,
  0,
  '#c6af8a',
  '#493f37',
);
export const allEsplanade = [...esplanadeHomes, esplanadeTwo];
export function esplanadeRoofs(s: Sections, cx: number) {
  const { p, a, info } = s;
  if (!p || !a) return;
  for (const home of allEsplanade) {
    const { number, base, eaves, peak, key, corner, rotate } = home;
    if ((cx === 1500) !== (number === 38)) continue;
    const [x, z] = !info && number === 38 ? [1990.125, 1516.125] : corner;
    for (let j = 0; j < p.length; j += 4) {
      if (p[j + 3] >= 0 || a[j + 1] !== key || p[j] !== 16 * (x - cx) || p[j + 2] !== 16 * (z - 1500)) continue;
      if (p[j + 16] !== p[j] || p[j + 18] !== p[j + 2]) continue;
      const flat = number === 38 && info;
      fitStreetRoof(s, j, base, eaves, peak - eaves, !flat && rotate);
      const count = info && !flat ? 10 : 12;
      for (let k = j; k < j + count * 4; k += 4) a[k] = number === 59 ? 3 : 1;
      if (flat) foldStreetRoofs(s, [{ ...home, j, n: 4 }]);
      break;
    }
  }
}

export const esplanadeLawns = [
  rect(-33, -4, 303.28, 328.34),
  rect(-33, -4, 338.33, 356.73),
  rect(6.42, 33, 303.26, 356.74),
];
export const esplanadeDrives = [
  rect(6.3, 36, 333.62, 336.88),
  rect(-20.1, -15.65, 323.28, 328.71),
  rect(-26, -22.11, 338.03, 343.66),
];
for (const h of esplanadeHomes) {
  for (const [x, w] of [
    [h.door, 1.42],
    [h.garage, 3.54],
  ]) {
    if (!x) continue;
    const { x: px, z } = h.point(x, 0);
    const { u, v } = localPhilips(px, z);
    esplanadeDrives.push(rect(u + Math.sign(u) * 0.21, u < 0 ? -4.31 : 6.62, v - w / 2, v + w / 2));
  }
}
export const esplanadeParts: FrontPart[] = [];
function hedge(h: number, d: number, ...pairs: number[]) {
  for (let i = 2; i < pairs.length; i += 2) {
    const a = along(pairs[i - 2], pairs[i - 1]),
      b = along(pairs[i], pairs[i + 1]);
    esplanadeParts.push({
      kind: h > 1.3 ? 'yew' : 'privet',
      x: (a.x + b.x) / 2,
      z: (a.z + b.z) / 2,
      w: Math.hypot(a.x - b.x, a.z - b.z),
      h,
      d,
      angle: Math.atan2(b.z - a.z, b.x - a.x),
    });
  }
}
hedge(1.48, 0.65, -5.42, 303.4, -5.26, 311.52);
hedge(
  1.62,
  0.72,
  -5.25,
  313.89,
  -5.24,
  321.3,
  -5.93,
  323.46,
  -7.01,
  325.22,
  -8.81,
  326.81,
  -10.48,
  327.5,
  -15.2,
  327.51,
);
hedge(
  1.68,
  0.64,
  -21,
  339,
  -13.21,
  338.89,
  -10.26,
  338.96,
  -8.39,
  339.7,
  -6.84,
  341.18,
  -5.89,
  342.74,
  -5.26,
  345.26,
  -5.04,
  351.73,
);
hedge(1.68, 0.62, -5.02, 354.1, -4.94, 356.6);
hedge(1.12, 0.6, 7.58, 303.4, 7.62, 312.83);
hedge(0.83, 0.57, 7.64, 317.65, 7.67, 318.78);
hedge(1.07, 0.6, 7.74, 320.92, 7.91, 331.5, 26.8, 331.6);
hedge(1.58, 0.73, 30, 338.13, 8.07, 338.03, 8.06, 341.78);
hedge(0.89, 0.51, 8.08, 346.51, 8.08, 349.18);
hedge(1.18, 0.66, 8.09, 351.36, 8.09, 356.72);
export const esplanadeTrees = [
  [-8, 305.27, 5.41],
  [-13.68, 325.91, 5.8],
  [-8.37, 347.46, 6.41],
  [13.17, 306.87, 8.34],
  [17.31, 309.62, 7.14],
  [10.61, 309, 6.4],
  [10.72, 328.97, 4.02],
  [11.28, 353.79, 4.82],
].map(([u, v, h]) => ({ ...along(u, v), h }));
