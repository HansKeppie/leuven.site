import { breweryPoint, breweryPaving, deHoorn } from './deHoorn.ts';
import { contains } from './polygon.ts';
import type { Sections } from './tileCodec.ts';
import type { Point } from './game.ts';

// From the park to the south towpath. Each row gives the two edges of
// the tread, z, deck elevation and the fall from the original surface.
// Keep the two spans separate over the sluice. The middle pool is at 19 m.
type Section = [left: number, right: number, z: number, y: number, fall: number];
export const westSluice: Section[] = [
  [-103.875, -101.5625, -726.875, 19.3125, 0],
  [-103.625, -101.75, -720.875, 19.625, 0.5],
  [-103.375, -101.4375, -715.625, 19.75, 0.625],
  [-103.125, -101.125, -710.375, 19.6875, 0.5],
  [-103, -101, -704.375, 19.4375, 0],
];
export const eastSluice: Section[] = [
  [-93.0625, -89.6875, -726.6875, 19.25, 0],
  [-93.375, -90, -720.6875, 19.625, 0.5],
  [-93.6875, -90.3125, -715.5, 19.75, 0.5625],
  [-93.9375, -90.5625, -710.3125, 19.625, 0.5],
  [-94.25, -90.875, -704.3125, 19.375, 0],
];
export const sluisSpans = [westSluice, eastSluice];
export function sluisSection(span: Section[], z: number) {
  const i = span.findIndex((q) => q[2] >= z);
  if (i <= 0) return span[i === 0 ? 0 : span.length - 1];
  const a = span[i - 1],
    b = span[i],
    t = (z - a[2]) / (b[2] - a[2]);
  return a.map((v, k) => v + t * (b[k] - v)) as Section;
}

export function sluisPavement({ x, z }: Point) {
  if (x < -104 || x > -89 || z < -726.6 || z > -705) return false;
  const [a, b] = sluisSection(x < -97 ? westSluice : eastSluice, z);
  return x > a + 0.11 && x < b - 0.11;
}

// The original overlay contains a separate shallow slab below the footway.
// Refit its faces, skirts, raised edges and both six-metre landing ramps
// alongside the matching triangles in bridge-decks.bin.
function section(x: number, z: number) {
  if (z < -727 || z > -704 || x < -104 || x > -89.75) return;
  const west = x < -97;
  const mid = west ? -101.90625 - 0.024 * (z + 715.625) : -91.96875 - 0.055 * (z + 715.5);
  const d = x - mid;
  if (Math.abs(d) > 1.4 || Math.abs(d) < 0.79) return;
  const row = (west ? westSluice : eastSluice).find((q) => Math.abs(q[2] - z) < 0.26);
  if (!row) return;
  const [a, b, v, , fall] = row;
  const edge = Math.abs(d) > 1.08 ? 0.125 : 0;
  return { x: d < 0 ? a - edge : b + edge, z: v, fall };
}
export function sluisDecks(p: Float32Array) {
  for (let k = 0; k < p.length; k += 3) {
    const q = section(p[k], p[k + 1]);
    if (!q) continue;
    p[k] = q.x;
    p[k + 1] = q.z;
    p[k + 2] -= q.fall;
  }
  return p;
}
export function sluisTile({ sp }: Sections) {
  if (!sp) return;
  for (let k = 0; k < sp.length; k += 4) {
    const q = section(sp[k] / 16 - 500, sp[k + 2] / 16 - 500);
    if (!q) continue;
    sp[k] = (q.x + 500) * 16;
    sp[k + 1] -= q.fall * 16;
    sp[k + 2] = (q.z + 500) * 16;
  }
}

