import { streetFace } from './streetFace.ts';
import { fitStreetRoof } from './streetRoof.ts';
import type { Sections } from './tileCodec.ts';

// The wall runs from left to right when seen from the street. The
// extra corner identifies the block in both versions of tile 2_-2.
// Elevations are relative to the pavement midway along each wall.
export function philipsHouse(
  number: number,
  left: number[],
  right: number[],
  corner: number[],
  key: number,
  base: number,
  eaves: number,
  peak: number,
  rotate: boolean,
  door: number,
  garage: number,
  brick: string,
  frame: string,
) {
  return {
    ...streetFace(left[0], left[1], right[0], right[1], base),
    number,
    corner,
    key,
    eaves,
    peak,
    rotate,
    door,
    garage,
    brick,
    frame,
  };
}
const ivory = '#e9e3ce',
  slate = '#353e43',
  bronze = '#574a3e',
  chalk = '#dad9cf';
export const philipsHomes = [
  // West side. No. 20 has a flat roof with a low parapet.
  philipsHouse(
    20,
    [2201.0625, 1356.1875],
    [2206.4375, 1343.8125],
    [2181.3125, 1347.625],
    104,
    42,
    6.5625,
    6.5625,
    false,
    -1.62,
    0,
    '#97553d',
    slate,
  ),
  philipsHouse(
    16,
    [2217.8125, 1332.125],
    [2222.875, 1319.5625],
    [2217.8125, 1332.125],
    117,
    42.625,
    6.75,
    10.8125,
    false,
    0.64,
    -4.32,
    '#974930',
    ivory,
  ),
  philipsHouse(
    14,
    [2228.6875, 1311.3125],
    [2234.375, 1297.8125],
    [2234.375, 1297.8125],
    183,
    43.3125,
    5.875,
    9.25,
    true,
    -1.7,
    4.4,
    '#c7af86',
    bronze,
  ),
  philipsHouse(
    12,
    [2239.9375, 1293.0625],
    [2245.6875, 1280.375],
    [2226.5, 1287],
    192,
    43.8125,
    5.75,
    9.375,
    false,
    -0.86,
    4.8,
    '#99523b',
    slate,
  ),
  philipsHouse(
    4,
    [2260.125, 1250.9375],
    [2266.4375, 1237.6875],
    [2253.625, 1231.5625],
    109,
    45,
    4.25,
    7.625,
    false,
    -0.55,
    -4.85,
    '#ac6549',
    ivory,
  ),
  philipsHouse(
    2,
    [2272.375, 1230.375],
    [2277.8125, 1219.0625],
    [2260.25, 1224.625],
    163,
    45.5625,
    5.875,
    9.25,
    true,
    0.63,
    -3.78,
    '#b36346',
    ivory,
  ),
  // East side. The stepped footprints at 1 and 5 retain their flat caps.
  philipsHouse(
    1,
    [2309.625, 1192.8125],
    [2302, 1214.875],
    [2302, 1214.875],
    239,
    46.9375,
    9.125,
    9.125,
    false,
    -1.52,
    6.3,
    chalk,
    slate,
  ),
  philipsHouse(
    5,
    [2301.625, 1238.8125],
    [2295.0625, 1252.125],
    [2304.5, 1240.1875],
    105,
    45.625,
    8.5,
    8.5,
    false,
    1.46,
    0,
    '#b6ad98',
    bronze,
  ),
  philipsHouse(
    9,
    [2283, 1267.1875],
    [2276.0625, 1282.3125],
    [2288.75, 1288.125],
    254,
    44.8125,
    6.375,
    9.875,
    false,
    -0.25,
    5.36,
    chalk,
    slate,
  ),
  philipsHouse(
    15,
    [2258.5, 1307.6875],
    [2254.25, 1317.625],
    [2254.25, 1317.625],
    119,
    43.5625,
    6,
    9.5,
    true,
    -2.16,
    3.19,
    '#9b5135',
    bronze,
  ),
  philipsHouse(
    17,
    [2250.6875, 1322.875],
    [2245.5625, 1334.875],
    [2263.5625, 1328.375],
    21,
    42.9375,
    5.375,
    8.5,
    true,
    0.68,
    0,
    '#c07a50',
    slate,
  ),
  philipsHouse(
    21,
    [2243, 1338.625],
    [2237.0625, 1350.25],
    [2243, 1338.625],
    1,
    42.4375,
    5.8125,
    9.375,
    false,
    -1.18,
    4.28,
    '#914733',
    ivory,
  ),
  philipsHouse(
    23,
    [2234.4375, 1354.125],
    [2228.8125, 1366.6875],
    [2234.4375, 1354.125],
    0,
    41.6875,
    5.4375,
    8,
    false,
    1.78,
    -4.25,
    '#d0b592',
    slate,
  ),
  philipsHouse(
    25,
    [2226.6875, 1373.25],
    [2219.5, 1388.6875],
    [2226.6875, 1373.25],
    131,
    41,
    5.75,
    7.8125,
    false,
    0.91,
    -5.7,
    '#994d34',
    ivory,
  ),
];
export type PhilipsHome = (typeof philipsHomes)[number];

export function philipsRoofs(s: Sections) {
  const { p, a, info } = s;
  if (!p || !a) return;
  const pending = new Map(philipsHomes.map((home) => [home.key, home]));
  for (let j = 0; j < p.length && pending.size; j += 4) {
    if (p[j + 3] >= 0) continue;
    const house = pending.get(a[j + 1]);
    if (!house) continue;
    const { corner, number, base, eaves, peak, rotate } = house;
    // At medium detail both stepped polygons simplify to rectangles.
    const [x, z] = !info && number === 1 ? [2318.6875, 1220.625] : !info && number === 5 ? [2305.5, 1231] : corner;
    if (p[j] !== 16 * (x - 2500) || p[j + 2] !== 16 * (z - 1500)) continue;
    const n = !info ? 4 : number === 1 ? 6 : number === 5 ? 8 : 4;
    if (p[j + 4 * n] !== p[j] || p[j + 4 * n + 2] !== p[j + 2] || p[j + 4 * n + 3] <= 0) continue;
    fitStreetRoof(s, j, base, eaves, peak - eaves, rotate, n);
    // Continue the brick around the corners. The pale rendered blocks
    // use a plaster material on the sides as well as the front.
    const count = info && n === 4 ? 10 : 3 * n;
    for (let k = j; k < j + count * 4; k += 4) {
      a[k] = house.brick === chalk ? 3 : 1;
      if (house.brick === chalk) a[k + 1] = 234;
    }
    pending.delete(house.key);
  }
}
