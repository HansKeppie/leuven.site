import type { Fixture } from './game.ts';
import { contains } from './polygon.ts';
import type { Sections } from './tileCodec.ts';

// Winter layout on the GRB grass perimeter, from 's-Meiersstraat to the
// Pauscollege. Each row begins at its outer end on the west footpath.
export const schoolLawn = [
  67.21, 270.36, 90.12, 241.09, 93.98, 236.22, 94.52, 236.15, 112.85, 250.87, 113.3, 252.79, 110.44, 257.86, 93.2,
  282.86, 90.11, 287.34, 80.83, 287.6, 69.56, 278.63,
];
export const atCollege = (x: number, z: number) =>
  Math.abs(x - 90) < 24 && Math.abs(z - 262) < 27 && contains(schoolLawn, x, z);
export const collegeRows = [
  { name: 'Geometria', x: 73.22, z: 263.84, yaw: -0.436, length: 6.42 },
  { name: 'Aritmetica', x: 78.39, z: 259.33, yaw: -0.381, length: 7.54 },
  { name: 'Musica', x: 82.41, z: 253.98, yaw: -0.401, length: 5.26 },
  { name: 'Retorica', x: 85.49, z: 248.74, yaw: -0.391, length: 7.57 },
];
export type CollegeRow = (typeof collegeRows)[number];
export function collegePoint(row: CollegeRow, u: number, d = 0) {
  const { x, z, yaw } = row,
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  return { x: x + u * c + d * s, z: z - u * s + d * c, yaw };
}
export function schoolSites(floor: (x: number, z: number) => number) {
  return collegeRows.map((row) => {
    const end = collegePoint(row, row.length);
    return { ...row, rotation: row.yaw, rise: (2 * (floor(end.x, end.z) - floor(row.x, row.z))) / row.length };
  });
}
const backs = (row: CollegeRow) => [1.49, 2.25, row.length - 1.42, row.length - 0.68];
export function schoolSeats() {
  return collegeRows.flatMap((row) =>
    backs(row).map((u, j) => ({
      ...collegePoint(row, u, 0.074),
      bench: true,
      occupied: false,
      reserved: j === 1 || j === 2,
    })),
  );
}

// Restore the north row beyond the old block. Retain the mature trees on
// the west and east edges and the two guards alongside the approach.
export const collegeTrees = [
  [94.69, 239.82],
  [98.29, 242.66],
  [102.38, 245.63],
  [106.41, 248.77],
  [110.18, 251.81],
];
export function schoolTrees(data: Int16Array, terrain: (x: number, z: number) => number) {
  const trees = new Int16Array(data.length + 4 * collegeTrees.length);
  let n = 0;
  for (let j = 0; j < data.length; j += 4) {
    const x = 500 + data[j] / 16,
      z = 500 + data[j + 2] / 16;
    // The old generated row ran across the kiosk footprint.
    if ((x === 95.8125 && z === 246.25) || (x === 100.5625 && z === 249.625) || (x === 105.25 && z === 253)) continue;
    trees.set(data.subarray(j, j + 4), n);
    n += 4;
  }
  for (const [i, [x, z]] of collegeTrees.entries()) {
    trees.set(
      [Math.round(16 * (x - 500)), Math.round(terrain(x, z) * 16), Math.round(16 * (z - 500)), 109 + (i % 3) * 9],
      n,
    );
    n += 4;
  }
  return trees.subarray(0, n);
}
export function schoolFixtures() {
  const all: Fixture[] = [];
  for (const row of collegeRows) {
    const seats = backs(row);
    const n = Math.ceil((row.length - 0.58) / 0.32);
    for (let j = 0; j <= n; j++) {
      const u = 0.29 + (j * (row.length - 0.58)) / n;
      const radius = 0.359;
      let top = 0.476;
      if (u > 0.9 && u < 2.82) top = 0.712;
      if (seats.some((seat) => Math.abs(seat - u) < 0.35)) top = 0.943;
      if (row.name === 'Retorica' && u < 1.05) top = 2.012;
      if (row.name === 'Musica' && u < 0.83) top = 1.494;
      if (row.name === 'Geometria' && u < 0.5) top = 1.524;
      all.push({ ...collegePoint(row, u), radius, parts: [{ radius, bottom: 0, top }] });
    }
  }
  for (const [x, z] of collegeTrees) all.push({ x, z, radius: 0.29, parts: [{ radius: 0.29, bottom: 0, top: 4.7 }] });
  return all;
}

// The baked summer kiosk appears as a solid single-storey house. The
// non-event lawn is continuous here in the winter orthophoto and GRB.
export const kiosk = { x: 98.17, z: 250.34 };
export function kioskLocal(x: number, z: number) {
  const dx = x - kiosk.x,
    dz = z - kiosk.z;
  return { u: 0.871 * dx + 0.491 * dz, v: -0.491 * dx + 0.871 * dz };
}
export function clearKiosk(s: Sections) {
  const { p, a, i, info } = s;
  if (!p || !a || !i) return;
  const old = new Set<number>();
  for (let j = 0; j < p.length; j += 4) {
    if (a[j] !== 0 || a[j + 1] !== 25 || a[j + 2] !== 3) continue;
    const { u, v } = kioskLocal(500 + p[j] / 16, 500 + p[j + 2] / 16);
    if (Math.abs(Math.abs(u) - 5.29) < 0.09 && Math.abs(Math.abs(v) - 5.16) < 0.09) old.add(j / 4);
  }
  if (old.size !== 12) return;
  let at = 0;
  for (let j = 0; j < i.length; j += 3) {
    if (old.has(i[j])) continue;
    i[at++] = i[j];
    i[at++] = i[j + 1];
    i[at++] = i[j + 2];
  }
  s.i = i.subarray(0, at);
  if (info)
    for (let k = 0; k < info.length; k += 7) {
      if (info[k] === -1636 && info[k + 1] === 970 && info[k + 2] === -1579 && info[k + 3] === 1027) {
        info[k + 4] = info[k + 5] = -32768;
        break;
      }
    }
}
