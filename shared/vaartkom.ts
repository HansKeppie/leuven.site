import type { Fixture, Point } from './game.ts';

// Local quay coordinates. u increases down the basin, d runs across from the
// north bank. Surveyed positions are in the packed Leuven ground tile 0_0.
export const canalAngle = Math.atan(0.123);
const c = Math.cos(canalAngle),
  s = Math.sin(canalAngle);
export const waterline = 17.5;
export function quay(u: number, d: number) {
  return { x: 80 + u * c - d * s, z: -874.5 + u * s + d * c };
}
export function localQuay(x: number, z: number) {
  return { u: (x - 80) * c + (z + 874.5) * s, d: (z + 874.5) * c - (x - 80) * s };
}
export const landing = { ...quay(13.8, -2.62), yaw: -2.34 };
export const slip = { u: 19, d: 5.51, heading: 0.116 };
export function atPier(p: Point) {
  const { u, d } = localQuay(p.x, p.z);
  return u > 10 && u < 30 && d > -7 && d < 2;
}
export function north(u: number) {
  return -Math.min(1, Math.max(0, (u - 93) / 39)) * 1.41 + Math.max(0, u - 132) * 0.0053;
}
export function south(u: number) {
  return 27.72 + 0.017 * u + Math.min(1, Math.max(0, (u - 90) / 25)) * 2.33;
}
export function inBasin(x: number, z: number) {
  if (x < 74 || x > 378 || z < -876 || z > -800) return false;
  const { u, d } = localQuay(x, z);
  return u >= 0 && u <= 295 && d > north(u) && d < south(u);
}
export const moorings = [
  ...[42, 58, 77, 97, 128, 147, 170, 194, 215, 243].map((u) => ({ u, d: north(u) + 4 })),
  ...[12, 30, 51, 70, 95, 113, 142, 163, 187, 209, 231].map((u) => ({ u, d: south(u) - 3.4 })),
];
export const beds = [-41, -30, -19, -8].flatMap((u) => [4.2, 22.7].map((d) => ({ u, d })));
export const tubs = [-25, -11, 34, 52, 66, 84, 108, 124, 141, 171, 193, 234, 265].map((u) => ({
  u,
  d: north(u) - 1.21,
}));
export const benches = [-38, -30, -22];
export function quaySeats() {
  return benches.flatMap((u) =>
    [-1, 1].flatMap((sign) =>
      [-1.28, 0, 1.28].map((offset) => ({
        ...quay(u + offset, 13.46 + sign * 0.75),
        yaw: -canalAngle + (sign > 0 ? 0 : Math.PI),
        occupied: false,
      })),
    ),
  );
}
export function quayFixtures() {
  const fixtures: Fixture[] = [];
  for (const { u, d } of beds)
    for (let i = -3; i <= 3; i++) {
      const radius = 1.19;
      fixtures.push({ ...quay(u + i * 1.14, d), radius, parts: [{ radius, bottom: 0, top: 0.68 }] });
    }
  for (const u of benches)
    for (const offset of [-1.17, 0, 1.17]) {
      const radius = 0.99;
      fixtures.push({ ...quay(u + offset, 13.46), radius, parts: [{ radius, bottom: 0, top: 0.5 }] });
    }
  for (const { u, d } of tubs)
    for (const offset of [-1.12, 0, 1.12]) {
      const radius = 0.56;
      fixtures.push({ ...quay(u + offset, d), radius, parts: [{ radius, bottom: 0, top: 1.04 }] });
    }
  return fixtures;
}
