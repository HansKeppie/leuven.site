import { rearExtension, fitStreetRoof } from './streetRoof.ts';
import { streetFace } from './streetFace.ts';
import type { Sections } from './tileCodec.ts';

// The first corner and material identify the original tile footprint.
// Keep the party walls in place and bring in the two free ends to match
// the GRB street widths. The mesh coordinates are in sixteenths of a metre.
export const bureau = {
  ...streetFace(2406, 1465.4375, 2411.625, 1468.0625, 41.125),
  number: 308,
  name: 'Den Bureau',
  door: 7.07, // metres back along the east gable
  corner: [2412.375, 1468.375],
  key: 129,
  eaves: 6.875,
  peak: 10,
};
export const look = {
  ...streetFace(2449.3125, 1481.5625, 2453.3125, 1483.625, 41.9375),
  number: 300,
  name: 'Kapsalon Look',
  door: -0.79,
  corner: [2453.375, 1472.1875],
  key: 114,
  eaves: 3.125,
  peak: 3.125,
};

export const salonPots = [-1.89, 0.045];
export const patio = { width: 3.32, length: 6.05, front: 0.22 };
export const cafeTables = [1.32, 3.31];
export const parasol = { depth: 5.23, out: 1.94 };
export const besideCafe = (depth: number, out: number) => bureau.point(bureau.width / 2 + out, -depth);

export const smets = {
  ...streetFace(3771.125, 2054.625, 3764.875, 2053.4375, 46.25),
  number: 89,
  name: 'Jos Smets',
  door: 1.955,
  corner: [3768.625, 2067.8125],
  key: 112,
  eaves: 7.625,
  peak: 10.625,
  ridge: 5.25,
  rear: 9.375,
  workshop: 3.75,
};

export function shopPavement(x: number, z: number) {
  if (x > 3763 && x < 3774 && z > 2048 && z < 2056) return smets.pavement(x, z);
  if (x < 2403 || x > 2456 || z < 1459 || z > 1488) return false;
  if (bureau.pavement(x, z) || look.pavement(x, z)) return true;
  if (x > 2422) return false;
  const c = Math.cos(bureau.angle),
    s = Math.sin(bureau.angle);
  const side = (x - bureau.x) * c - (z - bureau.z) * s - bureau.width / 2;
  const depth = -(x - bureau.x) * s - (z - bureau.z) * c;
  // Connect the footway to the driveway all the way around the corner.
  // Behind the screen leave room beside the door for the return trip.
  if (side < 0 || side > 5 || depth < -3.35 || depth > 8.86) return false;
  return side >= 0.81 || depth <= -0.81;
}

export function shopRoofs(s: Sections, cx: number, cz: number) {
  const { p, a, info } = s;
  if (!p || !a) return;
  for (const site of cx === 3500 ? [smets] : [bureau, look]) {
    const x = (site.corner[0] - cx) * 16,
      z = (site.corner[1] - cz) * 16;
    const count = info ? 10 : 12;
    for (let j = 0; j <= p.length - count * 4; j += 4) {
      if (p[j] !== x || p[j + 2] !== z || p[j + 3] >= 0 || a[j + 1] !== site.key) continue;
      if (p[j + 16] !== x || p[j + 18] !== z || a[j + count * 4 - 3] !== site.key) continue;
      const { base, eaves, peak } = site;
      if (site !== smets) {
        // The first two corners are on the exposed side of both shops.
        // Move base, eaves and (on medium tiles) the matching cap vertices.
        for (let k = j; k < j + count * 4; k += 4) {
          if ((k - j) % 16 >= 8 || (info && k >= j + 32)) continue;
          p[k] += site === bureau ? -12 : 11;
          p[k + 2] += site === bureau ? -5 : 6;
        }
        // The flat salon still has two original ridge vertices in detail.
        if (info && site === look)
          for (const k of [j + 32, j + 36]) {
            p[k] += 5;
            p[k + 2] += 3;
          }
      }
      fitStreetRoof({ p, a, info }, j, base, eaves, peak - eaves, peak > eaves);
      if (info && site === smets) rearExtension(s, j, smets, 13.45);
      break;
    }
  }
}
