import layout from './kruidtuin.json' with { type: 'json' };
import type { Fixture, Point, WalkGrid } from './game.ts';

export const { origin, houses, lamps, radius, spring, island, hall } = layout;
export type Glasshouse = (typeof houses)[number];
const centre: Glasshouse = { name: 'Orangerie', u: 0, y: origin.y + hall.floor };
const pots = [...hall.palms, ...hall.citrus];
export const gardenAngle = -Math.atan(origin.slope);
const c = Math.cos(gardenAngle),
  s = Math.sin(gardenAngle);
export function gardenPoint(u: number, d: number, turn = 0) {
  return { x: origin.x + u * c + d * s, z: origin.z - u * s + d * c, yaw: gardenAngle + turn };
}
export function localGarden(p: Point) {
  const x = p.x - origin.x,
    z = p.z - origin.z;
  return { u: x * c - z * s, d: x * s + z * c };
}
export const fromGate = gardenPoint(66, 25, Math.PI / 2);
export const orangerie = gardenPoint(0, 24.8);
export const stops = layout.stops.map((row) => {
  const [u, d, x, z, nl, en, spot] = row as [number, number, number, number, string, string, string];
  return { nl, en, spot, u, d, at: gardenPoint(u, d, Math.atan2(u - x, d - z)), bloom: gardenPoint(x, z) };
});
export function inGarden(u: number, d: number) {
  return u > -62 && u < 73 && d > -9 && d < (u > 54 ? 43 : 79);
}
export function atGate(u: number, d: number) {
  return u > 82 && u < 109 && Math.abs(d - 24.8) < 6.6;
}
export function glasshouse(u: number, d: number) {
  const door = u < 0 ? -hall.door : hall.door;
  const inHall = Math.abs(u) < hall.halfWidth && d > -8.7 && d <= 0.7;
  if (inHall || (Math.abs(u - door) < 1.55 && d > 0.7 && d < 4.65))
    return { house: centre, inside: inHall, door };
  const house = houses[u < 0 ? 0 : 1],
    x = u - house.u;
  if (d < 0.3 || d > 14.1 || Math.abs(x) > radius + 0.18) return;
  const inside = Math.hypot(x, Math.max(0, d - spring)) < radius + 0.12;
  if (inside || (Math.abs(x) < 2.9 && d > 8.1)) return { house, inside };
}
// The Orangerie and both circular greenhouse footprints are solid on the street grid.
// Only a pedestrian at the open door can switch to the tiled interior.
export function gardenAccess(u: number, d: number) {
  if (Math.abs(u) < hall.halfWidth + 0.38 && d >= -9.24 && d < 1.42) {
    if (d >= -0.46) return Math.abs(Math.abs(u) - hall.door) < 0.8;
    if (Math.abs(u) > hall.halfWidth - 0.87 || d < -8.17) return false;
    if (pots.some(([x, z]) => Math.abs(x - u) < 0.94 && Math.abs(z - d) < 0.94)) return false;
    return !hall.flowers.some(([x, z]) => Math.abs(x - u) < 1.5 && Math.abs(z - d) < 1.06);
  }
  const x = u - houses[u < 0 ? 0 : 1].u;
  if (d < -0.08 || d > 10.9 || Math.abs(x) > radius + 0.6) return;
  if (Math.abs(x) < 0.87 && d > 7.23) return true;
  const r = Math.hypot(x, Math.max(0, d - spring));
  if (r > radius + 0.37) return;
  if (Math.abs(x) > 4.91 && d < 4.2) return false;
  return r < radius - 0.91 && d > 2.04 && Math.hypot(x / (island[0] + 0.43), (d - island[2]) / (island[1] + 0.43)) > 1;
}
export function gardenWalk(nav: WalkGrid, p: Point, dx: number, dz: number) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.064)),
    du = (dx * c - dz * s) / steps,
    dd = (dx * s + dz * c) / steps;
  let { u, d } = localGarden(p);
  const open = (a: number, b: number) => gardenAccess(a, b) ?? nav.positionOpen(gardenPoint(a, b));
  for (let i = 0; i < steps; i++) {
    if (open(u + du, d + dd)) {
      u += du;
      d += dd;
    } else if (du && open(u + du, d)) u += du;
    else if (dd && open(u, d + dd)) d += dd;
  }
  const next = gardenPoint(u, d);
  p.x = next.x;
  p.z = next.z;
}
// Coordinates follow the planting plots between mapped paths. The walkable
// lawns, both thresholds and the two perpendicular main paths stay clear.
type Bed = { u: number; d: number; yaw: number; kind: number };
export const beds: Bed[] = [];
function strip(x: number, z: number, X: number, Z: number, k: number) {
  const n = Math.ceil(Math.hypot(X - x, Z - z) / 1.17);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    beds.push({ u: x + (X - x) * t, d: z + (Z - z) * t, yaw: -Math.atan2(Z - z, X - x), kind: k });
  }
}
for (const side of [-1, 1]) {
  const flank = (x: number, z: number, X: number, Z: number, k: number) => strip(x * side, z, X * side, Z, k);
  flank(2.1, 10.64, 2.1, 21.44, 2);
  flank(2.2, 21.05, 38, 21.05, 0);
  flank(39.1, 19.93, 39.1, 9.63, 2);
  flank(2.47, 10.76, 5.34, 8.52, 0);
  flank(5.34, 8.52, 10.34, 8.53, 1);
  flank(10.34, 8.53, 13.71, 12.88, 1);
  flank(13.71, 12.88, 20.8, 15.48, 1);
  flank(20.8, 15.48, 26.67, 15.4, 1);
  flank(26.67, 15.4, 31.69, 12.82, 1);
  flank(31.69, 12.82, 35.88, 8.7, 1);
  flank(35.88, 8.7, 39.58, 8.87, 1);
  for (let j = 0; j < 20; j++) {
    const t = 0.27 + ((Math.PI - 0.54) * (j + 0.5)) / 20;
    const u = 22.72 - 8.32 * Math.cos(t);
    if (Math.abs(u - 22.72) > 1.65)
      beds.push({ u: side * u, d: spring + 8.32 * Math.sin(t), yaw: side * (t - Math.PI / 2), kind: 0 });
  }
  for (const v of [31.63, 37.57, 43.65]) {
    for (const a of [12.4, 19.8, 27.2])
      for (const delta of [-0.64, 0.64])
        flank(a, v + delta, a + 5.25, v + delta, Math.floor((v - 30) / 6 + delta + 2) % 3);
  }
  for (let i = 0; i < 3; i++) flank(5 + i * 1.35, 30.81, 5 + i * 1.35, 45.27, i);
}
// A small patch of pink flowers beside the common blue's pond stop.
const pondBed = localGarden(stops[3].bloom);
beds.push({ ...pondBed, yaw: Math.PI / 2, kind: 1 });
export const shrubs = [
  [-36, 12],
  [-34.8, 10.48],
  [-29, 17.4],
  [-16.1, 17.02],
  [16, 17.36],
  [34.7, 12.67],
  [36.32, 11.35],
  [-39.61, 39.42],
  [39.6, 38.17],
  [-31, 5.31],
  [31, 5.31],
  [-40, 3.54],
  [-50, 40.5],
  [-51.4, 40.8],
];
export const willows = [
  [-46, 13.28, 1.18],
  [-46.1, 34, 1.18],
  [-60.5, 35, 1.64],
  [-52.6, 39.12, 1.44],
  [-34.34, 16.57, 1.17],
  [35.8, 15.46, 1.14],
];
export const seats = [
  [-40.99, 20.25, -Math.PI / 2],
  [-39.5, 34.8, Math.PI / 2],
  [27.73, 27.05, Math.PI],
  [-21.45, 27.05, Math.PI],
  [13.93, 27.06, Math.PI],
];
export const trellises = [-1, 1].flatMap((sign) =>
  [14.45, 22.64, 29.3].flatMap((x) => [31.64, 43.65].map((z) => [x * sign, z])),
);
export function gardenSeats() {
  return seats.flatMap(([u, d, a]) =>
    [-0.65, 0, 0.65].map((offset) => ({
      ...gardenPoint(u + Math.cos(a) * offset, d - Math.sin(a) * offset, a),
      occupied: false,
      reserved: offset === 0,
    })),
  );
}
export function gardenFixtures() {
  const all: Fixture[] = [];
  function add(u: number, d: number, radius: number, top: number) {
    const { x, z } = gardenPoint(u, d);
    all.push({ x, z, radius, parts: [{ radius, bottom: 0, top }] });
  }
  for (const [u, d] of willows) add(u, d, 0.39, 3);
  for (const [u, d] of trellises) add(u, d, 0.56, 2.2);
  for (const [u, d, a] of seats)
    for (const offset of [-0.69, 0, 0.69]) add(u + Math.cos(a) * offset, d - Math.sin(a) * offset, 0.41, 1.04);
  for (const [u, d] of lamps) add(u, d, 0.18, 4.8);
  for (const [u, d] of shrubs) add(u, d, 1, 1.96);
  for (const { u, d } of beds) add(u, d, 0.49, 0.59);
  return all;
}

// Short bends keep visitors on the mapped paths around both planting beds.
const east = [
  [19.7, 12.13],
  [15.4, 10.36],
  [12.7, 6.56],
  [5.2, 6.56],
  [0, 9.3],
];
const turns = [
  east,
  east.map(([u, d]) => [-u, d]).reverse(),
  [
    [-25.91, 12],
    [-29.87, 10.63],
    [-33.25, 6.6],
    [-43.35, 5.75],
  ],
  [
    [-33.27, 24.8],
    [-33, 34.4],
  ],
];
export function butterflyPath(from: number, to: number): ReturnType<typeof gardenPoint>[] {
  if (from > to) return butterflyPath(to, from).reverse();
  const points = [stops[from].at];
  for (let i = from; i < to; i++) {
    for (const [u, d] of turns[i]) points.push(gardenPoint(u, d));
    points.push(stops[i + 1].at);
  }
  return points;
}
