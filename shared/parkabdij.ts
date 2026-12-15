import type { Fixture } from './game.ts';

// Norbertijnerweg between the first two ponds and the Molenbeek. Retain the
// turn onto the dyke at the junction between the ponds.
export const dyke: [number, number][] = [
  [950.9, 1949.63],
  [1156.13, 1938.93],
  [1158.88, 1938.77],
  [1305.83, 1929.11],
  [1355.31, 1927.78],
];
export function pathZ(x: number) {
  for (let i = 1; i < dyke.length; i++) {
    const [u, v] = dyke[i];
    if (u >= x) {
      const [a, b] = dyke[i - 1];
      return b + ((x - a) * (v - b)) / (u - a);
    }
  }
  return dyke[dyke.length - 1][1];
}

export const abbeyView = { x: 1180, z: pathZ(1180), yaw: Math.atan2(-21, pathZ(1180) - 1690) };
export const abbeyTower = { x: 1182.49, z: 1669.16 };
export function pondFooting(x: number, z: number) {
  if (x < 1000 || x > 1346 || z < 1907 || z > 1960) return;
  const d = z - pathZ(x);
  if (d < -18 || d > 12) return;
  if (Math.abs(d) < 1.33 || (d < 0 && Math.abs(x - 1158.88 - 0.155 * d) < 1.1)) return 'path';
  return 'grass';
}

const seats = [1068, 1136, 1186, 1239, 1327].map((x) => ({
  x,
  z: pathZ(x) + 2.36,
  yaw: Math.PI + Math.atan2(pathZ(x - 1) - pathZ(x + 1), 2),
}));
function onBench({ x, z, yaw }: (typeof seats)[number], along: number) {
  return { x: x + along * Math.cos(yaw), z: z - along * Math.sin(yaw), yaw };
}
export const abbeySeats = seats.flatMap((seat) =>
  [-0.65, 0, 0.65].map((k) => ({ ...onBench(seat, k), bench: true, occupied: false, reserved: k === 0 })),
);

// Keep trunks on the narrow spit between the Molenbeek and pond 2.
export const poplars = [
  [1145, 1791.4],
  [1150.6, 1793.2],
  [1170, 1791],
  [1199.8, 1783],
  [1219.4, 1778],
  [1224, 1776],
  [1249, 1768],
  [1256, 1766],
  [1261, 1764],
];
export const shade = [
  [1015, 2.7],
  [1028, -3.3],
  [1045, 3.35],
  [1061, -3.6],
  [1072, 3.45],
  [1084, -3.25],
  [1099, -3.1],
  [1112, 3.6],
  [1125, -2.86],
  [1140, 3.51],
  [1149, -3.6],
  [1166, -4.75],
  [1171, 3.84],
  [1193, -3.68],
  [1205, 4.23],
  [1217, -3.52],
  [1236, 3.43],
  [1249, -3.13],
  [1264, 3.91],
  [1274, -3.27],
  [1291, -3.43],
  [1304, 3.88],
  [1318, -3.48],
  [1331, 4.28],
  [1340, -3.39],
].map(([x, offset], i) => ({ x, z: pathZ(x) + offset, height: 88 + ((i * 29) % 65) }));

export function dykeTrees(data: Int16Array, ground: (x: number, z: number) => number) {
  const packed = new Int16Array(data.length + shade.length * 4);
  packed.set(data);
  shade.forEach(({ x, z, height }, i) => {
    packed.set(
      [(x - 1500) * 16, Math.round(ground(x, z) * 16), Math.round((z - 1500) * 16), height],
      data.length + i * 4,
    );
  });
  return packed;
}
export function pondFixtures(): Fixture[] {
  const fixtures: Fixture[] = [];
  function solid(x: number, z: number, radius: number, top: number) {
    fixtures.push({ x, z, radius, parts: [{ radius, bottom: 0, top }] });
  }
  for (const s of seats)
    for (let j = -2; j <= 2; j++) {
      const { x, z } = onBench(s, j * 0.43);
      solid(x, z, 0.314, 0.885);
    }
  for (const { x, z } of shade) solid(x, z, 0.238, 4.3);
  for (const [x, z] of poplars) solid(x, z, 0.371, 5.7);
  return fixtures;
}

export function abbeySites(floor: (x: number, z: number) => number) {
  const buildings = poplars.map(([x, z], i) => ({
    x,
    z,
    name: 'Kloosterpopulier',
    rotation: i * 2.39,
    y: floor(x, z) - 0.39,
  }));
  buildings.push({ x: 0, z: 0, name: 'Parkabdij', rotation: 0, y: 0 });
  return buildings;
}

export function pondSites(floor: (x: number, z: number) => number) {
  const benches = seats.map((s) => {
    const a = onBench(s, -1),
      b = onBench(s, 1);
    return { name: 'Parkbank', x: s.x, z: s.z, rotation: s.yaw, rise: floor(b.x, b.z) - floor(a.x, a.z) };
  });
  // Shoreline of WTZ 206861 and 206901 in the detailed ground tile. Each
  // pond has its own level. Leave gaps in the reeds at the viewing points.
  const plants: { name: string; x: number; y: number; z: number; rotation: number }[] = [];
  for (const [from, to, y] of [
    [1017, 1142, 26.875],
    [1171, 1340, 28.375],
  ]) {
    for (let j = 0; from + j * 1.52 < to; j++) {
      const x = from + j * 1.52,
        phase = Math.sin(x * 0.31) + 0.42 * Math.cos(x * 0.92);
      const z = pathZ(x) - (x < 1155 ? 6.55 : Math.max(5.96, 6.72 + (x - 1306) * 0.057, 9.17 - 0.045 * (x - 1170)));
      if (phase < 0.26 && Math.abs(x - 1180) > 5)
        plants.push({ name: 'Rietkraag', x, y, z: z + phase * 0.28, rotation: 0.16 * phase });
      if (phase > 0.62 && j % 2 === 0)
        plants.push({ name: 'Waterlelie', x, y, z: z - 3.11 - 2.95 * phase, rotation: j * 0.77 });
    }
  }
  return [...benches, ...plants];
}