// The long pale concrete seats are set into the edge of the paved path.
// They face the lawn, with a lower yellow footrest at one end.
const yaw = Math.PI - Math.atan2(0.375, 1);
const benches = [
  { x: -89.33, z: -746.57, yaw },
  { x: -83.18, z: -743.95, yaw },
  { x: -76.82, z: -741.7, yaw },
  ...[-5.34, -10.65].map((u) => ({ ...breweryPoint(u, -17.84), yaw: Math.PI + deHoorn.yaw })),
];
const lampPosts = [
  [-106.97, -733.99],
  [-97.14, -750.72],
];
function seatPoint({ x, z, yaw }: (typeof benches)[number], u: number, v: number) {
  return { x: x + u * Math.cos(yaw) + v * Math.sin(yaw), z: z - u * Math.sin(yaw) + v * Math.cos(yaw), yaw };
}
export const sluiceSeats = benches.flatMap((site) =>
  [-0.65, 0, 0.65].map((k) => ({ ...seatPoint(site, k, 0.052), bench: true, occupied: false, reserved: k === 0 })),
);
export function sluiceSites(floor: (x: number, z: number) => number) {
  const seats = benches.map((site) => {
    const a = seatPoint(site, -1, 0),
      b = seatPoint(site, 1, 0);
    return { x: site.x, z: site.z, rotation: site.yaw, rise: floor(b.x, b.z) - floor(a.x, a.z), name: 'Sluisbank' };
  });
  return [...seats, ...lampPosts.map(([x, z]) => ({ x, z, rotation: yaw, name: 'Sluislicht' }))];
}
export function sluiceFurniture() {
  const bench = benches.flatMap((site) =>
    [-1.45, -1, -0.5, 0, 0.5, 1, 1.45].map((k) => ({
      ...seatPoint(site, k, 0),
      radius: 0.339,
      parts: [{ radius: 0.339, bottom: 0, top: 0.84 }],
    })),
  );
  const posts = lampPosts.map(([x, z]) => ({ x, z, radius: 0.108, parts: [{ radius: 0.108, bottom: 0, top: 5.25 }] }));
  return [...posts, ...bench];
}

export const sluisPaths = [
  // WGO 4671908 and the two edges 3994074/5 along the lawn.
  [
    -104, -725, -107.5, -727, -107.15, -737, -108.97, -743.41, -108.2, -744.93, -107.61, -747.66, -107.69, -753.9,
    -104.3, -752.8, -105.4, -735.8, -101.48, -732.72, -101.49, -724.2,
  ],
  [
    -113.8, -759.45, -111.9, -762.47, -97.52, -754.82, -89.56, -750.94, -75.09, -745.77, -65.17, -742.85, -61.58,
    -741.8, -62.33, -737.87, -65.83, -738.87, -78.43, -743.03, -90.66, -747.95, -99.88, -751.99, -108.59, -756.55,
  ],
  [-96.1, -751.6, -95.4, -756.84, -80.33, -768.22, -77.7, -766.24, -91.14, -753.51, -92.53, -752.09, -90.97, -749.84],
  [-106.9, -753.69, -100.72, -751.62, -104.03, -745.18, -106.98, -739.1],
  // Stone apron in front of the lock house, and the two approaches.
  [
    -106.5, -733.4, -101.07, -733.15, -95.16, -730.85, -89.47, -728.2, -89.95, -721.75, -95.34, -722.01, -95.58,
    -724.04, -101.55, -724.22, -101.71, -721.44, -105.91, -721.52,
  ],
  [-105.95, -709.64, -101.21, -709.65, -100.9, -704.62, -105.1, -704.4],
  [-94.14, -709.73, -90.21, -709.47, -90.3, -704.9, -94.62, -704.73],
];
export function sluisPaving(x: number, z: number) {
  if (x > -84 && x < -27 && z >= -814 && z < -777) return breweryPaving.some(({ path }) => contains(path, x, z));
  if (x < -114 || x > -61 || z < -769 || z > -704) return false;
  return sluisPavement({ x, z }) || sluisPaths.some((ring) => contains(ring, x, z));
}

// Keep the east ramp and the branch along the pond clear.
export function sluisTrees(t: Int16Array, floor: (x: number, z: number) => number) {
  for (let i = 0; i < t.length; i += 4) {
    let x, z;
    if (t[i] === 6509 && t[i + 2] === -3546) {
      x = -85.125;
      z = -728.875;
    } else if (t[i] === 6528 && t[i + 2] === -3594) {
      x = -90.25;
      z = -737.4375;
    } else if (t[i] === 6664 && t[i + 2] === -4208) {
      x = -78.3125;
      z = -758.625;
    } else if (t[i] === 6589 && t[i + 2] === -4182) {
      x = -83.625;
      z = -754.5625;
    } else if (t[i] === 7113 && t[i + 2] === -4635) {
      // Clear the two trees on the diagonal path by the brewery.
      x = -52.5625;
      z = -788.25;
    } else if (t[i] === 7017 && t[i + 2] === -4565) {
      x = -59;
      z = -783.625;
    } else continue;
    t[i] = (x + 500) * 16;
    t[i + 2] = (z + 500) * 16;
    t[i + 1] = Math.round(floor(x, z) * 16);
  }
}
