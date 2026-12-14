import type { Fixture } from './game.ts';

// Sportpleinpad runs along the northern edge of the skatepark. u goes east
// along the path and v south towards the athletics track.
export const skate = { x: 2225.3, z: -476.1, yaw: 0.127 };
const c = Math.cos(skate.yaw),
  s = Math.sin(skate.yaw);
export function parkPoint(u: number, v: number) {
  return { x: skate.x + c * u + s * v, z: skate.z - s * u + c * v };
}
export function parkLocal(x: number, z: number) {
  return { u: (x - skate.x) * c - (z - skate.z) * s, v: (x - skate.x) * s + (z - skate.z) * c };
}
export const funbox = { u: 15.31, v: 2.55, half: 2.92, depth: 2.02, top: 1.04, flat: 0.59, height: 0.42 };
const centre = parkPoint(funbox.u, funbox.v);
// The four sloping faces meet a level top. Both wheel contacts sample
// this same surface, including when the board crosses it diagonally.
export function bankHeight(x: number, z: number) {
  if (Math.abs(x - centre.x) > 3.4 || Math.abs(z - centre.z) > 2.7) return 0;
  const { u, v } = parkLocal(x, z);
  const a = (funbox.half - Math.abs(u - funbox.u)) / (funbox.half - funbox.top);
  const b = (funbox.depth - Math.abs(v - funbox.v)) / (funbox.depth - funbox.flat);
  return Math.max(0, Math.min(a, b, 1)) * funbox.height;
}

export const clayCourts = [
  { u: -55.65, v: -37.65, across: true },
  { u: -55.65, v: -20.56, across: true },
  { u: -17.9, v: -29.15, across: false },
  { u: 23.7, v: -22.38, across: false },
];
export const padelCourts = [
  { u: 2.82, v: -25.93 },
  { u: 2.82, v: -14.46 },
];
export const clayBounds = [
  [-73.6, -47, -37.7, -11.2],
  [-26.5, -47, -9.6, -10.25],
  [15.45, -39.8, 32.1, -4.88],
];
export function courtGround(x: number, z: number) {
  if (Math.abs(x - 2205) > 78 || Math.abs(z + 492) > 41) return false;
  const { u, v } = parkLocal(x, z);
  return (
    clayBounds.some(([a, b, d, e]) => u > a && u < d && v > b && v < e) ||
    (u > -8.3 && u < 14.4 && v > -32 && v < -8) ||
    (u > 0 && u < 38.4 && v > (u < 29.8 ? 0 : 7.6) && v < Math.min(14.4, 3.7 + 0.626 * u))
  );
}

