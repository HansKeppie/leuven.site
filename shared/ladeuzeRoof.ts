import { replaceBuildings } from './replaceBuildings.ts';
import type { Sections } from './tileCodec.ts';

// The long front opposite the Hooverplein side. Use the existing wall
// corners to keep the entrances on the pavement, including the small
// bend in the last two bays. Local d is positive towards the courtyard.
export const eastRow = { x: 440.5625, z: 98.1875, y: 0, yaw: -Math.atan2(30, 35.25) };
const c = Math.cos(eastRow.yaw),
  s = Math.sin(eastRow.yaw);
export function eastPoint(u: number, d: number) {
  return { x: eastRow.x + c * u - s * d, z: eastRow.z - s * u - c * d };
}

type Corner = [number, number];
const foot: Corner[] = [
  [0, 0],
  [46.29, 0],
  [58.11, -0.11],
  [70.2, -0.25],
  [70.4, 13.82],
  [58.27, 14.01],
  [46.9, 14.08],
  [46.95, 20.64],
  [0.15, 20.64],
];
const crest: Corner[] = [
  [2.45, 3.04],
  [46.29, 3.04],
  [58.11, 2.93],
  [67.36, 2.79],
  [67.51, 13.83],
  [58.27, 14.01],
  [46.9, 14.08],
  [46.95, 14.43],
  [2.45, 14.43],
];
const rear: Corner[] = [
  [0.15, 20.64],
  [46.95, 20.64],
  [47.4, 27.3],
  [17, 27.7],
  [0.22, 27.7],
];
const annex: Corner[] = [
  [0.22, 27.7],
  [17, 27.7],
  [16.9, 36],
  [0.23, 36],
];
const lane: Corner[] = [
  [0.23, 36],
  [16.9, 36],
  [16.8, 45.55],
  [0.23, 45.1],
];

// Rebuild both levels from the same footprint and DSM cross sections.
// The old hip stretched over the courtyard and hid the low service roof.
export function ladeuzeRoof(tile: Sections) {
  const { p, a, i, info } = tile;
  if (!p || !a || !i) return;
  const old = new Uint8Array(p.length / 4);
  const found = new Set<number>();
  for (let j = 0; j < p.length; j += 4) {
    const seed = a[j + 1];
    if (seed !== 209 && seed !== 110 && seed !== 98) continue;
    const x = 500 + p[j] / 16,
      z = 500 + p[j + 2] / 16;
    const u = c * (x - eastRow.x) - s * (z - eastRow.z),
      d = -s * (x - eastRow.x) - c * (z - eastRow.z);
    if (u < -0.2 || u > 71 || d < -0.5 || d > 46.5) continue;
    if (
      (seed === 209 && x === 440.5625 && z === 98.1875) ||
      (seed === 110 && x === 475.8125 && z === 128.1875) ||
      (seed === 98 && x === 493.875 && z === 143.875)
    )
      found.add(seed);
    old[j / 4] = 1;
  }
  if (found.size !== 3) return;
  const positions: number[] = [],
    attrs: number[] = [],
    indices: number[] = [];
  function point([u, d]: Corner, y: number, roof = false) {
    const { x, z } = eastPoint(u, d);
    const k = (p.length + positions.length) / 4;
    positions.push(
      Math.round(16 * (x - 500)),
      Math.round(16 * y),
      Math.round(16 * (z - 500)),
      Math.round(8 * (y - 32.25)),
    );
    attrs.push(2, roof ? 101 : 86, 22, roof ? 32 : 0);
    return k;
  }
  function face(...corners: number[]) {
    for (let j = 2; j < corners.length; j++) indices.push(corners[0], corners[j - 1], corners[j]);
  }
  function connect(low: number[], high: number[]) {
    for (let n = 0; n < low.length; n++) {
      const k = (n + 1) % low.length;
      face(low[n], low[k], high[k], high[n]);
    }
  }
  function walls(ring: Corner[], h: number) {
    connect(
      ring.map((q) => point(q, 28)),
      ring.map((q) => point(q, h)),
    );
  }
  walls(foot, 48.25);
  const high = crest.map((q) => point(q, 54.75, true));
  connect(
    foot.map((q) => point(q, 48.25, true)),
    high,
  );
  // Split at the step in the courtyard wall, keeping all triangles inside.
  face(high[0], high[1], high[6]);
  face(high[0], high[6], high[7], high[8]);
  for (let j = 1; j <= 2; j++) face(high[j], high[j + 1], high[6 - j], high[7 - j]);
  for (const [ring, h] of [
    [rear, 37.4375],
    [annex, 37.25],
    [lane, 45.5],
  ] as const) {
    walls(ring, h);
    face(...ring.map((q) => point(q, h, true)));
  }
  if (info)
    for (let j = 0; j < info.length; j += 7) {
      if (
        [
          [-238, 1487, -23, 1744],
          [-97, 1456, -24, 1529],
          [-61, 1425, 12, 1499],
        ].some((b) => b.every((v, k) => info[j + k] === v))
      )
        info[j + 5] = 219;
    }
  replaceBuildings(tile, old, positions, attrs, indices);
}
