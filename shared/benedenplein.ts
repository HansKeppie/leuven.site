import type { Site } from './livingCity.ts';

// Survey coordinates of the Kessel-Lo exit. Positive u runs from Leuven
// towards the lower square, v runs south along the tracks.
export const entrance = { x: 1142.87, z: -255.43, yaw: Math.atan2(38.38, 151.2) };
const c = Math.cos(entrance.yaw),
  s = Math.sin(entrance.yaw);
export const stationPoint = (u: number, v: number) => ({
  x: entrance.x + u * c + v * s,
  z: entrance.z - u * s + v * c,
});
export function stationLocal(x: number, z: number) {
  x -= entrance.x;
  z -= entrance.z;
  return { u: c * x - s * z, v: s * x + c * z };
}

// [distance, north wall, south wall, paving elevation]. End ramps
// blend into the existing terrain. Keep the two widths at the portal
// separate so the stone returns on both sides have square corners.
export const passage = [
  [-115, -3.36, 2.1, 0],
  [-106, -3.36, 2.1, 27.5],
  [-86, -3.36, 2.1, 24.8],
  [-82, -3.36, 3.36, 24.8],
  [0, -3.36, 3.36, 24.8],
] as const;
export const square = [
  [0, -14, 3.61, 24.8],
  [15, -18.95, 5.47, 24.86],
  [16, -19.28, 0.12, 24.91],
  [35, -30, -0.76, 25.89],
  [48, -35, -1.89, 26.38],
  [53, -35, -3.28, 26.73],
  [65, -34, -8.25, 28.04],
  [81, -28, -18.5, 30.03],
  [97, -28, -18.5, 0],
] as const;
export type Section = readonly [number, number, number, number];
export function stationBounds(u: number) {
  const line = u < 0 ? passage : square;
  if (u < line[0][0] || u > line[line.length - 1][0]) return;
  for (let i = 1; i < line.length; i++) {
    const [to, left, right, h] = line[i];
    if (u > to) continue;
    const [from, l, r, y] = line[i - 1];
    const t = (u - from) / (to - from);
    return {
      north: l + (left - l) * t,
      south: r + (right - r) * t,
      y: y + (h - y) * t,
      blend: !y ? 1 - t : !h ? t : 0,
    };
  }
}
export function stationHeight(x: number, z: number, terrain: number) {
  if (x < 1028 || x > 1241 || z < -310 || z > -220) return;
  const { u, v } = stationLocal(x, z);
  const at = stationBounds(u);
  if (!at || v < at.north || v > at.south) return;
  return at.y + at.blend * terrain;
}
export function passageOpen(u: number, v: number) {
  const at = stationBounds(u);
  if (!at) return;
  // Do not jump from the street onto the lower level at a retaining wall.
  if (v < at.north - 1.05 || v > at.south + 1.05) return;
  if (u < -114.1 || u > 96.1) return;
  if (u >= 0 && u < 0.68 && (v < -2.72 || v > 2.72)) return false;
  if (v < at.north + 0.67 || v > at.south - 0.67) return false;
  if (u < 0) return true;
}
export function stationCeiling(p: { x: number; y: number; z: number }) {
  if (p.x < 1050 || p.x > 1197 || p.z < -302 || p.z > -220) return false;
  const { u, v } = stationLocal(p.x, p.z);
  if (u >= -86.5 && u < 0.5 && Math.abs(v) < 3.7) return p.y > 28.22;
  const cross = u - 0.16 * v;
  return cross > 36.4 && cross < 51.6 && v < 0 && v > -36 && p.y > 28.5;
}

// Only routes on the elevated road and its parallel cycleway use the
// upper surface. The footpath crosses below both lanes.
export function onStationDeck({ x, z }: { x: number; z: number }) {
  if (x < 1160 || x > 1198 || z < -313 || z > -260) return false;
  const { u, v } = stationLocal(x, z);
  const across = u - 0.16 * v;
  return across > 36.4 && across < 51.8 && v >= -40.5 && v <= 1;
}

// Keep the centre of Martelarenlaan above the lower pedestrian route.
// The ramp ends retain the height of the existing street on each bank.
export function stationDeckRise(x: number, z: number) {
  if (x < 1160 || x > 1198 || z < -313 || z > -260) return 0;
  const { u, v } = stationLocal(x, z);
  const across = u - 0.16 * v;
  if (across < 36.4 || across > 51.8) return 0;
  return Math.round(23 * Math.max(0, Math.min(1, (-v - 2) / 11, (v + 35) / 11))) / 16;
}
const rack = (u: number, v: number, angle: number, seed: number): Site => {
  const { x, z } = stationPoint(u, v);
  return ['rack', x, z, entrance.yaw + angle, seed];
};
const squarePlanters = [
  [7.52, -9.72],
  [16.46, -14.13],
  [27.3, -20.14],
];
export const stationObstacles = [
  ...squarePlanters.map(([u, v]) => ({
    ...stationPoint(u, v),
    radius: 0.58,
    parts: [{ radius: 0.58, bottom: 0, top: 0.84 }],
  })),
  { ...stationPoint(57.34, -6.94), radius: 0.105, parts: [{ radius: 0.105, bottom: 0, top: 2.86 }] },
];
export const stationRacks: Site[] = [
  rack(52.54, -4.51, 1.98, 1),
  rack(54.79, -5.45, 1.98, 0),
  rack(66.46, -10.65, 2.14, 0),
  rack(68.42, -11.91, 2.14, 1),
  rack(70.38, -13.16, 2.14, 0),
  rack(72.34, -14.42, 2.14, 1),
];
