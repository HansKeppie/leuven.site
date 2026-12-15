import { fitStreetRoof, foldStreetRoofs } from './streetRoof.ts';
import type { Sections } from './tileCodec.ts';

// Fronts follow the 1/16 m outlines in the two tiles that meet at z=2000.
// The viewer stands on the positive local Z side of the wall. Heights are
// above the surveyed pavement, with a common eave for adjoining terraces.
function home(
  number: number,
  key: number,
  base: number,
  eaves: number,
  peak: number,
  front: number[],
  depth: number,
  door: number,
  style: 'brick' | 'cream' | 'red' | 'sand' | 'brown',
  roof: 'gable' | 'hip' | 'front' | 'fold' = 'gable',
) {
  const [x, z, u, v] = front;
  const angle = Math.atan2(z - v, u - x);
  return {
    number,
    key,
    base,
    eaves,
    peak,
    x: 4100 + (x + u) / 2,
    z: 2000 + (z + v) / 2,
    angle,
    width: Math.hypot(u - x, v - z),
    depth,
    door,
    style,
    roof,
    firstX: 4100 + x,
    firstZ: 2000 + z,
  };
}
export const centreHomes = [
  home(38, 36, 48.25, 6.125, 9.5, [42.9375, 18.5625, 49.5, 18.125], 8.75, 43.91, 'brown'),
  home(36, 120, 48.375, 5.875, 9.375, [53.9375, 12.125, 60.5625, 11.6875], 9.19, 55, 'red'),
  home(34, 196, 48.4375, 5.8125, 9.3125, [60.5625, 11.75, 71.1875, 11], 9.77, 66.94, 'brick'),
  home(32, 92, 48.5625, 3.8125, 7.9375, [75.25, 9.1875, 88.5625, 8.375], 11.13, 79.96, 'cream', 'front'),
  home(30, 39, 48.6875, 3.625, 8.75, [92.5, 6.0625, 101.875, 5.1875], 9.56, 98.61, 'cream', 'front'),
  home(28, 96, 48.8125, 3.6875, 8.3125, [110.5, 5.0625, 120.9375, 4.5], 10.46, 114.04, 'red'),
  home(26, 225, 48.9375, 6.25, 9.625, [128, 13.625, 139.6875, 12.8125], 8.64, 129.35, 'brown'),
  home(22, 70, 49, 6.1875, 9.5625, [141.8125, 12.8125, 147.125, 12.5], 8.94, 142.89, 'brick'),
  home(20, 72, 49.1875, 6.125, 10.4375, [154.25, 6.4375, 167.0625, 5.625], 9.27, 158, 'cream', 'hip'),
  home(18, 50, 49.3125, 6, 9.875, [169.5, 8.75, 194.8125, 9.0625], 16.25, 184.72, 'red', 'hip'),
  home(16, 49, 49.5, 3.375, 6.375, [199.75, 7.1875, 210.3125, 6.25], 9.61, 204.16, 'brown'),
  home(6, 62, 49.625, 9.1875, 12.625, [209.9375, 3.6875, 224.875, 1.5], 15.91, 212.78, 'sand'),
  home(2, 183, 50, 9.375, 12.9375, [245.4375, 0.375, 262.875, -2.0625], 12.31, 251.52, 'sand', 'hip'),
  home(45, 228, 48.1875, 6.125, 9.9375, [25.375, 37.0625, 16.75, 37.0625], 14.5, 22.72, 'brick', 'hip'),
  home(43, 160, 48.25, 6.125, 9.625, [41, 36.8125, 31.6875, 36.9375], 9.13, 33.48, 'sand'),
  home(41, 241, 48.25, 6.125, 9.625, [49.4375, 36.6875, 40.9375, 36.8125], 9.13, 44.95, 'red'),
  home(33, 50, 48.625, 3.1875, 6, [99.3125, 31.6875, 93.875, 32.25], 16.19, 100.85, 'red', 'fold'),
  home(31, 43, 48.8125, 3.1875, 6.125, [122.5, 30.8125, 110.9375, 31.625], 14.91, 115.76, 'brick', 'hip'),
  home(29, 21, 48.875, 6.125, 10, [142.0625, 32.25, 131.75, 32.875], 7.56, 133.95, 'brown'),
  home(27, 112, 48.875, 6.125, 10, [152.75, 31.5, 142.0625, 32.1875], 7.87, 147.61, 'brown'),
];
export type CentreHome = (typeof centreHomes)[number];

// The tile shares a roof across the party wall. Split the elevations at
// the GRB corner and leave the narrow garage between 24 and 22.
export const centreFrontages = centreHomes.flatMap((h) =>
  h.number === 26
    ? [
        home(26, h.key, h.base, h.eaves, h.peak, [128, 13.625, 134.0625, 13.1875], h.depth, 129.35, 'red'),
        home(24, h.key, h.base, h.eaves, h.peak, [134.0625, 13.1875, 139.6875, 12.8125], h.depth, 138.53, 'brick'),
      ]
    : [h],
);
export const garageWidth = 2.125;

