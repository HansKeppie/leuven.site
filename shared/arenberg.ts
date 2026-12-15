import type { Fixture, Point, WalkGrid } from './game.ts';

// Blender origin on the lawn-facing wall. The court is behind it and
// the mill is on the Dijle at the west end of the range.
export const castle = { x: -1192.9, y: 23.8, z: 1814.55, yaw: 2.137 };
const s = Math.sin(castle.yaw),
  c = Math.cos(castle.yaw);
export function castlePoint(u: number, d: number, turn = 0) {
  return { x: castle.x + c * u + s * d, z: castle.z - s * u + c * d, yaw: castle.yaw + turn };
}
export function localCastle({ x, z }: Point) {
  x -= castle.x;
  z -= castle.z;
  return { u: c * x - s * z, d: s * x + c * z };
}
export const castleArrival = castlePoint(0, 62);
// Origin on the masonry corner by the mill bridge. +d is downstream.
export function millPoint(u: number, d: number) {
  return { x: -1261.125 + (d - u) * Math.SQRT1_2, z: 1913 - (d + u) * Math.SQRT1_2 };
}
export const millCentre = millPoint(-3.2, 6.13);
const bank = millPoint(-18.5, 10.1);
export const millBank = { ...bank, yaw: Math.atan2(bank.x - millCentre.x, bank.z - millCentre.z) };
export const millBridge = (u: number, side = 0) => millPoint(u, -1.238 + 0.0284 * u + side);
export const lawn = castlePoint(-30, 56);
export const boardingLawn = castlePoint(-20, 75, 0.48);
export const gateway = castlePoint(7.2, 17.4);
export const court = castlePoint(7.2, -28, Math.PI);
export function onLawn(x: number, z: number) {
  const { u, d } = localCastle({ x, z });
  // Keep the mature border trees. The open vista runs to the far path.
  return (u > -39 && u < 40 && d > -66 && d < 13) || (u > -39 && u < 43 && d >= 13 && d < 112);
}
export function parkTrees(data: Int16Array, cx: number, cz: number) {
  if (Math.abs(cx - castle.x) > 670 || Math.abs(cz - castle.z) > 670) return data;
  let next = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (onLawn(cx + data[i] / 16, cz + data[i + 2] / 16)) continue;
    if (next !== i) data.copyWithin(next, i, i + 4);
    next += 4;
  }
  return data.subarray(0, next);
}
export function castleFixtures() {
  const fixtures: Fixture[] = [];
  function wall(u: number, d: number, radius: number, top: number) {
    const { x, z } = castlePoint(u, d);
    fixtures.push({ x, z, radius, parts: [{ radius, bottom: 0, top }] });
  }
  for (const [left, right] of [
    [-37.5, 5.1],
    [9.3, 37.5],
  ]) {
    const n = Math.ceil((right - left - 2) / 1.53);
    for (let i = 0; i <= n; i++) {
      const u = left + 1 + (i * (right - left - 2)) / n;
      for (let d = 1.6; d < 11; d += 1.79) wall(u, d, 1.076, 1.06);
    }
  }
  for (const sign of [-1, 1]) {
    for (let d = 3; d < 12; d += 0.67) wall(7.2 + sign * 2.08, d, 0.211, 1.43);
    for (let i = 0; i <= 13; i++) wall(-50.03 + i * 0.9, -27 + sign * 2.68, 0.22, 1.09);
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i <= 24; i++) {
      const { u, d } = localCastle(millBridge(-13.49 + i * 0.515, sign * 1.448));
      wall(u, d, 0.15, 1.09);
    }
  }
  return fixtures;
}
// This is the one through passage in the solid map footprint. Only
// walkers use it, once the walls, gate and carriageway have loaded.
export function atGate(p: Point) {
  const { u, d } = localCastle(p);
  return Math.abs(u - 7.2) < 4.35 && d > -18 && d < 15.2;
}
export function passageOpen(u: number, d: number) {
  if (d <= -14.32 || d >= 12.39 || Math.abs(u - 7.2) > 2.43) return;
  return Math.abs(u - 7.2) < (d > 3.64 ? 1.665 : 1.393);
}
export function gateLift(p: Point, floor: number) {
  const { u, d } = localCastle(p);
  if (!passageOpen(u, d)) return 0;
  return Math.max(0, castle.y + 0.352 - floor) * Math.min(1, (d + 14.32) / 1.41, (12.39 - d) / 0.825);
}
// The ordinary building mask fills the whole castle. Only the loaded
// gate model has an open passage, bounded by the lanterns and vault ribs.
export function gateCameraOpen(p: Point & { y: number }) {
  const { u, d } = localCastle(p);
  const through = passageOpen(u, d);
  if (!through || d > 3.64) return through;
  const offset = Math.abs(u - 7.2);
  const vault = 4.831 - 0.271 / 2 - 0.184 * (offset + 0.176) ** 2;
  const arch = 4.045 + 0.631 * Math.sqrt(1 - ((offset + 0.13) / 2.134) ** 2);
  return p.y > castle.y + 0.58 && p.y < castle.y + Math.min(vault, arch) - 0.19;
}

export function gateCamera(p: Point) {
  if (Math.abs(p.x - castle.x) > 30 || Math.abs(p.z - castle.z) > 30) return;
  const { u, d } = localCastle(p);
  if (Math.abs(u - 7.2) > 4.35 || d < -19.5 || d > 13) return;
  // Begin shortening on the approach, with zero rate at both ends.
  const gap = Math.max(0, d - 3.64, -13.6 - d);
  const t = Math.min(1, gap / 5.6);
  return { length: 0.56 + 0.44 * t * t * (3 - 2 * t), open: gateCameraOpen };
}
export function castleWalk(nav: WalkGrid, p: Point, dx: number, dz: number) {
  const count = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.086));
  const du = (dx * c - dz * s) / count,
    dd = (dx * s + dz * c) / count;
  let { u, d } = localCastle(p);
  const open = (u: number, d: number) => passageOpen(u, d) ?? nav.positionOpen(castlePoint(u, d));
  for (let i = 0; i < count; i++) {
    if (open(u + du, d)) u += du;
    if (open(u, d + dd)) d += dd;
  }
  const next = castlePoint(u, d);
  p.x = next.x;
  p.z = next.z;
}

// Shortcuts connect the two banks of the river without putting a
// waypoint on the water, the bridge railings or a building footprint.
export function parkStop(p: Point) {
  if (Math.hypot(p.x - millCentre.x, p.z - millCentre.z) < 24) return 'Watermolen';
  if (Math.abs(p.x - castle.x) > 122 || Math.abs(p.z - castle.z) > 122) return;
  const { u, d } = localCastle(p);
  if (Math.hypot(u + 30, d - 56) < 24) return 'Ballonweide';
  if (Math.hypot(u + 49, d + 35) < 25 && u < -38) return 'Kasteelbrug';
  if (Math.abs(u) < 34 && d < -11 && d > -60) return 'Binnenplaats';
  if (Math.abs(u) < 46 && d > -11 && d < 92) return d > 37 ? 'Arenbergkasteel' : 'Kasteelbrug';
}
