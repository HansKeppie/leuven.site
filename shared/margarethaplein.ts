import type { Fixture } from './game.ts';

// u follows the platform towards Diestsestraat. d faces the church.
export const margaretha = { x: 59.9, z: -13.5, yaw: -0.623 };
const c = Math.cos(margaretha.yaw),
  s = Math.sin(margaretha.yaw);
export const margarethaPoint = (u: number, d: number) => ({
  x: margaretha.x + c * u + s * d,
  z: margaretha.z - s * u + c * d,
});
export const freedomTree = { x: 47.8125, z: -24 };
export const treeSeats = [0, Math.PI / 2, Math.PI, -Math.PI / 2].map((angle) => {
  const yaw = margaretha.yaw + angle;
  return { x: freedomTree.x + 1.673 * Math.sin(yaw), z: freedomTree.z + 1.673 * Math.cos(yaw), yaw };
});
export const churchSeats = [-6.8, -3.85].map((u) => ({ ...margarethaPoint(u, 20.56), yaw: margaretha.yaw + Math.PI }));
export const margarethaSeats = [...treeSeats, ...churchSeats];
export const screen = (u: number) => -1.304 + 0.0095 * u * u;
export const platformSeats = [-7.5, -2.5, 2.5, 7.5].map((u) => ({
  ...margarethaPoint(u, screen(u) + 0.559),
  yaw: margaretha.yaw - Math.atan(0.019 * u),
}));

// Gaps between the benches keep the platform and both screen openings clear.
export const waitingAtShelter = [
  { u: -5.58, d: 0.79, turn: 0.47 },
  { u: -4.59, d: 0.98, turn: -0.98 },
  { u: 4.76, d: 0.83, turn: -0.43 },
].map(({ u, d, turn }) => ({ ...margarethaPoint(u, screen(u) + d), yaw: margaretha.yaw + turn }));

export function margarethaFixtures() {
  const out: Fixture[] = [];
  function column(p: { x: number; z: number }, radius: number, top: number) {
    out.push({ x: p.x, z: p.z, radius, parts: [{ radius, bottom: 0, top }] });
  }
  for (const spot of waitingAtShelter) column(spot, 0.26, 1.84);
  column(freedomTree, 0.29, 5.5);
  for (const seat of [...margarethaSeats, ...platformSeats]) {
    for (let i = -2; i <= 2; i++)
      column({ x: seat.x + 0.388 * i * Math.cos(seat.yaw), z: seat.z - 0.388 * i * Math.sin(seat.yaw) }, 0.314, 0.93);
  }
  // Slim panes leave a gap behind the shelter between the two wings.
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 27; i++) {
      const u = sign * (1.39 + i * 0.35);
      column(margarethaPoint(u, screen(u)), 0.189, 2.39);
    }
    for (const u of [2.5, 7.5]) column(margarethaPoint(u * sign, screen(u) + 0.181), 0.139, 3.54);
  }
  return out;
}

// The generated work site and stack of crates occupy the footway at
// the choir. Keep the public path open all the way to Diestsestraat.
export function onChoirPath(kind: string, x: number, z: number) {
  if (kind !== 'works' && kind !== 'crates') return false;
  const u = c * (x - margaretha.x) - s * (z - margaretha.z);
  const d = s * (x - margaretha.x) + c * (z - margaretha.z);
  return u > 29 && u < 47 && d > 14 && d < 19;
}