export function centreRoofs(tile: Sections, cz: number) {
  const { p, a, info } = tile;
  if (!p || !a) return;

  // Match an actual front corner, rather than a vertex index or a material
  // alone. The six-sided bungalow has a rectangular medium-detail footprint.
  const homes = new Map(
    centreHomes.map((h) => {
      const x = !info && h.roof === 'fold' ? 4193.875 : h.firstX;
      const z = !info && h.roof === 'fold' ? 2032.25 : h.firstZ;
      return [(x - 4500) * 16 * 65536 + (z - cz) * 16, h];
    }),
  );
  for (let k = 0; k < p.length; k += 4) {
    if (p[k + 3] >= 0) continue;
    const key = p[k] * 65536 + p[k + 2],
      h = homes.get(key);
    if (!h || a[k + 1] !== h.key) continue;
    let j = k;
    while (j > 0 && p[j - 1] < 0 && a[j - 3] === h.key) j -= 4;
    const n = info && h.roof === 'fold' ? 6 : 4,
      count = info && n === 4 ? 10 : n * 3;
    if (p[j + n * 4] !== p[j] || p[j + n * 4 + 2] !== p[j + 2] || a[j + count * 4 - 3] !== h.key) continue;
    // Two white gables face the road, with the ridge running back into the garden.
    const across = Math.abs(p[j + 32] - p[j + 36]) < Math.abs(p[j + 34] - p[j + 38]);
    const rotate = !!info && n === 4 && across !== (h.roof === 'front');
    fitStreetRoof(tile, j, h.base, h.eaves, h.peak - h.eaves, rotate, n);
    if (n === 6) tile.i = bungalowHip(tile, j, h);
    else if (info) {
      // The first ridge end belongs to eave corners 1 and 2, including
      // on the south side where the outline runs east to west.
      const scale = h.roof === 'hip' ? Math.max(1.7, h.width - h.depth * 0.72) / h.width : 1;
      for (const axis of [0, 2]) {
        const a = (p[j + 4 + axis] + p[j + 8 + axis]) / 2;
        const b = (p[j + axis] + p[j + 12 + axis]) / 2;
        p[j + 32 + axis] = Math.round((a + b + (a - b) * scale) / 2);
        p[j + 36 + axis] = Math.round((a + b - (a - b) * scale) / 2);
      }
    }
    for (let i = j; i < j + count * 4; i += 4) {
      a[i] = h.style === 'cream' ? 4 : 1;
      a[i + 1] = [18, 32, 33, 36].includes(h.number)
        ? 121
        : [6, 26, 27, 28, 29, 30].includes(h.number) || h.style === 'cream'
          ? 125
          : 142;
    }
    homes.delete(key);
  }
  workshop(tile, cz);
}

// The bungalow has a recessed wing. Keep the whole eave level and reuse
// four spare cap vertices for the two short ridges. The lower ridge meets
// the main roof at the valley behind the garage, clear of the front door.
function bungalowHip({ p, i }: Sections, j: number, home: CentreHome) {
  const edge = j / 4 + 6,
    cap = edge + 6;
  for (let k = 0; k < 6; k++) {
    p[(edge + k) * 4 + 1] = Math.round(16 * (home.base + home.eaves));
    p[(edge + k) * 4 + 3] = Math.round(8 * home.eaves);
  }
  const rise = home.peak - home.eaves;
  const c = Math.cos(home.angle),
    s = Math.sin(home.angle);
  for (const [k, [u, d, y]] of [
    [6.05, 8.81, rise],
    [6.05, 10.14, rise],
    [2.73, 2.73, rise * 0.45],
    [2.73, 5.49, rise * 0.45],
  ].entries()) {
    const v = (cap + k) * 4;
    p[v] = p[j + 4] - Math.round(16 * (u * c + d * s));
    p[v + 2] = p[j + 6] + Math.round(16 * (u * s - d * c));
    p[v + 1] = Math.round(16 * (home.base + home.eaves + y));
    p[v + 3] = Math.round(8 * (home.eaves + y));
  }
  const faces = [
    0, 1, 8, 1, 2, 7, 1, 7, 6, 1, 6, 9, 1, 9, 8, 2, 3, 7, 3, 4, 6, 3, 6, 7, 4, 5, 9, 4, 9, 6, 5, 0, 8, 5, 8, 9,
  ];
  const index = new Uint32Array(i.length + faces.length - 12);
  let next = 0;
  for (let k = 0; k < i.length; k += 3) {
    if (i[k] >= cap && i[k] < cap + 6) continue;
    for (let d = 0; d < 3; d++) index[next++] = i[k + d];
  }
  index.set(
    faces.map((k) => edge + k),
    next,
  );
  return index;
}

// The flat, four-corner workshop uses separate cap vertices at both
// resolutions. Keep the broad blank gable against the street.
function workshop(tile: Sections, cz: number) {
  const { p, a, info } = tile;
  if (cz !== 2500) return;
  for (let j = 0; j < p.length - 47; j += 4) {
    if (
      a[j + 1] !== 34 ||
      p[j + 3] >= 0 ||
      p[j] !== 16 * ((info ? 4183.1875 : 4175.625) - 4500) ||
      p[j + 2] !== 16 * ((info ? 2027.25 : 2028.125) - cz)
    )
      continue;
    const base = 48.5,
      eaves = 3.125,
      peak = 4.875;
    for (let k = j; k < j + 48; k += 4) {
      a[k] = 1;
      a[k + 1] = 121;
      if (k < j + 16) continue;
      const h = info ? eaves : eaves + 0.42 * (peak - eaves);
      p[k + 1] = Math.round((base + h) * 16);
      p[k + 3] = Math.round(h * 8);
    }
    if (info) foldStreetRoofs(tile, [{ j, n: 4, angle: Math.atan2(0.875, 7.5625), base, eaves, peak, rotate: false }]);
    return;
  }
}
