import type { Fixture, Point, WalkGrid } from './game.ts';
import layout from './kunsten.json' with { type: 'json' };
import { publicRoom } from './publicRoom.ts';

export const { museum, theatre, halfWidth, depth, frames, plinth, mobile } = layout;
const s = Math.sin(museum.yaw),
  c = Math.cos(museum.yaw);

export function galleryPoint(u: number, d: number, turn = 0) {
  return { x: museum.x + u * c + d * s, z: museum.z - u * s + d * c, yaw: museum.yaw + turn };
}
export function localGallery(p: Point) {
  const x = p.x - museum.x,
    z = p.z - museum.z;
  return { u: x * c - z * s, d: x * s + z * c };
}
export const museumArrival = galleryPoint(0, 9.41);
export const theatreArrival = { x: 289, z: 38, yaw: -0.664 };
export const foyer = publicRoom(theatre, layout.foyer, (u, d) =>
  layout.foyer.tables.some(([x, z]) => Math.hypot(u - x, d - z) < 1.35),
);

export const theatrePassages = layout.passages.map(([x, z, a, b]) => {
  const width = Math.hypot(a - x, b - z);
  const c = (a - x) / width, s = (z - b) / width;
  function point(u: number, d: number) {
    return { x: (x + a) / 2 + u * c + d * s, z: (z + b) / 2 - u * s + d * c };
  }
  return { point, width, radius: layout.radius };
});

export function viewingSpot(index: number, aspect: number) {
  const [u, d, q] = frames[index];
  const yaw = (q * Math.PI) / 2;
  const distance = Math.min(6.08, Math.max(2.84, 2.69 / aspect));
  return galleryPoint(u + distance * Math.sin(yaw), d + distance * Math.cos(yaw), yaw);
}

// The two stone plinths stop at the entrance. Include them in all outdoor
// navigation, including boards, cycles, glider landings and third-person views.
export function porticoFixtures() {
  const parts = [{ radius: 0.295, bottom: 0, top: 1.04 }];
  const result: Fixture[] = [];
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 20; i++) {
      for (const d of [0.83, 1.75]) {
        const { x, z } = galleryPoint(sign * (1.38 + i * 0.28), d);
        result.push({ x, z, radius: 0.295, parts });
      }
    }
  }
  for (const u of layout.columns) {
    const { x, z } = galleryPoint(u, layout.porticoDepth);
    result.push({ x, z, radius: 0.51, parts: [{ radius: 0.51, bottom: 0, top: 8.4 }] });
  }
  // The passages have open centres. Only the two stone jambs on each side
  // reach down to the pavement. Share them with online movement.
  for (const { point, width, radius } of theatrePassages) {
    const r = (width / 2 - radius) / 2;
    for (const side of [-1, 1]) {
      result.push({ ...point(side * (radius + r), -0.36), radius: r, parts: [{ radius: r, bottom: 0, top: 8.5 }] });
    }
  }
  return result;
}

export function galleryAccess(u: number, d: number) {
  if (Math.abs(u) < 0.814 && d > -0.86 && d < 2.8) return true;
  if (d > 0.58 || d < -depth - 0.3 || Math.abs(u) > halfWidth + 0.4) return;
  return Math.abs(u) < halfWidth - 0.49 && d < -0.69 && d > -depth + 0.53 && Math.hypot(u, d - mobile) > plinth + 0.31;
}

// Substep in the gallery frame so sliding along an angled wall never slips
// through the jamb or the sculpture. Only walkers with the model loaded enter.
export function galleryWalk(nav: WalkGrid, p: Point, dx: number, dz: number) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.08));
  const du = (dx * c - dz * s) / steps,
    dd = (dx * s + dz * c) / steps;
  let { u, d } = localGallery(p);
  const open = (a: number, b: number) => galleryAccess(a, b) ?? nav.positionOpen(galleryPoint(a, b));
  for (let i = 0; i < steps; i++) {
    if (open(u + du, d + dd)) {
      u += du;
      d += dd;
    } else if (Math.abs(du) > 1e-8 && open(u + du, d)) u += du;
    else if (open(u, d + dd)) d += dd;
  }
  const next = galleryPoint(u, d);
  p.x = next.x;
  p.z = next.z;
}

// The terrace has its own floor above the gallery. Model coordinates are in
// the same local frame as the doorway. Tables include the pulled-out chairs.
export const { deck } = layout;
export const terraceView = galleryPoint(-36.6, -7.77, -1.885 - museum.yaw);
export const terraceLaunch = galleryPoint(-50.92, -3.96, -1.885 - museum.yaw);
export function roofOpen(u: number, d: number) {
  return (
    u > deck.left + 0.39 &&
    u < deck.right - 0.39 &&
    d > deck.back + 0.39 &&
    d < deck.front - 0.39 &&
    !deck.tables.some(([a, b]) => Math.hypot(u - a, d - b) < 1.48) &&
    !deck.pots.some(([a, b]) => Math.hypot(u - a, d - b) < 0.74) &&
    !deck.posts.some(([a, b]) => Math.hypot(u - a, d - b) < 0.35)
  );
}
export function roofWalk(p: Point, dx: number, dz: number) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.098));
  const du = (dx * c - dz * s) / steps,
    dd = (dx * s + dz * c) / steps;
  let { u, d } = localGallery(p);
  for (let i = 0; i < steps; i++) {
    if (roofOpen(u + du, d)) u += du;
    if (roofOpen(u, d + dd)) d += dd;
  }
  const point = galleryPoint(u, d);
  p.x = point.x;
  p.z = point.z;
}
