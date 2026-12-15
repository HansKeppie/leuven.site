import type { Fixture, Point } from './game.ts';
import layout from './bibliotheek.json' with { type: 'json' };

export const { front, belfry, launch, room: readingHall } = layout;
const { room } = layout;
const s = Math.sin(front.yaw),
  c = Math.cos(front.yaw);
export function libraryPoint(u: number, d: number, turn = 0, origin: Point = front) {
  return { x: origin.x + u * c + d * s, z: origin.z - u * s + d * c, yaw: front.yaw + turn };
}
export function localLibrary(p: Point, origin: Point = front) {
  const x = p.x - origin.x,
    z = p.z - origin.z;
  return { u: x * c - z * s, d: x * s + z * c };
}
export const libraryArrival = libraryPoint(0, 10.94);
export const hallEntrance = libraryPoint(26.386, -2.156, Math.PI / 2);
export const balconyY = belfry.y + belfry.deck;

export function libraryFixtures(): Fixture[] {
  const piers: Fixture[] = [];
  for (let i = 0; i < layout.columns; i++) {
    const u = (i / (layout.columns - 1) - 0.5) * layout.width;
    const { x, z } = libraryPoint(u, layout.pier);
    piers.push({ x, z, radius: 0.706, parts: [{ radius: 0.706, bottom: 0, top: 6.23 }] });
  }
  // The colonnade ends at two solid side doors.
  for (const side of [-1, 1])
    for (const d of [0.35, 1.14, 1.93, 2.56]) {
      const { x, z } = libraryPoint(side * 35.792, d);
      piers.push({ x, z, radius: 0.443, parts: [{ radius: 0.443, bottom: 0, top: 6.23 }] });
    }
  return piers;
}

export function libraryRoof(x: number, z: number) {
  const u = Math.abs(x - belfry.x),
    d = Math.abs(z - belfry.z);
  const r = Math.hypot(u, d);
  if (r < 5.4) return belfry.y + 80.14;
  if (r < 9) return balconyY + 4.9;
  const local = localLibrary({ x, z });
  if (Math.abs(local.u) < 37 && local.d > -18 && local.d < 4.4)
    return front.y + (Math.abs(local.u) < 7 || Math.abs(Math.abs(local.u) - 21) < 2 ? 32.8 : 29.9);
  return -Infinity;
}

// Slide along the walkways in their local frame. Short substeps keep a
// diagonal sprint from skipping over the rail or a row of chairs.
function walk(
  p: Point,
  dx: number,
  dz: number,
  origin: Point,
  open: (x: number, z: number, u: number, d: number) => boolean,
) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.064));
  const du = (dx * c - dz * s) / steps,
    dd = (dx * s + dz * c) / steps;
  let { u, d } = localLibrary(p, origin);
  for (let i = 0; i < steps; i++) {
    if (open(u + du, d, u, d)) u += du;
    if (open(u, d + dd, u, d)) d += dd;
  }
  const next = libraryPoint(u, d, 0, origin);
  p.x = next.x;
  p.z = next.z;
}

export function balconyOpen(u: number, d: number) {
  const side = Math.abs(u),
    span = Math.max(side, Math.abs(d));
  if (d >= 5.49 && d < 11.294 && side < 1.453) return true;
  return span < 5.56 && span > 3.97;
}
export function balconyWalk(p: Point, dx: number, dz: number) {
  walk(p, dx, dz, belfry, balconyOpen);
}

export type LibraryVisit = { upper: boolean };
// In the local frame the rear passage passes directly under the gallery.
// Only the upper landing connects to the stairs from that side.
const entrance = localLibrary(hallEntrance);
const frontAisle = -2.417;
const tableEdge = room.tables * room.gap + 1.49;
const stairHalfWidth = 0.76;
const stairEdge = 1.438;
export function hallMarker(p: Point, visit: LibraryVisit) {
  const { u, d } = localLibrary(p);
  const stairs = Math.abs(u - room.stair) < stairHalfWidth;
  const rear = room.top - 0.98;
  if (visit.upper && !stairs) return { label: 'Stairs', point: libraryPoint(room.stair, rear) };
  if (d <= frontAisle) {
    if (stairs && (visit.upper || d >= room.top))
      return { label: 'Downstairs', point: libraryPoint(room.stair, entrance.d) };
    if (u <= room.stair - stairEdge) return { label: 'Front aisle', point: libraryPoint(-entrance.u, entrance.d) };
    if (u <= tableEdge) return { label: 'End of tables', point: libraryPoint(entrance.u, rear) };
  }
  return { label: 'Entrance', point: hallEntrance };
}

export function readingHeight(p: Point, visit: LibraryVisit) {
  const { u, d } = localLibrary(p);
  const rise =
    Math.abs(u - room.stair) < 1.02 && d >= room.top
      ? Math.max(0, Math.min(1, (room.foot - d) / (room.foot - room.top)))
      : +visit.upper;
  return front.y + room.floor + room.upper * rise;
}
export function readingWalk(visit: LibraryVisit, p: Point, dx: number, dz: number) {
  walk(p, dx, dz, front, (x, z, u, d) => {
    if (Math.abs(x) > 26.927 || z < -12.092 || z > -1.738) return false;
    const stair = Math.abs(x - room.stair);
    if (stair < stairHalfWidth) {
      // At the landing the lower passage behind the stairs stays separate.
      if (z <= room.top && d > room.top) visit.upper = true;
      if (z >= room.foot) visit.upper = false;
      if (z <= room.top && !visit.upper) return z < room.top - 0.395;
      return d >= room.top || visit.upper;
    }
    if (stair < stairEdge && z > room.top - 0.395 && z < room.foot + 0.375) return false;
    if (visit.upper) return z < room.top - 0.395;
    if (Math.abs(u - room.stair) < stairHalfWidth && d < room.foot && d >= room.top) return false;
    // The tabletops run across the hall. Chairs are pulled out on both sides.
    return Math.abs(x) > tableEdge || z > frontAisle || z < -9.567;
  });
}
