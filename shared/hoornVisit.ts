import { breweryLocal, breweryPoint, cafeDoor, deHoorn } from './deHoorn.ts';
import type { Point, WalkGrid } from './game.ts';

// Coordinates in the survey frame. The park-side door is 1.85 m wide
// between the mullions. Allow for the door posts and the walker's shoulders.
export const grandCafe = { ...breweryPoint(cafeDoor, 0), y: deHoorn.y + 0.25, yaw: deHoorn.yaw };
const windowTables = [-27.07, -23.36, -14.06, -10.65, -7.13, -3.86];
const banquettes = [-27.49, -24.39, -21.29];

export function nearHoorn(p: Point) {
  return p.x > -66 && p.x < -24 && p.z > -848 && p.z < -801;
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
    return Math.max(0, grandCafe.y + (0.205 * (d - 0.109)) / 1.886 - floor);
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

export function hoornWalk(nav: WalkGrid, p: Point, dx: number, dz: number, opening: number, hallDoor = 0) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.058));
  const { u: du, d: dd } = breweryLocal({ x: deHoorn.x + dx / n, z: deHoorn.z + dz / n });
  let { u, d } = breweryLocal(p);
  const open = (x: number, z: number) =>
    cafeAccess(x, z, opening) ?? hallAccess(x, z, hallDoor) ?? nav.positionOpen(breweryPoint(x, z));
  for (let i = 0; i < n; i++) {
    if (open(u + du, d + dd)) {
      u += du;
      d += dd;
    } else if (du && open(u + du, d)) u += du;
    else if (dd && open(u, d + dd)) d += dd;
  }
  Object.assign(p, breweryPoint(u, d));
}

// Historic first floor. Both rows of vessels flank the centre arch of
// Sluisstraat. Widths, risers and the offset of the rear gallery are estimates.
export const hallCentre = 26.895;
export const brewingHall = { ...breweryPoint(0, hallCentre), y: deHoorn.y + 3.77, yaw: deHoorn.yaw + Math.PI / 2 };
export const hallKettles = [
  { u: -4.78, scale: 1.074 },
  { u: -11.89, scale: 0.935 },
  { u: -18.53, scale: 0.971 },
  { u: -27.177, scale: 0.921 },
].flatMap(({ u, scale }, row) =>
  [-1, 1].map((side) => ({
    u,
    d: hallCentre + side * 4.34,
    scale,
    side,
    row,
    y: row === 3 ? 5.66 : 3.77,
    radius: 2.66 * scale,
  })),
);

export function hallOpening(u: number, d: number) {
  return Math.abs(d - hallCentre) < 1.86 && u < 2.82 && u > -3.28;
}
export function inHall(u: number, d: number) {
  return u < 0 && u > -31.03 && Math.abs(d - hallCentre) < 8.78;
}
export function hallLift(u: number, d: number, floor: number) {
  const offset = Math.abs(d - hallCentre);
  if (!inHall(u, d)) {
    if (Math.abs(d - hallCentre) > 0.944 || u < 0 || u > 1.528) return 0;
    return Math.max(0, deHoorn.y + 0.09 - (0.211 * (u + 0.004)) / 1.532 - floor);
  }
  // The central stair rises from beneath the east kettles, then a short
  // second flight reaches the gallery. The two side aisles remain level.
  let height = 3.77;
  if (u < -23.35 || (u < -20.1475 && offset < 1.236)) height += Math.min(1, (-u - 20.3 + 0.1525) / 3.05) * 1.89;
  else if (u > -7.89 && offset < 1.236) height = 0.09 + 3.68 * Math.min(1, Math.max(0, (-u - 1.35 + 0.1635) / 6.54));
  return deHoorn.y + height - floor;
}
export function hallAccess(u: number, d: number, opening = 1) {
  const offset = Math.abs(d - hallCentre);
  if (u > 1.05 || u < -31.4 || offset > 9.02) return;
  if (u > -0.829) {
    if (offset < 0.656 && offset < 0.984 * opening - 0.295) return true;
    return u > 0.31 ? undefined : false;
  }
  if (u < -30.65 || offset > 8.018) return false;
  // Railing round the opening in the floor and along the raised platform.
  if (u > -8.16 && Math.abs(offset - 1.236) < 0.32) return false;
  if (u < -20.03 && u > -23.66 && Math.abs(offset - 1.236) < 0.32) return false;
  if (Math.abs(u + 23.35) < 0.32 && offset > 1.236) return false;
  for (const kettle of hallKettles) {
    if ((kettle.u - u) ** 2 + (kettle.d - d) ** 2 < (kettle.radius + 0.264) ** 2) return false;
  }
  return true;
}
