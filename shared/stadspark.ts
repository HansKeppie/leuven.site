import type { Fixture, Point, WalkGrid } from './game.ts';

// Surveyed proscenium, tower centre and water surface in tile 0_-1.
export const bandstand = { x: 75.59, z: 501.29, y: 43.75, yaw: 1.916 };
export const rampart = { x: 159.65, z: 493.2, y: 41.05, yaw: -2.64 };
export const water = 39.1875;
export const deckHeight = bandstand.y + 1.423;
const s = Math.sin(bandstand.yaw),
  c = Math.cos(bandstand.yaw);
export function stagePoint(u: number, d: number, turn = 0) {
  return { x: bandstand.x + c * u + s * d, z: bandstand.z - s * u + c * d, yaw: bandstand.yaw + turn };
}
export function localStage({ x, z }: Point) {
  x -= bandstand.x;
  z -= bandstand.z;
  return { u: c * x - s * z, d: s * x + c * z };
}
export const stageView = stagePoint(0, 15.78);
export const steps = stagePoint(0, 4.52);
export const parkView = { x: 137, z: 473, yaw: -2.31 };
export const pondView = { x: 176.66, z: 520.48, yaw: 1.377 };
export const willow = { x: 152.77, z: 515.81 };
export const benches = [
  [171.4, 505.86, -0.844],
  [181.43, 522.41, -1.774],
  [148.61, 533.42, 2.52],
  [156.2, 481.3, 1.975],
  [121.52, 506.38, -0.46],
  [97.6, 491.72, -1.15],
  [93.5, 484.3, -1.04],
  [86.6, 512.44, -1.63],
];
export const lamps = [
  [147.91, 509.91, -0.33],
  [176.31, 497.42, -0.49],
  [181.07, 510.04, 2.71],
  [159.51, 529.91, 1.01],
  [113.71, 503.47, -1.13],
  [98.61, 486.89, -1.15],
  [96.13, 509.23, 1.58],
  [118.14, 470.81, 2.48],
];
export const duckLoop = [
  [147.24, 523.51],
  [147.48, 526.73],
  [150.11, 526.32],
  [153.84, 523.69],
  [158.5, 521.55],
  [164.7, 521.59],
  [170.16, 522.69],
  [172.05, 518.62],
  [169.74, 513.63],
  [164.95, 512.56],
  [160.91, 514.44],
  [156.52, 518.8],
  [152.03, 521.38],
  [149.06, 522.35],
];
export function nearStage(p: Point) {
  return Math.abs(p.x - bandstand.x) < 14 && Math.abs(p.z - bandstand.z) < 13;
}
export function stageOpen(u: number, d: number) {
  if (d >= 2.22 || Math.abs(u) > 8.17 || (d <= -0.36 && Math.hypot(u, d) > 8.32)) return;
  if (d > -0.36) return Math.abs(u) < 2.557;
  // Room behind the keyboard and around the curved sounding board.
  if (Math.hypot(u, d) > 7.064 || (Math.abs(u) < 1.02 && d > -4.155 && d < -0.495)) return false;
  return true;
}
export function stageLift(p: Point, floor: number) {
  const { u, d } = localStage(p);
  if (!stageOpen(u, d)) return 0;
  return Math.max(0, deckHeight - floor) * Math.max(0, Math.min(1, (2.22 - d) / 2.19));
}
export function stageWalk(nav: WalkGrid, p: Point, dx: number, dz: number) {
  const count = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.071));
  const du = (dx * c - dz * s) / count,
    dd = (dx * s + dz * c) / count;
  let { u, d } = localStage(p);
  const open = (u: number, d: number) => stageOpen(u, d) ?? nav.positionOpen(stagePoint(u, d));
  for (let i = 0; i < count; i++) {
    if (open(u + du, d)) u += du;
    if (open(u, d + dd)) d += dd;
  }
  const next = stagePoint(u, d);
  p.x = next.x;
  p.z = next.z;
}
export function parkFixtures() {
  const fixtures: Fixture[] = [];
  function wall(x: number, z: number, radius: number, top: number) {
    fixtures.push({ x, z, radius, parts: [{ radius, bottom: 0, top }] });
  }
  for (const [x, z, yaw] of benches) {
    for (let i = -1; i <= 1; i++) wall(x + i * 0.691 * Math.cos(yaw), z - i * 0.691 * Math.sin(yaw), 0.304, 0.83);
  }
  for (const [x, z] of lamps) wall(x, z, 0.112, 3.98);
  wall(willow.x, willow.z, 0.704, 8.5);
  for (const side of [-1, 1])
    for (let i = 0; i < 8; i++) {
      const p = stagePoint(side * (3.014 + i * 0.694), 0.282);
      wall(p.x, p.z, 0.374, 2.47);
    }
  return fixtures;
}
// Keep the lawn open between the kiosk and the tower. Remove saplings
// growing through the stonework or the pond while retaining the outer grove.
export function parkTree(x: number, z: number) {
  if (x < 57 || x > 198 || z < 426 || z > 551) return 0;
  if (
    Math.hypot(x - 159.65, z - 493.2) < 10.3 ||
    Math.hypot(x - 150, z - 486) < 2.1 ||
    Math.hypot(x - willow.x, z - willow.z) < 8.7 ||
    Math.hypot(x - 96, z - 496) < 2 ||
    Math.hypot(x - 73, z - 485) < 2
  )
    return -1;
  if (x > 119 && x < 170 && z > 452 && z < 481) return 0;
  return 3;
}

export function parkSeats() {
  return benches.flatMap(([x, z, a]) =>
    [-0.589, 0, 0.589].map((d) => ({
      x: x + Math.cos(a) * d,
      z: z - Math.sin(a) * d,
      yaw: a + Math.PI,
      occupied: false,
      reserved: d === 0,
    })),
  );
}
export function clearParkTrees(data: Int16Array, cx: number, cz: number, terrain: (x: number, z: number) => number) {
  if (cx !== 500 || cz !== 500) return data;
  let next = 0;
  for (let i = 0; i < data.length; i += 4) {
    const x = cx + data[i] / 16,
      z = cz + data[i + 2] / 16;
    const profile = parkTree(x, z);
    if (profile < 0) continue;
    if (next !== i) data.copyWithin(next, i, i + 4);
    if (profile === 3) data[next + 3] = Math.min(218, Math.round(data[i + 3] * 1.55));
    next += 4;
  }
  // Mature grove immediately behind the stage and around the water.
  const grove = [
    [69, 489, 16],
    [77, 485, 19],
    [70, 517, 17],
    [78, 515, 15],
    [85, 518, 21],
    [88, 482, 18],
    [77, 481, 16],
    [68, 477, 19],
    [167, 533, 18],
    [148, 539, 16],
    [136, 528, 19],
    [123, 510, 17],
    [172, 484, 20],
    [184, 488, 14],
  ];
  const trees = new Int16Array(next + grove.length * 4);
  trees.set(data.subarray(0, next));
  for (const [x, z, h] of grove) {
    trees.set([(x - cx) * 16, Math.round(terrain(x, z) * 16), (z - cz) * 16, h * 10], next);
    next += 4;
  }
  return trees;
}
