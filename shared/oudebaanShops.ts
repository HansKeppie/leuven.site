import { fitStreetRoof } from './streetRoof.ts';
import { streetFace } from './streetFace.ts';
import type { Sections } from './tileCodec.ts';

// The shop walls snap to the city tile. The first corner and material
// identify each four-sided footprint in both building detail levels.
export const bureau = {
  ...streetFace(2406, 1465.4375, 2412.375, 1468.375, 41.125),
  number: 308,
  name: 'Den Bureau',
  door: 1.88,
  corner: [2412.375, 1468.375],
  key: 129,
  eaves: 6.875,
  peak: 10,
};
export const look = {
  ...streetFace(2448.625, 1481.1875, 2453.3125, 1483.625, 41.9375),
  number: 300,
  name: 'Kapsalon Look',
  door: -1.62,
  corner: [2453.375, 1472.1875],
  key: 114,
  eaves: 3.125,
  peak: 3.125,
};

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
  return x > 2404 && x < 2455 && z > 1464 && z < 1488 && (bureau.pavement(x, z) || look.pavement(x, z));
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
      fitStreetRoof({ p, a, info }, j, base, eaves, peak - eaves, peak > eaves);
      if (info && site === smets) workshopRoof(s, j);
      break;
    }
  }
}

// Behind the high street wall the surface drops to a flat workshop.
// Split the original 13.45 m rectangle at that step. Keep the rear
// footprint corners and the pick bounds in their surveyed positions.
function workshopRoof(s: Sections, j: number) {
  const { base, ridge, rear, workshop } = smets;
  const next = s.p.length;
  const p = new Int16Array(next + 6 * 4),
    a = new Uint8Array(p.length);
  p.set(s.p);
  a.set(s.a);
  for (let side = 0; side < 2; side++) {
    const back = j + side * 4,
      front = j + (3 - side) * 4,
      cap = j + (9 - side) * 4;
    const foot = next + side * 4;
    p.set(p.subarray(back, back + 4), foot);
    for (const k of [0, 2]) {
      const value = (d: number) => Math.round(p[front + k] + ((p[back + k] - p[front + k]) * d) / 13.45);
      p[cap + k] = value(ridge);
      p[back + 16 + k] = p[back + k] = value(rear);
      p[foot + 8 + k] = p[foot + k];
      p[foot + 16 + k] = p[back + k];
    }
    for (const i of [foot, foot + 8, foot + 16]) {
      a.set(a.subarray(back, back + 4), i);
      a[i + 2] = 4;
      if (i === foot) continue;
      p[i + 1] = (base + workshop) * 16;
      p[i + 3] = workshop * 8;
    }
  }
  const b = next / 4,
    v = j / 4;
  const extra = [
    b,
    b + 1,
    b + 2,
    b + 1,
    b + 3,
    b + 2,
    b + 1,
    v + 1,
    b + 3,
    v + 1,
    b + 5,
    b + 3,
    v,
    b,
    b + 4,
    b,
    b + 2,
    b + 4,
    b + 2,
    b + 3,
    b + 4,
    b + 3,
    b + 5,
    b + 4,
  ];
  const index = new Uint32Array(s.i.length + extra.length);
  index.set(s.i);
  index.set(extra, s.i.length);
  s.i = index;
  s.p = p;
  s.a = a;
}
