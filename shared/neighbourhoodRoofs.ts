import { courtX, courtZ, accessHomes } from './vengerhofCourt.ts';
import type { Sections } from './tileCodec.ts';
import { loopX, loopZ } from './rondelaanLoop.ts';

// GRB addresses matched to the first corner and material of each baked
// footprint. The surface survey gives peak heights above the terrain.
// 2A at the mouth already belongs to the Oudebaan junction.
export const loopHouses = [
  { number: 1, key: 220, x: 16.5625, z: 0.625, base: 47.875, eaves: 3.375, peak: 7.75 },
  { number: 2, key: 181, x: 36.25, z: -0.3125, base: 47.9375, eaves: 5.25, peak: 8.25 },
  { number: 4, key: 89, x: 39.8125, z: -24.4375, base: 47.9375, eaves: 3.375, peak: 6.375 },
  { number: 6, key: 82, x: -6.5, z: -28.0625, base: 47.9375, eaves: 3.125, peak: 6.25 },
  { number: 8, key: 57, x: -33.1875, z: -39.5, base: 47.875, eaves: 3.125, peak: 5.75 },
  { number: 10, key: 115, x: -23.4375, z: -5.4375, base: 47.875, eaves: 3, peak: 5 },
  { number: 12, key: 50, x: -38.5, z: -0.1875, base: 47.9375, eaves: 3.0625, peak: 5.25 },
  {
    number: 14,
    key: 236,
    x: -25.1875,
    z: 21.8125,
    base: 48.0625,
    eaves: 2.875,
    peak: 4.9375,
    medium: [-42.3125, 31.875],
    vertices: 34,
  },
  {
    number: 16,
    key: 30,
    x: -10.8125,
    z: 31.6875,
    base: 48.125,
    eaves: 3.125,
    peak: 6.25,
    medium: [-1.5625, 39.1875],
    vertices: 28,
  },
];

function centralHip(s: Sections, start: number, base: number, eaves: number, peak: number) {
  // Main ridge runs east-west. The projecting bay has its own short
  // ridge, with a valley down to the inside corner of the entrance.
  const layout = [
    [16.5625, 0.625, eaves],
    [-3.1875, -1.0625, eaves],
    [-4.125, 9.9375, eaves],
    [8.875, 11.0625, eaves],
    [8.6875, 13.1875, eaves],
    [15.4375, 13.75, eaves],
    [0.38, 4.8125, peak],
    [12.25, 5.8125, peak],
    [12, 10.875, 6.1],
    [6.79, 8.5, 5.5],
  ];
  const faces = [
    0, 1, 6, 0, 6, 7, 1, 2, 6, 2, 3, 9, 2, 9, 6, 3, 4, 8, 3, 8, 9, 4, 5, 8, 5, 0, 7, 5, 7, 8, 6, 9, 7, 7, 9, 8,
  ];
  const first = s.p.length / 4;
  const p = new Int16Array(s.p.length + layout.length * 4);
  const a = new Uint8Array(p.length);
  p.set(s.p);
  a.set(s.a);
  for (const [j, [x, z, h]] of layout.entries()) {
    const k = (first + j) * 4;
    p.set(
      [
        Math.round((loopX + x - 3500) * 16),
        Math.round((base + h) * 16),
        Math.round((loopZ + z - 1500) * 16),
        Math.round(h * 8),
      ],
      k,
    );
    a.set([1, 142, 3, 32], k);
  }
  // Replace only the old flat cap. Both the roof collider and the mesh
  // read these triangles, including the ridge over the side entrance.
  const index = new Uint32Array(s.i.length + faces.length);
  let end = 0;
  for (let i = 0; i < s.i.length; i += 3) {
    if (s.i[i] >= start + 12 && s.i[i] < start + 18) continue;
    index[end++] = s.i[i];
    index[end++] = s.i[i + 1];
    index[end++] = s.i[i + 2];
  }
  index.set(
    faces.map((i) => first + i),
    end,
  );
  s.p = p;
  s.a = a;
  s.i = index.subarray(0, end + faces.length);
}

// The two streets share three tiles. Check both footprint and material
// before editing a wall, since multiple buildings can use the same seed.
const fits = [
  ...loopHouses.map((h) => ({
    ...h,
    originX: loopX,
    originZ: loopZ,
    pale: [2, 8, 12].includes(h.number),
    slate: true,
  })),
  ...accessHomes.map((h) => ({
    ...h,
    originX: courtX,
    originZ: courtZ,
    pale: h.number === 6,
    slate: false,
    medium: undefined,
    vertices: undefined,
  })),
];

export function neighbourhoodRoofs(s: Sections, cx: number, cz: number) {
  const { p, a, info } = s;
  if (!p || !a) return;
  let centre = -1;
  for (const h of fits) {
    const [x, z] = !info && h.medium ? h.medium : [h.x, h.z];
    const u = (h.originX + x - cx) * 16,
      v = (h.originZ + z - cz) * 16;
    if (Math.abs(u) > 8400 || Math.abs(v) > 8400) continue;
    const count = info ? (h.vertices ?? (h.number === 1 ? 18 : 10)) : 12;
    const top = h.base + h.peak;
    for (let j = 0; j + 4 * count <= p.length; j += 4) {
      if (p[j] !== u || p[j + 2] !== v || p[j + 3] >= 0 || a[j + 1] !== h.key || a[j + 4 * (count - 1) + 1] !== h.key)
        continue;
      let west = Infinity,
        north = -Infinity;
      for (let i = 0; i < count; i++) {
        const k = j + i * 4;
        west = Math.min(west, p[k] / 4);
        north = Math.max(north, -p[k + 2] / 4);
        // The two southern houses have a separate pitched cap over the
        // stepped footprint. Keep its skirt level with the tops of the walls.
        let height = 0;
        if (!info) height = h.eaves + 0.44 * (h.peak - h.eaves);
        else if (h.vertices) height = i >= count - 2 ? h.peak : i >= count - 10 ? h.eaves + 0.0625 : h.eaves;
        else height = i >= 8 && h.number !== 1 ? h.peak : h.eaves;
        if (p[k + 3] >= 0) {
          p[k + 1] = Math.round((h.base + height) * 16);
          p[k + 3] = Math.round(height * 8);
        }
        a[k] = h.pale ? 4 : 1;
        a[k + 1] = h.slate ? (h.pale ? 125 : 142) : 121;
        a[k + 2] = Math.round(h.eaves);
      }
      if (info) {
        for (let k = 0; k < info.length; k += 7)
          if (Math.abs(info[k] - west) <= 1 && Math.abs(info[k + 3] - north) <= 1) {
            info[k + 5] = Math.round(top * 4);
            break;
          }
        if (h.number === 1) centre = j / 4;
      }
      break;
    }
  }
  if (centre >= 0) {
    const { base, eaves, peak } = loopHouses[0];
    centralHip(s, centre, base, eaves, peak);
  }
}
