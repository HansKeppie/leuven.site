import type { Point, RoamDrop, WalkGrid } from '../../../shared/game.ts';

export type Trade = 'books' | 'comics' | 'coffee' | 'chocolate' | 'fashion' | 'bakery';
export interface Venue extends RoamDrop {
  name: string;
  street: string;
  trade: Trade;
  width: number;
  door: number;
  item: string;
  s: number;
  c: number;
  fixture?: { x: number; z: number; halfWidth: number; halfDepth: number };
}

// A shop-local frame looks out onto its street along +Z. The centre, width and
// orientation match the named opening in windows.json. Aisles and depth are
// designed for the game. Keep door offsets in metres, relative to that centre.
function venue(
  name: string,
  street: string,
  trade: Trade,
  x: number,
  z: number,
  yaw: number,
  width: number,
  door: number,
  item: string,
  fixture?: Venue['fixture'],
): Venue {
  return { name, street, trade, x, z, yaw, width, door, item, fixture, s: Math.sin(yaw), c: Math.cos(yaw) };
}
export const venues = [
  venue('Boekarest', 'Monseigneur Ladeuzeplein', 'books', 434.16, 92.73, -0.712, 7.32, 2.25, 'Bookmark', {
    x: -0.86,
    z: -2.34,
    halfWidth: 1.04,
    halfDepth: 0.54,
  }),
  venue('Gobelijn Strips', 'Monseigneur Ladeuzeplein', 'comics', 438.77, 96.66, -0.6957, 4.55, 0, 'Mini comic', {
    x: -1.009,
    z: -2.5,
    halfWidth: 0.457,
    halfDepth: 0.81,
  }),
  venue('Bittersweet', 'Bondgenotenlaan', 'chocolate', 754.46, -81.18, -2.89, 5.48, 1.55, 'Praline'),
  venue('Bellerose', 'Bondgenotenlaan', 'fashion', 484.83, -25.73, 0.2516, 8.8, 0.12, 'Canvas tote', {
    x: 2.105,
    z: -2.55,
    halfWidth: 0.84,
    halfDepth: 0.55,
  }),
  venue('Panos City', 'Diestsestraat', 'bakery', 351.82, -58.9, -2.9296, 5.08, 0, 'Croissant'),
  venue('Panos', 'Brusselsestraat', 'bakery', -26.93, 35.84, -0.3594, 7.5, -0.35, 'Fruit tart'),
  venue('Noir Coffeebar', 'Naamsestraat', 'coffee', 4.75, 344.62, -1.6548, 6.89, -0.71, 'Espresso', {
    x: 1.54,
    z: -2.2,
    halfWidth: 0.75,
    halfDepth: 0.63,
  }),
];

export function shopWorld(v: Venue, u: number, d: number) {
  return { x: v.x + u * v.c + d * v.s, z: v.z - u * v.s + d * v.c };
}
export function localPos(v: Venue, p: Point) {
  const x = p.x - v.x,
    z = p.z - v.z;
  return { u: x * v.c - z * v.s, d: x * v.s + z * v.c };
}
export function doorstep(v: Venue, distance = 3.45): RoamDrop {
  return { ...shopWorld(v, v.door, distance), yaw: v.yaw };
}

export const roomDepth = 6.5;
export const counterFront = -4.14;
export function nearVenue(p: Point) {
  for (const v of venues) {
    if (Math.abs(p.x - v.x) > 9 || Math.abs(p.z - v.z) > 9) continue;
    const { u, d } = localPos(v, p);
    if (Math.abs(u) < v.width * 0.5 && d > -roomDepth && d < 3.9) return { v, u, d, inside: d < 0.42 };
  }
}
export function interiorAccess(p: Point) {
  const at = nearVenue(p);
  if (!at) return;
  const { u, d, v } = at;
  if (Math.abs(u - v.door) < 0.54 && d > -0.8 && d < 1.6) return true;
  if (d > 0.64) return;
  if (d > -0.7 || Math.abs(u) > v.width / 2 - 0.83 || d < counterFront + 0.33) return false;
  const table = v.fixture;
  if (table && Math.abs(u - table.x) < table.halfWidth + 0.29 && Math.abs(d - table.z) < table.halfDepth + 0.29)
    return false;
  return true;
}

/** The player can enter through a real opening while the street traffic,
 * glider and landing search retain the exterior-only navigation mask. */
export function shopWalk(nav: WalkGrid, p: Point, dx: number, dz: number) {
  if (!venues.some((v) => Math.abs(p.x - v.x) < 10 && Math.abs(p.z - v.z) < 10)) {
    nav.move(p, dx, dz);
    return;
  }
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.095));
  const open = (q: Point) => interiorAccess(q) ?? nav.positionOpen(q);
  for (let i = 0; i < steps; i++) {
    const x = p.x + dx / steps,
      z = p.z + dz / steps;
    if (open({ x, z })) {
      p.x = x;
      p.z = z;
    } else if (nearVenue(p)) {
      // Slide along the counter or door jamb in the shop's rotated frame.
      // Testing x and z separately nudges a stationary customer sideways.
      const { v, u, d } = nearVenue(p)!;
      const candidate = localPos(v, { x, z });
      const lateral = shopWorld(v, candidate.u, d),
        along = shopWorld(v, u, candidate.d);
      if (Math.abs(candidate.u - u) > 1e-8 && open(lateral)) Object.assign(p, lateral);
      else if (open(along)) Object.assign(p, along);
    } else if (open({ x, z: p.z })) p.x = x;
    else if (open({ x: p.x, z })) p.z = z;
  }
}
