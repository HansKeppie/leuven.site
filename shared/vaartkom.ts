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
// Centre of the 39.25 m warehouse elevation. Its loading bays face
// across Victor Broosplein, almost perpendicular to the north bank.
export const warehouseYaw = Math.atan2(39, 4.4375);
export function warehousePoint(u: number, d: number) {
  const c = Math.cos(warehouseYaw),
    s = Math.sin(warehouseYaw);
  return { x: -14.71875 + c * u + s * d, z: -872 - s * u + c * d };
}

// The straight centreline through the plaza cuts through the terrace.
// Curve past the tables and return between the piers and planters.
export function quayPromenade(points: [number, number][]): [number, number][] {
  const bend = points.findIndex(([x, z]) => Math.hypot(x - 112.83, z + 883.34) < 0.5);
  if (bend <= 0 || bend === points.length - 1) return points;
  const lane = [
    [45, -12.7], [38, -11.2], [31, -9.6], [13, -9.6], [8, -10.65],
    [3, -12.1], [-1, -12.1], [-9, -12.18], [-14, -12.18], [-27, -11.93], [-38, -12.85],
  ].map(([u, d]): [number, number] => {
    const p = quay(u, d);
    return [p.x, p.z];
  });
  return [...points.slice(0, bend), ...lane, ...points.slice(bend + 1)];
}
export const landing = { ...quay(13.8, -2.62), yaw: -2.34 };
export const slip = { u: 19, d: 5.51, heading: 0.116 };
export const steps = 15.27;
const plank = waterline + 0.5295;
const lookout = waterline + 1.23;
// Recover only the strip supported by the boarding pier. The 1.5 m
// navigation cells straddle both the wall and the open basin.
export function pierPath({ x, z }: Point) {
  if (x < 76 || x > 110 || z < -877 || z > -843) return false;
  const { u, d } = localQuay(x, z);
  return onPier(u, d) || onLookout(u, d);
}
export function onPier(u: number, d: number) {
  return (Math.abs(u - steps) < 0.82 && d > -1.5 && d < 2.4) || (u > 12.48 && u < 27.5 && d > 0.3 && d < 2.69);
}
export function onLookout(u: number, d: number) {
  return (u > -1 && u < 6.12 && d > 5.47 && d < 21.39) || (Math.abs(u - 5) < 1.16 && d > -1.4 && d < 29.4);
}
// Heights are the top surfaces of H_Tuin and P_Steiger in haven.py.
// The upper tread overlaps the one below it by 55 mm.
export function quayHeight(x: number, z: number, ground = -Infinity) {
  if (x < 66 || x > 109 || z < -877 || z > -843) return;
  const { u, d } = localQuay(x, z);
  if (Math.abs(u - 5) <= 1.44) {
    if (d >= -1.25 && d < 5.155) return Math.max(ground, lookout + 0.211 + (d - 5.155) * 0.045);
    if (d > 21.705 && d <= 29.1) return Math.max(ground, lookout + 0.211 - (d - 21.705) * 0.062);
  }
  if (u >= -8.4 && u <= 6.45 && Math.abs(d - 13.43) <= 8.275) return lookout + 0.211;
  if (u >= -8.82 && u <= 0.4 && Math.abs(d - 13.43) <= 8.695) return lookout + 0.038;
  if (Math.abs(u - steps) <= 1.07 && d >= -0.295 && d <= 1.41)
    return waterline + 1.265 - Math.max(0, Math.ceil((d - 0.035) / 0.275)) * 0.123;
  if (u >= 12.1 && u <= 27.9 && d > -0.13 && d <= 3.12) return plank;
}
export function atPier(p: Point) {
  const { u, d } = localQuay(p.x, p.z);
  return u > 10 && u < 30 && d > -7 && d < 3.12;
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
const coffeeBenches = [133.09, 141.81];
const floridaTables = [186.91, 190.41, 193.91];
export function quaySeats() {
  return benches.flatMap((u) =>
    [-1, 1].flatMap((sign) =>
      [-1.28, 0, 1.28].map((offset) => ({
        ...quay(u + offset, 13.46 + sign * 0.75),
        yaw: -canalAngle + (sign > 0 ? 0 : Math.PI),
        occupied: false,
      })),
    ),
  ).concat(
    coffeeBenches.flatMap((u) =>
      [-1, 0, 1].map((offset) => ({
        ...quay(u + offset, -14.77),
        yaw: -canalAngle,
        occupied: false,
      })),
    ),
  );
}
export function lookoutSeats() {
  const viewing = [15.25, 16.62, 18, 19.37].map((d, index) => ({
    reserved: index === 1,
    ...quay(-3.59, d),
    yaw: Math.PI / 2 - canalAngle,
    occupied: false,
  }));
  const edge = [6.8, 8.52, 10.24, 11.96, 13.68, 15.4, 17.12, 18.84, 20.56].map((d) => ({
    ...quay(6.02, d),
    yaw: -Math.PI / 2 - canalAngle,
    occupied: false,
  }));
  return [...viewing, ...edge];
}
export function quayFixtures() {
  const fixtures: Fixture[] = [];
  function solid(p: Point, radius: number, top: number) {
    fixtures.push({ ...p, radius, parts: [{ radius, bottom: 0, top }] });
  }
  // Match the arcade columns and the two terraces in north_quay.py.
  for (const [left, span, count, d] of [[-24.7, 12.73, 2, -15.319], [0.211, 26.86, 4, -15.299]])
    for (let i = 0; i <= count; i++) solid(quay(left + i * span / count, d), 0.53, 6.72);
  for (const u of [-75.25, -72.97]) solid(quay(u, -17.53), 0.39, 4.56);
  for (const u of [-88.431, -85.869, -79.986])
    for (let i = -2; i <= 2; i++) solid(quay(u + i * 0.45, -17.681), 0.32, 0.88);
  for (const u of [61.476, 70.218, 72.821]) solid(quay(u, -15.887), 0.425, 3.38);
  for (const u of [-1.29, 3.08])
    for (let i = -3; i <= 3; i++)
      for (const d of [0.878, 1.556]) solid(warehousePoint(u + i * 0.564, d), 0.447, Math.abs(i) === 3 ? 1.42 : 0.56);
  function terrace(point: typeof quay, u: number, d: number) {
    for (const dx of [-0.73, 0.73]) solid(point(u + dx, d), 0.33, 0.9);
    fixtures.push({
      ...point(u, d),
      radius: 0.435,
      parts: [
        { radius: 0.435, bottom: 0, top: 0.76 },
        { radius: 0.03, bottom: 0.76, top: 2.88 },
        { radius: 1.35, bottom: 2.36, top: 2.88 },
      ],
    });
  }
  for (const u of [14.685, 18.775, 25.049]) terrace(quay, u, -13.303);
  for (const u of [-4.83, -1.27, 7.22]) terrace(warehousePoint, u, 4.24);
  for (const u of coffeeBenches)
    for (let i = -3; i <= 3; i++)
      fixtures.push({ ...quay(u + i * 0.423, -14.77), radius: 0.31, parts: [{ radius: 0.29, bottom: 0, top: 0.54 }] });
  for (const u of floridaTables)
    for (const du of [-0.764, 0, 0.764]) {
      const radius = du === 0 ? 0.47 : 0.33;
      const parts = [{ radius, bottom: 0, top: du === 0 ? 0.84 : 1.04 }];
      if (du === 0) parts.push({ radius: 0.03, bottom: 0.84, top: 2.73 }, { radius: 1.56, bottom: 2.24, top: 3.08 });
      fixtures.push({ ...quay(u + du, -5.466), radius, parts });
    }
  for (const sign of [-1, 1]) {
    for (let i = 0; i <= 7; i++) {
      const { x, z } = quay(steps + sign * 1.05, -0.16 + 0.22 * i);
      fixtures.push({ x, z, radius: 0.074, parts: [{ radius: 0.056, bottom: 0, top: 1 }] });
    }
  }
  for (const u of [12.41, 27.47])
    for (const d of [0.18, 2.91])
      fixtures.push({ ...quay(u, d), radius: 0.152, parts: [{ radius: 0.152, bottom: 0, top: 0.53 }] });
  for (const [start, end] of [
    [-0.18, 5.155],
    [21.705, 27.94],
  ])
    for (const u of [3.68, 6.32])
      for (let j = 0; j <= 16; j++)
        fixtures.push({
          ...quay(u, start + ((end - start) * j) / 16),
          radius: 0.105,
          parts: [{ radius: 0.06, bottom: 0, top: 1.04 }],
        });
  for (const d of [5.26, 21.6])
    for (let i = 0; i < 10; i++)
      fixtures.push({ ...quay(0.32 + 0.336 * i, d), radius: 0.105, parts: [{ radius: 0.06, bottom: 0, top: 1.04 }] });
  for (let i = 0; i <= 33; i++)
    fixtures.push({ ...quay(6.137, 5.65 + 0.47 * i), radius: 0.32, parts: [{ radius: 0.265, bottom: 0, top: 0.49 }] });
  for (let i = 0; i <= 8; i++)
    fixtures.push({ ...quay(-3.76, 14.91 + 0.6 * i), radius: 0.52, parts: [{ radius: 0.45, bottom: 0, top: 1.02 }] });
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
