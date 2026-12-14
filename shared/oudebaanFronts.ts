import type { Sections } from './tileCodec.ts';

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

export function southRoofs({ p, a, info }: Sections) {
  if (!p || !a) return;
  for (let j = 0; j < p.length; j += 4) {
    if (p[j] < -3261 || p[j] > -2350 || p[j + 2] < -7809 || p[j + 2] > -7407 || a[j] !== 0) continue;
    const house = southFronts.find((h) => h.key === a[j + 1]);
    if (!house) continue;
    const count = info ? 10 : 12;
    const end = j + count * 4;
    if (end > p.length || a[end - 3] !== house.key || p[j + 3] >= 0) continue;
    // A material seed can recur. Check the actual footprint as well.
    const front = j + (house.number < 7 ? 8 : 4);
    if (Math.abs(p[front] - (house.x - 4500) * 16) > 1 || p[front + 2] !== (house.z - 2500) * 16) continue;
    const { base, eaves, rise } = house;
    // Both terraced houses share a ridge along the street. Rotate the
    // vertex order of their four-sided rings to meet the existing roof faces.
    if (info && house.number < 7) {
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
      a[k] = house.number < 7 ? 2 : 1;
      if (house.number >= 7) a[k + 1] = house.number === 9 ? 125 : 142;
      // The window shader uses the wall height. Using ridge height here
      // cuts a third storey of windows through the triangular gable ends.
      a[k + 2] = Math.round(eaves);
    }
    if (info)
      for (let k = 0; k < info.length; k += 7) {
        if (Math.abs(info[k] - (house.x - 4500) * 4) <= 1 && Math.abs(info[k + 3] - (2500 - house.endZ) * 4) <= 1)
          info[k + 5] = Math.round((base + eaves + rise) * 4);
      }
    j = end - 4;
  }
}
