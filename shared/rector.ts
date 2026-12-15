import type { Site } from './livingCity.ts';

// Rector De Somerplein in metres east/south. The bus route shapes follow
// an older centre line here. Leave the chainage of each boarding stop alone
// and ease both running lanes across to the kerbs at the curved atrium.
const alignments = [
  // x, eastbound towards A, westbound past the atrium
  [115, 0, 0],
  [123, 1.06, 1.41],
  [134, 1.98, 1.97],
  [144, 2.64, 1.84],
  [155, 3.48, 1.1],
  [165, 3.84, 1.45],
  [186, 4.6, 2.23],
  [193, 3.56, 2.49],
  [201, 2.56, 2.56],
  [211, 2.28, 2.28],
  [233, 0, 0],
];

export function rectorLane(x: number, z: number, heading: number) {
  if (x <= 115 || x >= 233 || z < 38 || z > 78) return 0;
  const col = heading > 0 ? 1 : 2;
  for (let i = 1; i < alignments.length; i++) {
    const a = alignments[i - 1],
      b = alignments[i];
    if (x > b[0]) continue;
    return a[col] + ((b[col] - a[col]) * (x - a[0])) / (b[0] - a[0]);
  }
  return 0;
}

// Cross sections of the GRB WGO pedestrian boundaries, spliced into the
// existing asphalt at the church and the entrance to Bondgenotenlaan.
// Each row holds x and the north and south edges at that easting.
export const rectorEdges = [
  [115.18, 52.32, 64.8],
  [117.41, 54.57, 67.66],
  [122.43, 60.83, 72.01],
  [127.76, 64.56, 75.4],
  [133.41, 66.73, 77.51],
  [139.24, 67.67, 78.26],
  [143.44, 67.31, 78.01],
  [147.25, 66.98, 77.14],
  [154.96, 64.97, 75.39],
  [194.55, 54.65, 65.1],
  [198.63, 53.6, 61.05],
  [208.43, 51.25, 58.13],
] as const;
export function rectorPaving(x: number, z: number) {
  if (x < 115.18 || x > 208.43 || z < 50 || z > 94) return;
  for (let i = 1; i < rectorEdges.length; i++) {
    const [u, n, s] = rectorEdges[i - 1],
      [v, m, t] = rectorEdges[i];
    if (x > v) continue;
    const f = (x - u) / (v - u);
    const north = n + (m - n) * f,
      south = s + (t - s) * f;
    if (z < north - 0.15 || z > south + 6.6) return;
    return z < north || z > south ? 'path' : 'street';
  }
}

export const rectorShelter = 1521247467;
export const windbreak: [number, number][] = [
  [146.8, 79.27],
  [150.81, 84.04],
  [156.66, 80.65],
  [164.47, 77.35],
  [174.17, 74.32],
  [182.18, 72.55],
  [186.12, 71.69],
];
export const rectorSeats = [
  { x: 157.57, z: 76.51, yaw: -2.799 },
  { x: 160.04, z: 75.62, yaw: -2.799 },
  { x: 166.54, z: 74.17, yaw: -2.961 },
  { x: 169.54, z: 73.61, yaw: -2.961 },
  { x: 174.41, z: 72.71, yaw: -2.94 },
  { x: 180.04, z: 71.5, yaw: -2.94 },
];

// The street furniture generator uses the old bus lane edge. Put its
// two bins together by the windbreak, on the mapped bin locations.
export function rectorFurniture(site: Site): Site {
  const [kind, x, z, , seed] = site;
  if (kind === 'litterBin') {
    if (x === 184.04 && z === 65.25) return [kind, 159.39, 77.85, -2.8, seed];
    if (x === 190.13 && z === 66.67) return [kind, 159.88, 77.61, -2.8, seed];
  }
  return site;
}

// The zebra where Bondgenotenlaan meets the square. Use its position
// and heading from dressing.json for the paving, signs and traffic.
export const rectorZebra = { x: 204, z: 55.98, yaw: -2.859 };
const east = -Math.cos(rectorZebra.yaw), south = -Math.sin(rectorZebra.yaw);
export function zebraPoint(along: number, across: number): [number, number] {
  return [rectorZebra.x + along * east + across * south, rectorZebra.z - along * south + across * east];
}
export function zebraLocal({ x, z }: { x: number; z: number }) {
  const dx = x - rectorZebra.x, dz = z - rectorZebra.z;
  return { along: dx * east - dz * south, across: dx * south + dz * east };
}
// Place both signs beside the tactile strips, facing approaching traffic.
export const rectorSigns = [
  [...zebraPoint(2.4, -4.2), rectorZebra.yaw + 1.5 * Math.PI],
  [...zebraPoint(-2.4, 4.55), rectorZebra.yaw + Math.PI / 2],
] as const;
