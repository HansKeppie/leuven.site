import type { Site } from './livingCity.ts';
import type { Fixture } from './game.ts';

// This square extends across the edge of the old fine street survey. The
// runtime world grid and the scene use the same positions on both sides.
export const squareLights = [
  [1284, -602],
  [1295, -627],
  [1311, -612],
  [1301, -587],
  [1326, -597],
  [1335, -620],
] as const;
export const lightPosts: Fixture[] = squareLights.map(([x, z]) => ({
  x,
  z,
  radius: 0.12,
  parts: [{ radius: 0.12, bottom: 0, top: 7.8 }],
}));
export const squarePlantings: Site[] = [];
for (const [x, z] of [
  [1293, -578],
  [1314, -587],
  [1327, -639],
  [1303, -631],
]) {
  for (let i = -3; i <= 3; i++) squarePlantings.push(['hedge', x + i * 1.5, z - i * 0.62, 0.391, 351 + i]);
  squarePlantings.push(['seat', x - 0.61, z - 1.6, 0.391 + Math.PI, 514]);
}

// Local X follows the shop row. The open aisle is centred on d = 0.
const angle = 0.39,
  c = Math.cos(angle),
  s = Math.sin(angle);
export function remy(u: number, d: number, turn = 0) {
  return { x: 1300 + c * u + s * d, z: -605 - s * u + c * d, yaw: angle + turn };
}
export function localRemy({ x, z }: { x: number; z: number }) {
  x -= 1300;
  z += 605;
  return { u: c * x - s * z, d: s * x + c * z };
}
export const marketEntrance = remy(-12.2, 0.24, -0.514);
export const openSquare = remy(-23.37, -17.5, Math.PI);
export const flowerTable = remy(-7.65, -5.85);
export const tempoView = remy(53.42, 33.37, Math.PI - 0.39);
export const iceView = remy(-36.227, 31.76, Math.PI - 0.112);
export const marketStands = [
  ['Bloemen', -7.65, -7.72],
  ['Groenten', 0.74, -7.93],
  ['Kaas', 9.39, -7.74],
  ['Kleding', 18.23, -7.82],
  ['Brood', 27.15, -7.61],
  ['Fruit', 35.9, -7.73],
  ['Koffie', -16.39, -7.69],
  // Leave the line 1 crossing open at the west end of both rows.
  ['Fruit', -30.21, -7.95],
  ['Groenten', -30.12, 7.77],
  ['Brood', -13.96, 7.94],
  ['Kleding', -5.06, 7.53],
  ['Fruit', 3.76, 7.81],
  ['Koffie', 12.46, 7.76],
  ['Kaas', 21.19, 7.58],
  ['Groenten', 30.14, 7.76],
  ['Planten', 39.02, 7.67],
] as const;
export function marketHours(date: Date) {
  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Brussels', weekday: 'short', hour: '2-digit', hourCycle: 'h23',
  }).formatToParts(date);
  const hour = Number(clock.find(part => part.type === 'hour')?.value);
  return clock.some(part => part.type === 'weekday' && part.value === 'Wed') && hour >= 14 && hour < 19;
}

export function marketDayFixtures(include: 'all' | 'stalls' | 'permanent' = 'all') {
  const all: Fixture[] = [];
  function fixed(u: number, d: number, radius: number, top: number) {
    const { x, z } = remy(u, d);
    all.push({ x, z, radius, parts: [{ radius, bottom: 0, top }] });
  }
  if (include !== 'permanent') for (const [name, u, d] of marketStands) {
    const extent = name === 'Bloemen' || name === 'Planten' ? 2.4 : 2.06;
    for (let j = -3; j <= 3; j++) {
      for (const side of [-1, 1]) fixed(u + j * 1.034, d + side * (extent - 0.78), 0.825, 2.52);
      fixed(u + j * 1.034, d, 0.825, 2.52);
    }
  }
  if (include === 'stalls') return all;
  for (const [u, d] of tempoTables) fixed(u, d, 0.82, 1.14);
  for (const [u, d] of marketTrees) fixed(u, d, 0.34, 7);
  return all;
}
export const tempoTables = [
  [45.65, 38.643],
  [49.327, 40.078],
  [53.003, 41.51],
];
export const marketTrees = [
  [-30, 22],
  [-10, 22],
  [26, 22],
  [45.84, 33.3],
  [-13.65, -26.91],
  [26.3, -24.28],
  [48, -14],
  [50.2, 15.61],
  [-36.9, 1.23],
];
export const remyParking: Site[] = [];
for (const [row, start, n] of [
  [-33.12, -6.27, 14],
  [26.37, 1.47, 12],
]) {
  for (let j = 0; j < n; j++) {
    if (j === 4 || j === 9) continue;
    const { x, z, yaw } = remy(
      start + j * 3.13,
      row + 0.31 * Math.cos(j * 2.35),
      j % 3 === 0 ? Math.PI * 0.5 : -Math.PI * 0.5,
    );
    remyParking.push([j === 5 ? 'van' : 'car', x, z, yaw, j * 53 + n * 3]);
  }
}
for (const [u, d, n] of [
  [-34.2, 16.368, 4],
  [33.145, 19.28, 5],
  [42.28, -19.05, 3],
]) {
  for (let j = 0; j < n; j++) {
    const { x, z, yaw } = remy(u + j * 2.38, d, d < 0 ? Math.PI : 0);
    remyParking.push(['rack', x, z, yaw, 719 + j * 61]);
  }
}

export function tempoSeats() {
  return tempoTables.flatMap(([u, d], i) => {
    const { x, z } = remy(u, d);
    return [-1, 1].map((side) => ({
      x: x + side * 0.823,
      z,
      yaw: (-side * Math.PI) / 2,
      occupied: false,
      reserved: i === 1 && side === 1,
    }));
  });
}
// Extend the same planted tree layer used by the rest of the city. Both
// the overhead map and street renderer get bark and leaf detail from it.
export function squareTrees(data: Int16Array, cx: number, cz: number, terrain: (x: number, z: number) => number) {
  if (cx !== 1500 || cz !== -500) return data;
  const next = new Int16Array(data.length + marketTrees.length * 4);
  next.set(data);
  marketTrees.forEach(([u, d], i) => {
    const { x, z } = remy(u, d);
    next.set(
      [
        Math.round((x - cx) * 16),
        Math.round(terrain(x, z) * 16),
        Math.round((z - cz) * 16),
        i === 4 ? 127 : 91 + (i % 3) * 12,
      ],
      data.length + i * 4,
    );
  });
  return next;
}
