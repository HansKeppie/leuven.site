import { breweryLocal, breweryPoint, cafeDoor, deHoorn } from './deHoorn.ts';
import type { Point, WalkGrid } from './game.ts';

// Coordinates in the survey frame. The park-side door is 1.85 m wide
// between the mullions. Allow for the door posts and the walker's shoulders.
export const grandCafe = { ...breweryPoint(cafeDoor, 0), y: deHoorn.y + 0.25, yaw: deHoorn.yaw };
const windowTables = [-27.07, -23.36, -14.06, -10.65, -7.13, -3.86];
const banquettes = [-27.49, -24.39, -21.29];

export function nearHoorn(p: Point) {
  return p.x > -66 && p.x < -26 && p.z > -831 && p.z < -801;
}
export function inCafe(u: number, d: number) {
  return d >= 0 && d < 10.9 && u > -30.4 && u < -0.1;
}
export function cafeSeat(p: Point) {
  const { u, d } = breweryLocal(p);
  for (const x of banquettes) {
    // Approach the bench from the side. Never take a shortcut over a table.
    if (d > 5.63 && d < 7.54 && Math.abs(u - x) < 1.72)
      return {
        ...breweryPoint(x, 6.042),
        yaw: deHoorn.yaw,
        occupied: false,
      };
  }
}
export function cafeLift(u: number, d: number, floor: number) {
  // Same linear wedge as the Blender threshold, down to the draped apron.
  if (Math.abs(u - cafeDoor) < 0.936 && d >= -1.777 && d < 0.109)
    return Math.max(0, grandCafe.y + 0.205 * (d - 0.109) / 1.886 - floor);
  return inCafe(u, d) ? grandCafe.y - floor : 0;
}
export function cafeOpening(u: number, d: number) {
  return Math.abs(u - cafeDoor) < 1.74 && d > -3.24 && d < 2.88;
}
export function cafeAccess(u: number, d: number, opening = 1) {
  if (d < -0.86 || d > 11.22 || u < -30.8 || u > 0.1) return;
  if (d < 0.45) {
    if (Math.abs(u - cafeDoor) < 0.731 && Math.abs(u - cafeDoor) < 0.918 * opening - 0.283) return true;
    return d < -0.3 ? undefined : false;
  }
  if (u < -30 || u > -0.544 || d > 10.34) return false;
  if (u > -16.1 && d > 4.89 && (u < -3.76 || d > 8.6)) return false;
  if (u > -27.54 && u < -21 && d > 9.136) return false;
  for (const x of [-26, -15, -9, -3]) {
    if (Math.abs(u - x) < 0.48 && (Math.abs(d - 3.48) < 0.499 || Math.abs(d - 9.86) < 0.499)) return false;
  }
  for (const x of windowTables) if (Math.abs(u - x) < 1.389 && Math.abs(d - 1.6) < 0.691) return false;
  for (const x of banquettes) {
    if (Math.abs(u - x) < 0.868 && Math.abs(d - 5.27) < 0.667) return false;
    if (Math.abs(u - x) < 1.334 && Math.abs(d - 6.1) < 0.623) return false;
  }
  return true;
}

export function hoornWalk(nav: WalkGrid, p: Point, dx: number, dz: number, opening: number) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.058));
  const { u: du, d: dd } = breweryLocal({ x: deHoorn.x + dx / n, z: deHoorn.z + dz / n });
  let { u, d } = breweryLocal(p);
  const open = (x: number, z: number) => cafeAccess(x, z, opening) ?? nav.positionOpen(breweryPoint(x, z));
  for (let i = 0; i < n; i++) {
    if (open(u + du, d + dd)) {
      u += du;
      d += dd;
    } else if (du && open(u + du, d)) u += du;
    else if (dd && open(u, d + dd)) d += dd;
  }
  Object.assign(p, breweryPoint(u, d));
}
