import type { Point, WalkGrid } from './game.ts';

// West wall in b/0_1, facing Aarschotsesteenweg. The tour occupies the
// interior of the mapped factory. The gallery and threshold are illustrative.
export const stella = { x: 461.167, z: -1064.25, y: 19.465, yaw: -Math.PI / 2 - Math.atan2(0.75, 51.875) };
const s = Math.sin(stella.yaw),
  c = Math.cos(stella.yaw);
export const galleryEnd = 48.26;
export function visitorPoint(u: number, depth: number, turn = 0) {
  return { x: stella.x + u * c - depth * s, z: stella.z - u * s - depth * c, yaw: stella.yaw + turn };
}
export function localBrewery(p: Point) {
  const x = p.x - stella.x,
    z = p.z - stella.z;
  return { u: x * c - z * s, depth: -x * s - z * c };
}
export const breweryArrival = visitorPoint(0, -4.58);
export function byBrewery(p: Point) {
  return p.x > 452 && p.x < stella.x + galleryEnd + 3 && Math.abs(p.z - stella.z) < 7;
}
export function visitorAccess(u: number, d: number) {
  if (d < -0.94 || d > galleryEnd + 0.52 || Math.abs(u) > 5.2) return;
  if (d < 0.62) return Math.abs(u) < 1.17;
  if (d > galleryEnd - 0.63) return false;
  if (d > 7.93) return u > -1.69 && u < 1.56;
  if (d > 6.83) return Math.abs(u) < 1.63;
  if (u > 1.8 && d > 1.58 && d < 5.68) return false;
  if (u < -2.35 && d > 1.19 && d < 6.38) return false;
  return Math.abs(u) < 3.54;
}
export function inBrewery(p: Point) {
  if (!byBrewery(p)) return false;
  const { u, depth } = localBrewery(p);
  return depth >= 0 && visitorAccess(u, depth) === true;
}
export function visitorCamera(p: Point) {
  if (!byBrewery(p)) return;
  const { u, depth } = localBrewery(p);
  if (Math.abs(u) > 4.4 || depth < -3 || depth > galleryEnd + 0.52) return;
  return {
    length: 0.82,
    open(q: Point & { y: number }) {
      const { u, depth } = localBrewery(q);
      if (depth < -0.45) return;
      if (q.y > stella.y + 3.45 || q.y < stella.y + 0.11 || depth > galleryEnd - 0.24) return false;
      // The lens can extend above the low kickboard along the gallery.
      if (depth > 7.93 && q.y > stella.y + 0.81) return Math.abs(u) < 2.185;
      return visitorAccess(u, depth) ?? false;
    },
  };
}

export function visitorWalk(nav: WalkGrid, p: Point, dx: number, dz: number) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.064));
  const du = (dx * c - dz * s) / n,
    dd = (-dx * s - dz * c) / n;
  let { u, depth } = localBrewery(p);
  const open = (x: number, d: number) => visitorAccess(x, d) ?? nav.positionOpen(visitorPoint(x, d));
  for (let i = 0; i < n; i++) {
    if (open(u + du, depth + dd)) {
      u += du;
      depth += dd;
    } else if (du && open(u + du, depth)) u += du;
    else if (dd && open(u, depth + dd)) depth += dd;
  }
  const point = visitorPoint(u, depth);
  p.x = point.x;
  p.z = point.z;
}
