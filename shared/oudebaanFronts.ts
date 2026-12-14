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
  ...cornerHouses.map((h) => ({ ...h, x: rx + h.x, z: rz + h.z })),
  ...rondHouses.map((h) => ({ ...h, x: rondX + h.x, z: rondZ + h.z })),
];
export function oudebaanRoofs({ p, a, info }: Sections, cx = 4500) {
  if (!p || !a) return;
  for (let j = 0; j < p.length; j += 4) {
    if (a[j] !== 0 || p[j + 3] >= 0 || p[j + 2] > -7407) continue;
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
    if (info && terrace) {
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
      a[k] = terrace ? 2 : 1;
      if (!terrace) a[k + 1] = house.number === 9 || house.number === 44 ? 125 : 142;
      // The window shader uses the wall height. Using ridge height here
      // cuts a third storey of windows through the triangular gable ends.
      a[k + 2] = Math.round(eaves);
    }
    if (info) {
      // The picker records bounding boxes in quarter metres with north up.
      const west = Math.min(p[j], p[j + 4], p[j + 8], p[j + 12]) / 4;
      const north = -Math.min(p[j + 2], p[j + 6], p[j + 10], p[j + 14]) / 4;
      for (let k = 0; k < info.length; k += 7) {
        if (Math.abs(info[k] - west) <= 1 && Math.abs(info[k + 3] - north) <= 1) {
          info[k + 5] = Math.round((base + eaves + rise) * 4);
          break;
        }
      }
    }
    j = end - 4;
  }
}
