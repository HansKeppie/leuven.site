import { korbeekRoofs } from './korbeekRoofs.ts';
import { house77a, hofX, hofZ } from './vengerhof.ts';
import { bendX, bendZ, bendHouses } from './oudebaanBend.ts';
import { rondX, rondZ, rondHouses } from './rondelaan.ts';
import type { Sections } from './tileCodec.ts';
import { cornerHouses, rx, rz } from './rozenlaan.ts';

// Southern street wall, west to east. Front corners coincide with the
// 1/16 m Overture outlines. Heights use the difference between the
// Flemish surface and terrain surveys, snapped to the same grid.
export const southFronts = [
  {
    number: 9,
    key: 166,
    x: 4296.1875,
    z: 2025.125,
    endX: 4312.4375,
    endZ: 2023.75,
    base: 49.25,
    eaves: 6.375,
    rise: 4.5,
  },
  {
    number: 7,
    key: 203,
    x: 4315.375,
    z: 2017.5,
    endX: 4331.3125,
    endZ: 2015.8125,
    base: 49.5,
    eaves: 6.375,
    rise: 4.375,
  },
  { number: 5, key: 161, x: 4340, z: 2013, endX: 4346.125, endZ: 2012.4375, base: 49.75, eaves: 6.625, rise: 4.5 },
  {
    number: 3,
    key: 121,
    x: 4346.125,
    z: 2012.4375,
    endX: 4352.3125,
    endZ: 2011.9375,
    base: 49.75,
    eaves: 6.625,
    rise: 4.5,
  },
];
export type SouthFront = (typeof southFronts)[number];

// Door landings join the existing paved drive and the entrance at the
// pavement. Keep the setback in front of the western block planted.
export const entrancePaths = [
  [4307.5, 2017.6, 4309.0, 2017.48, 4309.68, 2024.25, 4308.18, 2024.4],
  [4317.55, 2016.2, 4319.4, 2016, 4319.59, 2017.48, 4317.72, 2017.65],
];