function site(name: string, u: number, v: number, angle = 0, stretch = 1, drop = 0) {
  return { name, ...parkPoint(u, v), rotation: skate.yaw + angle, stretch, drop };
}
const halfTurn = Math.PI / 2;
export const parkSites: ReturnType<typeof site>[] = [site('Tennishal', 14.11, -56.57)];
const barriers: Fixture[] = [];
function line(u: number, v: number, x: number, z: number, radius: number, top: number) {
  const count = Math.ceil(Math.hypot(x - u, z - v) / (radius + 0.24));
  for (let i = 0; i <= count; i++) {
    const p = parkPoint(u + ((x - u) * i) / count, v + ((z - v) * i) / count);
    barriers.push({ ...p, radius, parts: [{ radius, bottom: 0, top }] });
  }
}
function panels(name: string, u: number, v: number, x: number, z: number) {
  const count = Math.round(Math.hypot(x - u, z - v) / 2);
  const angle = Math.atan2(v - z, x - u);
  const scale = Math.hypot(x - u, z - v) / (2 * count);
  for (let i = 0; i < count; i++) {
    const a = u + ((x - u) * (i + 0.5)) / count,
      b = v + ((z - v) * (i + 0.5)) / count;
    parkSites.push(site(name, a, b, angle, scale));
    if (name === 'Padelwand') parkSites.push(site('Glas', a, b, angle, scale));
  }
  line(u, v, x, z, 0.066, name === 'Padelwand' ? 4 : 3.1);
}
// The doubles courts share an enclosure on the west. Windscreens stop
// short of the gates, with open mesh along the service side.
for (const [a, b, d, e] of clayBounds) {
  panels('Gaas', a, b, d, b);
  panels('Gaas', a, b, a, e);
  panels('Gaas', d, b, d, e);
  const mid = (a + d) * 0.5 + (a < -50 ? 4 : 0);
  panels('Winddoek', a, e, mid - 1, e);
  panels('Winddoek', mid + 1, e, d, e);
  for (const u of [a, d])
    for (const v of [b + 6, e - 6]) parkSites.push(site('Lichtmast', u, v, u === a ? 0 : Math.PI));
}
for (const { u, v, across } of clayCourts) {
  const a = across ? 0 : 6.25,
    b = across ? 6.25 : 0;
  parkSites.push(site('Tennisnet', u, v, across ? halfTurn : 0));
  line(u - a, v - b, u + a, v + b, 0.08, 1.08);
}
for (const { u, v } of padelCourts) {
  for (const side of [-1, 1]) {
    panels('Padelwand', u + 10 * side, v - 5, u + 10 * side, v + 5);
    for (const dir of [-1, 1]) {
      panels('Padelwand', u + 10 * dir, v + 5 * side, u + 6 * dir, v + 5 * side);
      panels('Gaas', u + 6 * dir, v + 5 * side, u + 1 * dir, v + 5 * side);
    }
    parkSites.push(site('Lichtmast', u + 6 * side, v + 5, -halfTurn));
  }
  parkSites.push(site('Padelnet', u, v, halfTurn));
  line(u, v - 4.9, u, v + 4.9, 0.06, 0.94);
}

export const skateEnds = [
  { name: 'Quarterpipe', u: 5.27, v: 2.92, length: 2.24, width: 2.96, angle: 0 },
  { name: 'Bank', u: 25.51, v: 2.65, length: 3.13, width: 4.36, angle: Math.PI },
  { name: 'Bank', u: 35.75, v: 10.46, length: 3.13, width: 4.36, angle: Math.PI },
];
for (const { name, u, v, length, width, angle } of skateEnds) {
  parkSites.push(site(name, u, v, angle));
  for (const side of [-1, 0, 1]) {
    const x = u + side * (length / 2 - 0.47);
    line(x, v - width / 2 + 0.39, x, v + width / 2 - 0.39, 0.5, 2.1);
  }
}
parkSites.push(site('Funbox', funbox.u, funbox.v, 0, 1, funbox.height));
parkSites.push(site('Grindrail', 15.3, 7.44));
line(12.66, 7.44, 17.94, 7.44, 0.084, 0.54);
for (const [u, v] of [
  [22.4, 13.33],
  [30.4, 13.29],
]) {
  parkSites.push(site('Ledge', u, v));
  line(u - 1.42, v, u + 1.42, v, 0.32, 0.4);
}
// Low clipped border along the track, away from the sprint strip and
// the two paths leading to the courts.
for (const [u, v, x, z] of [
  [-71, -9.8, -53.4, -9.8],
  [-49.9, -9.8, -42, -9.8],
  [-36, -8.4, -19.8, -8.4],
  [-16.3, -8.4, -12, -8.4],
  [0.2, 4.2, 17.6, 15.2],
  [17.6, 15.2, 37.7, 15.2],
]) {
  const count = Math.round(Math.hypot(x - u, z - v) / 2);
  for (let i = 0; i < count; i++)
    parkSites.push(
      site(
        'Haag',
        u + ((x - u) * (i + 0.5)) / count,
        v + ((z - v) * (i + 0.5)) / count,
        Math.atan2(v - z, x - u),
        Math.hypot(x - u, z - v) / (count * 2),
      ),
    );
  line(u, v, x, z, 0.36, 0.78);
}
export function skateparkFixtures() {
  return barriers;
}
