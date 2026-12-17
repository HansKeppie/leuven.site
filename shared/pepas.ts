import type { Point, WalkGrid } from './game.ts';

// The tile bevel runs from (-3.875, 298.5) on Collegeberg to
// (-2.1875, 297.25) on Naamsestraat. Use its normal for the walk-in link.
export const pepas = { x: -3.03125, z: 297.875, yaw: Math.atan2(1.25, 1.6875) };
const s = Math.sin(pepas.yaw),
  c = Math.cos(pepas.yaw);
function point(u: number, d: number, turn = 0) {
  return { x: pepas.x + u * c + d * s, z: pepas.z - u * s + d * c, yaw: pepas.yaw + turn };
}
function local(p: Point) {
  const x = p.x - pepas.x,
    z = p.z - pepas.z;
  return { u: x * c - z * s, d: x * s + z * c };
}

// Inside, the cases are parallel to Naamsestraat. The shop model has
// +u north along the window, +d east towards the street.
export function shopPoint(u: number, d: number) {
  return { x: -2.1875 + d, z: 297.25 - u };
}
const nearby = (p: Point) => Math.abs(p.x + 4) < 10 && Math.abs(p.z - 297) < 9;
function visit(p: Point) {
  if (!nearby(p)) return;
  const { u, d } = local(p);
  const inside =
    d < 0.46 &&
    ((Math.abs(u) < 0.68 && d > -1) ||
      (p.x < -2.18 && p.x > -6.75 && p.z > 294.06 && p.z < 298.5 + (p.x + 3.875) * 0.2894));
  if (inside || (d >= 0.46 && d < 5.3 && Math.abs(u) < 1.56)) return { u, d, inside };
}
function access(u: number, d: number) {
  // The door has a clear opening of 1.34 m. The two display windows stay solid.
  if (d > -0.78 && d < 1.38 && Math.abs(u) < 0.49) return true;
  const x = -0.84375 + c * u + s * d;
  const z = -0.625 + s * u - c * d;
  const edge = -1.25 - (x + 1.6875) * 0.2894;
  if (x > 0.49 || x < -6.45 || z > 3.18 || z < edge - 0.46 || d > 0.49) return;
  if (d > -0.64 || x > -0.43 || x < -3.86 || z < edge + 0.42 || z > 2.26) return false;
  // Banquette and two small tables on the brick side.
  for (const centre of [-0.95, -2.39]) if (z > 1.37 && Math.abs(x - centre) < 0.61) return false;
  return true;
}
function walk(nav: WalkGrid, p: Point, dx: number, dz: number) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.065));
  const open = (x: number, z: number) => {
    const { u, d } = local({ x, z });
    return access(u, d) ?? nav.positionOpen({ x, z });
  };
  for (let i = 0; i < steps; i++) {
    const x = p.x + dx / steps,
      z = p.z + dz / steps;
    if (open(x, z)) {
      p.x = x;
      p.z = z;
    } else if (open(x, p.z)) p.x = x;
    else if (open(p.x, z)) p.z = z;
  }
}
export const chipShop = {
  point,
  local,
  nearby,
  visit,
  access,
  walk,
  approach: point(0, 4.2),
  entry: { ...point(0, -1.84), yaw: 1.41 },
  exit: point(0, 3.4, Math.PI),
};