const turns = [
  house77a,
  ...bendHouses.map((h) => ({ ...h, x: bendX + h.x, z: bendZ + h.z })),
  ...cornerHouses.map((h) => ({ ...h, x: rx + h.x, z: rz + h.z })),
  ...rondHouses.map((h) => ({ ...h, x: rondX + h.x, z: rondZ + h.z })),
];
// At Vengerstraat 100 the baked rectangular roof also has four walls
// reaching down into the pavement. Keep the six-corner ground floor and
// seat the hip on top of it. The medium tile has just the enclosing box.
function setback(p: Int16Array, j: number, detailed: boolean) {
  const point = (i: number, x: number, z: number) => {
    p[j + i * 4] = (bendX + x - 3500) * 16;
    p[j + i * 4 + 2] = (bendZ + z - 2500) * 16;
  };
  if (!detailed) {
    for (const i of [0, 4, 8]) {
      point(i, -27.1875, 26.1875);
      point(i + 1, -39.1875, 27.25);
    }
    return;
  }
  for (const i of [18, 22]) {
    point(i, -31.8125, 31.9375);
    point(i + 1, -38.625, 27.625);
    point(i + 2, -41.875, 32.8125);
    point(i + 3, -35, 36.875);
    for (let k = i; k < i + 4; k++) {
      p[j + k * 4 + 1] = p[j + 6 * 4 + 1] + (i === 18 ? -2 : 2);
      p[j + k * 4 + 3] = p[j + 6 * 4 + 3] + (i === 18 ? -1 : 1);
    }
  }
  point(26, -38.8125, 31);
  point(27, -34.8125, 33.5);
}
export function oudebaanRoofs({ p, a, info }: Sections, cx = 4500) {
  if (!p || !a) return;
  if (cx === 4500) korbeekRoofs({ p, a, info });
  for (let j = 0; j < p.length; j += 4) {
    if (p[j + 3] >= 0 || p[j + 2] > -6000 || (a[j] !== 0 && a[j] !== 3)) continue;
    if (
      cx === 3500 &&
      a[j + 1] === 169 &&
      p[j] === (info ? 410.8125 : 427.625) * 16 &&
      p[j + 2] === (info ? -402.75 : -402.0625) * 16 &&
      a[j + (info ? 27 : 11) * 4 + 1] === 169
    ) {
      setback(p, j, !!info);
      continue;
    }
    if (
      cx === 3500 &&
      a[j + 1] === 120 &&
      p[j] === (info ? 367.125 : 365.4375) * 16 &&
      p[j + 2] === (info ? -401.25 : -379.6875) * 16 &&
      a[j + (info ? 27 : 11) * 4 + 1] === 120
    ) {
      // 77 has an L-shaped wall under the enclosing roof rectangle.
      // The pitched roof belongs over the rear wing, clear of the drive.
      if (info) {
        const rear = [
          [5.5, 40.3125],
          [12.0625, 28.4375],
          [-0.875, 21.3125],
          [-7.4375, 33.1875],
        ];
        const hip = [
          [3.94, 25.18],
          [0.69, 35.88],
        ];
        for (const [i, [x, z]] of [...rear, ...rear, ...hip].entries()) {
          const t = j + 4 * (18 + i);
          p[t] = Math.round((hofX - 3500 + x) * 16);
          p[t + 2] = Math.round((hofZ - 2500 + z) * 16);
          const height = i < 4 ? 3.375 : i < 8 ? 3.625 : 6.5;
          p[t + 1] = (47.0625 + height) * 16;
          p[t + 3] = height * 8;
        }
        for (let i = 0; i < info.length; i += 7)
          if (info[i] === 1410 && info[i + 3] === 1616) info[i + 5] = Math.round(53.5625 * 4);
      } else {
        for (let i = 4; i < 12; i++) {
          p[j + i * 4 + 1] = 52 * 16;
          p[j + i * 4 + 3] = 39;
        }
      }
      continue;
    }
    // A material seed can recur. Check the original footprint as well.
    const house =
      cx === 3500 || p[j] < -6000
        ? turns.find((h) => h.key === a[j + 1] && p[j] === (h.x - cx) * 16 && p[j + 2] === (h.z - 2500) * 16)
        : southFronts.find((h) => {
            if (h.key !== a[j + 1]) return false;
            const front = j + (h.number < 7 ? 8 : 4);
            return Math.abs(p[front] - (h.x - cx) * 16) <= 1 && p[front + 2] === (h.z - 2500) * 16;
          });
    if (!house) continue;
    const end = j + (info ? 10 : 12) * 4;
    if (end > p.length || a[end - 3] !== house.key) continue;
    const { base, eaves, rise } = house;
    const terrace = house.number === 3 || house.number === 5;
    // The west ridge runs to the gable. Stop the east ridge short
    // of both end walls, leaving a hip at each side of the bungalow.
    if (info && house.number === 44) {
      for (const k of [0, 2]) {
        const dx = Math.round((p[j + 36 + k] - p[j + 32 + k]) * 0.297);
        p[j + 32 + k] += dx;
        p[j + 36 + k] -= dx;
      }
    }
    // Both terraced houses share a ridge along the street. Rotate the
    // vertex order of their four-sided rings to meet the existing roof faces.
    if (info && (terrace || ('gable' in house && house.gable))) {
      for (const start of [j, j + 16]) {
        for (const k of [0, 2]) {
          const last = p[start + 12 + k];
          for (let t = 12; t >= 4; t -= 4) p[start + t + k] = p[start + t - 4 + k];
          p[start + k] = last;
        }
      }
      for (const k of [0, 2]) {
        p[j + 32 + k] = Math.round((p[j + 4 + k] + p[j + 8 + k]) / 2);
        p[j + 36 + k] = Math.round((p[j + k] + p[j + 12 + k]) / 2);
      }
    }
    for (let k = j + 16; k < end; k += 4) {
      const height = info ? (k >= j + 32 ? eaves + rise : eaves) : eaves + rise * 0.42;
      p[k + 1] = Math.round((base + height) * 16);
      p[k + 3] = Math.round(height * 8);
    }
    for (let k = j; k < end; k += 4) {
      // Stable palette entries for the slate hipped pair and clay gables.
      a[k] = terrace || house.number === 72 || house.number === 78 ? 2 : 1;
      if (!terrace) a[k + 1] = [9, 44, 71, 74, 78].includes(Number(house.number)) ? 125 : 142;
      // The window shader uses the wall height. Using ridge height here
      // cuts a third storey of windows through the triangular gable ends.
      a[k + 2] = Math.round(eaves);
    }
    if (info) {
      // The picker records bounding boxes in quarter metres with north up.
      // Some rendered rectangles extend beyond their source polygon.
      // Compare all four sides and update only the closest footprint.
      const xs = [0, 4, 8, 12].map((i) => p[j + i] / 4);
      const ys = [0, 4, 8, 12].map((i) => -p[j + i + 2] / 4);
      const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      let match = -1,
        best = 8 * 8;
      for (let k = 0; k < info.length; k += 7) {
        const error = box.reduce((sum, v, i) => sum + (info[k + i] - v) ** 2, 0);
        if (error < best) {
          match = k;
          best = error;
        }
      }
      if (match >= 0) info[match + 5] = Math.round((base + eaves + rise) * 4);
    }
    j = end - 4;
  }
}
