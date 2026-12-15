import type { Site } from './livingCity.ts';
import type { Point, Fixture } from './game.ts';

// Local +u runs towards the south-east goal. The players' tunnel and
// the main entrance are on the +d side of the centre line.
export const ground = { x: -425.13, z: 1274.37, y: 24.77, yaw: -0.837 };
const c = Math.cos(ground.yaw),
  s = Math.sin(ground.yaw);
export const stadiumPoint = (u: number, d: number, yaw = 0) => ({
  x: ground.x + c * u + s * d,
  z: ground.z - s * u + c * d,
  yaw: ground.yaw + yaw,
});
export function localPitch(p: Point) {
  const x = p.x - ground.x,
    z = p.z - ground.z;
  return { u: c * x - s * z, d: s * x + c * z };
}
export const riverside = { x: -316.34, z: 1218.378, y: 26.05, yaw: 1.134 };
const rs = Math.sin(riverside.yaw),
  rc = Math.cos(riverside.yaw);
// The roof has three levels. Launch from the pitch-side coping, clear
// of the recessed top floor and the equipment up on its roof.
const coping = 80.6;
const edgeX = riverside.x - 12 * rc - 9.61 * rs,
  edgeZ = riverside.z + 12 * rs - 9.61 * rc;
export const riversideLaunch = {
  x: edgeX,
  z: edgeZ,
  y: coping,
  yaw: Math.atan2(edgeX - ground.x, edgeZ - ground.z),
};
export const forecourt = stadiumPoint(0, 86);
export const tunnel = stadiumPoint(0, 45);
export const penaltySpot = stadiumPoint(40.823, -0.144, -Math.PI / 2);
export function byGate(p: Point) {
  const { u, d } = localPitch(p);
  return (Math.abs(u) < 8 && d >= 73.25 && d < 90.5) || (Math.abs(Math.abs(u) - 46) < 8 && d >= 62 && d < 74.75);
}
export function stairsLift(p: Point, floor: number) {
  const { u, d } = localPitch(p);
  if (Math.abs(u) > 6.42 || d > 80.42 || d < 73) return 0;
  // Ease onto the plinth and follow the five treads to the glass doors.
  const base = Math.max(0, ground.y - 0.554 - floor) * Math.min(1, (80.42 - d) / 0.65, (6.42 - Math.abs(u)) / 0.49);
  const stairs = Math.max(0, Math.min(1, (79.258 - d) / 1.795, (5.46 - Math.abs(u)) / 0.32));
  return base + 0.494 * stairs;
}
export function inGround(p: Point) {
  const { u, d } = localPitch(p);
  return Math.abs(u) < 56.65 && Math.abs(d) < 35.27;
}
export function stadiumRoof(x: number, z: number) {
  const rx = x - riverside.x,
    rz = z - riverside.z;
  const along = rx * rc - rz * rs,
    across = rx * rs + rz * rc;
  if (along <= -32 && along > -32.6 && Math.abs(across) < 3.3) return coping;
  if (Math.abs(along) < 32 && Math.abs(across) < 10) {
    if (Math.abs(along) > 28.5 || Math.abs(across) > 6.1) return coping;
    if (Math.abs(across - 0.75) < 2.4 && [-23.66, -3.43, 18.81].some((x) => Math.abs(along - x) < 2.95)) return 84.99;
    return 83.44;
  }
  if (Math.hypot(x - ground.x, z - ground.z) > 110) return -Infinity;
  const a = localPitch({ x, z }),
    u = Math.abs(a.u),
    d = Math.abs(a.d);
  if (Math.abs(u - 56.16) < 3 && Math.abs(d - 39.41) < 3) return ground.y + 32.72;
  if (u < 55 && d >= 36 && d < 59) return ground.y + (a.d > 0 ? 17.76 : 10.59);
  if (d < 34.45 && u > 57 && u < 71.3) return ground.y + 10.53;
  if (a.u >= -18.9 && a.u < 37 && a.d >= 59 && a.d < 74) return ground.y + 12.39;
  return -Infinity;
}
// Keep an open approach between the bicycle stands and the car park.
export const stadiumParking: Site[] = [];
for (const [u, d, count] of [
  [-7.63, 78, 3],
  [7.63, 78, 6],
  [24.7, 78, 5],
  [38.5, 69, 3],
  [50.2, 69, 3],
]) {
  for (let i = 0; i < count; i++) {
    const { x, z, yaw } = stadiumPoint(u + Math.sign(u) * 2.34 * i, d);
    stadiumParking.push(['rack', x, z, yaw, 719 + i * 91 + Math.round(u)]);
  }
}
for (const [start, d, count] of [
  [-11, 90, 17],
  [12, 100, 14],
  [59, 67, 7],
]) {
  for (let i = 0; i < count; i++) {
    if (i === 4 || i === 8 || i === 9 || (start < 0 && (i === 2 || i === 3))) continue;
    const { x, z, yaw } =
      d === 67
        ? stadiumPoint(start, d + 3.26 * i, i % 2 ? 0 : Math.PI)
        : stadiumPoint(start + i * 3.25, d + 0.21 * Math.sin(i), i % 3 ? -Math.PI / 2 : Math.PI / 2);
    stadiumParking.push([i === 6 ? 'van' : 'car', x, z, yaw, i * 61 + d * 37]);
  }
}
// Crown groups on the athletics side, at the fork, and along both banks
// of the side channel behind the long stand. Keep the towpath clear.
// prettier-ignore
export const dreefTrees = [
  [-561, 1218, 24], [-563, 1236, 22], [-557, 1284, 25], [-545, 1287, 28],
  [-525, 1299, 26], [-523, 1311, 24], [-552, 1196, 22], [-541, 1189, 25],
  [-533, 1183, 23], [-524, 1174, 15], [-531, 1170, 9], [-519, 1164, 23], [-507, 1156, 24],
  [-516, 1205, 9], [-499, 1189, 13], [-491, 1179, 12], [-483, 1174, 12],
  [-473, 1178, 17], [-464, 1181, 17], [-454, 1185, 20], [-448, 1192, 20],
  [-438, 1195, 16], [-429, 1195, 17], [-415, 1185, 19], [-405, 1189, 15],
  [-400, 1207, 18], [-390, 1211, 16], [-381, 1215, 16], [-374, 1218, 16],
  [-364, 1222, 19], [-355, 1225, 17], [-450, 1166, 12], [-443, 1168, 19],
  [-436, 1172, 18], [-425, 1176, 11], [-415, 1179, 12], [-409, 1181, 14], [-333, 1277, 16],
];
export function stadiumFixtures() {
  const obstacles: Fixture[] = [];
  function block(u: number, d: number, radius: number, top: number) {
    const { x, z } = stadiumPoint(u, d);
    obstacles.push({ x, z, radius, parts: [{ radius, bottom: 0, top }] });
  }
  for (const side of [-1, 1]) {
    block(side * 5.86, 77.72, 0.172, 5.3);
    block(side * 4.429, 76.291, 0.118, 4.4);
    for (let u = -53; u <= 53; u += 2) block(u, side * 38.47, 1.98, side > 0 ? 18 : 11);
    for (let d = -33; d <= 33; d += 2) block(side * 59.95, d, 2, 11);
    for (let d = -33; d <= 33; d += 2) block(side * 69.21, d, 1.84, 11);
    for (let u = -53; u <= 53; u += 2) block(u, side * (side > 0 ? 56.42 : 47.77), 1.87, side > 0 ? 18 : 11);
    for (let x = 0; x < 8; x += 1.8) block(side * (39.36 + x * 1.9), 60.87, 2.52, 4.7);
  }
  for (let j = 0; j < 16; j++) block((j - 7.5) * 6.82, -57.15, 0.21, 9.2);
  for (let d = 60; d <= 70; d += 2) block(-16, d, 2.7, 11);
  for (let u = -16; u <= 34; u += 2) block(u, 71.25, 2.74, 11);
  for (const [x, z, h] of dreefTrees) {
    const radius = h / 65;
    obstacles.push({ x, z, radius, parts: [{ radius, bottom: 0, top: h * 0.39 }] });
  }
  return obstacles;
}

export function pitchWalk(p: Point, dx: number, dz: number) {
  let { u, d } = localPitch(p);
  const du = c * dx - s * dz,
    dd = s * dx + c * dz;
  const steps = Math.max(1, Math.ceil(Math.hypot(du, dd) / 0.16));
  function allowed(u: number, d: number) {
    if (d > 35.86) return Math.abs(u) < 1.618 && d < 48.75;
    if (d < -35.98 || Math.abs(u) > 56.92) return false;
    if (d > 34 && Math.abs(Math.abs(u) - 14.77) < 5.82) return false;
    // Leave the goal mouths clear, stop at the two side nets and goalposts.
    return Math.abs(u) < 52.029 || Math.abs(d) > 4.082 || Math.abs(u) > 55.07;
  }
  for (let i = 0; i < steps; i++) {
    if (allowed(u + du / steps, d)) u += du / steps;
    if (allowed(u, d + dd / steps)) d += dd / steps;
  }
  p.x = ground.x + c * u + s * d;
  p.z = ground.z - s * u + c * d;
}
