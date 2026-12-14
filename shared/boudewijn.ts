import type { Fixture } from './game.ts';
import { footballFixtures } from './sportkot.ts';

// u runs south along the touchline, v across the pitches towards the hall.
export const grounds = { x: 2294.8, z: -477, yaw: 0.0511 };
const halfTurn = Math.PI / 2;
const c = Math.cos(grounds.yaw),
  s = Math.sin(grounds.yaw);
export function pitchPoint(u: number, v: number) {
  return { x: grounds.x + c * v - s * u, z: grounds.z + s * v + c * u };
}
export function pitchLocal(x: number, z: number) {
  return { u: (z - grounds.z) * c - (x - grounds.x) * s, v: (x - grounds.x) * c + (z - grounds.z) * s };
}
export const pitchEnds = [
  { u: 53.23, v: 33.24, length: 99.6, width: 60.35 },
  { u: 154.58, v: 32.55, length: 90.86, width: 59.78 },
];
export const stadiumGoals = pitchEnds.flatMap((p) =>
  [-1, 1].map((side) => ({
    ...pitchPoint(p.u + (side * p.length) / 2, p.v),
    angle: grounds.yaw + (side * Math.PI) / 2,
    name: 'Voetbaldoel',
    width: 7.32,
    height: 2.44,
    depth: 1.86,
  })),
);
export const mellaertspad = [
  [-1.67, -22.21],
  [22.06, -10.49],
  [36.31, -5.05],
  [51.31, -2.88],
  [165.17, -2.97],
  [173.01, -3.57],
  [205.21, -10.53],
  [238.35, -18.35],
];
export function pathAcross(u: number) {
  const end = mellaertspad.findIndex(([a]) => a >= u);
  if (end < 0) return mellaertspad[mellaertspad.length - 1][1];
  if (end === 0) return mellaertspad[0][1];
  const [a, b] = mellaertspad[end - 1],
    [x, z] = mellaertspad[end];
  return b + ((z - b) * (u - a)) / (x - a);
}
export function stadiumSurface(x: number, z: number) {
  if (Math.abs(x - 2311) > 55 || Math.abs(z + 359) > 134) return;
  const { u, v } = pitchLocal(x, z);
  if (u > 0 && u < 203.5 && v > 0 && v < 66.6) return 'grass';
  if (u > 0 && u < 236 && Math.abs(v - pathAcross(u)) < 1.78) return 'path';
}

const sites: { name: string; x: number; z: number; rotation: number; stretch: number }[] = [];
const fixtures: Fixture[] = [];
function place(name: string, u: number, v: number, rotation = 0, stretch = 1) {
  sites.push({ name, ...pitchPoint(u, v), rotation: rotation - grounds.yaw, stretch });
}
function block(u: number, v: number, radius: number, top: number) {
  fixtures.push({ ...pitchPoint(u, v), radius, parts: [{ radius, bottom: 0, top }] });
}
function edge(name: string, u: number, v: number, x: number, z: number) {
  const length = Math.hypot(x - u, z - v),
    angle = Math.atan2(u - x, z - v);
  const count = Math.round(length / 3);
  const hedge = name === 'Haag',
    rail = name === 'Leuning',
    tall = name === 'Vangnet';
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    place(name, u + (x - u) * t, v + (z - v) * t, angle, length / (3 * count));
  }
  const steps = Math.ceil(length / (hedge ? 0.66 : 0.43));
  for (let i = 0; i <= steps; i++) {
    block(u + ((x - u) * i) / steps, v + ((z - v) * i) / steps, hedge ? 0.33 : 0.079, tall ? 5.7 : rail ? 1.09 : 1.78);
  }
}

// The low rails are open at midfield on the path side and in front of
// the hall on the opposite side. Ball nets stand behind all four goals.
export const footballGate = { u: 106.12, v: 0.26 };
export const arenaGate = { u: 165.17, v: pathAcross(165.17) - 2.36 };
edge('Leuning', 0, 0.26, footballGate.u - 2.06, 0.26);
edge('Leuning', footballGate.u + 2.06, 0.26, 203.5, 0.26);
for (const [a, b] of [
  [0, 47],
  [51, 102],
  [110, 150],
  [154, 203.5],
])
  edge('Leuning', a, 66.1, b, 66.1);
for (const u of [0.11, 106.12, 203.38]) {
  if (u !== 106.12) {
    edge('Leuning', u, 0.26, u, 13);
    edge('Leuning', u, 52.9, u, 66.1);
  }
  edge('Vangnet', u, 13, u, 52.9);
}
for (const p of pitchEnds) {
  for (const side of [-1, 1]) {
    for (const dir of [-1, 1]) {
      const u = p.u + (dir * p.length) / 2,
        v = p.v + (side * p.width) / 2;
      place('Hoekvlag', u, v, side < 0 ? 0 : Math.PI);
      block(u, v, 0.047, 1.58);
    }
    const v = side === -1 ? 1.41 : 64.99;
    for (const delta of [-0.395, 0, 0.395]) {
      const u = p.u + p.length * delta;
      place('Lichttoren', u, v, side < 0 ? 0 : Math.PI);
      block(u, v, 0.47, 17);
    }
  }
}

// The track-side hedge follows the bends in the path. Leave the branch
// to the south end of the sprint straight, and the car park link, clear.
for (const [a, b] of [
  [21.1, 36.31],
  [36.31, 51.31],
  [51.31, arenaGate.u - 2.06],
  [arenaGate.u + 2.06, 173.01],
  [173.01, 201.65],
]) {
  edge('Haag', a, pathAcross(a) - 2.36, b, pathAcross(b) - 2.36);
}
edge('Hek', 21.1, pathAcross(21.1) - 2.36, 21.1, -28.3);
edge('Hek', 201.65, pathAcross(201.65) - 2.36, 201.65, -22.6);

// The gates are swung into the grounds, away from passing cyclists.
for (const [gate, side] of [
  [footballGate, 1],
  [arenaGate, -1],
] as const) {
  for (const dir of [-1, 1]) {
    const u = gate.u + dir * 2.06;
    place('Poort', u, gate.v, side > 0 ? -halfTurn : halfTurn);
    for (let i = 0; i <= 6; i++) block(u, gate.v + side * 0.318 * i, 0.112, 1.83);
  }
  const u = gate.u - 3.49;
  place(side > 0 ? 'KVC' : 'DCLA', u, gate.v, side > 0 ? -halfTurn : halfTurn);
  for (const d of [-0.8, -0.4, 0, 0.4, 0.8]) block(u + d, gate.v, 0.14, 2.32);
}
export const stadiumSites = sites;
export function boudewijnFixtures() {
  return [...fixtures, ...footballFixtures(stadiumGoals)];
}
