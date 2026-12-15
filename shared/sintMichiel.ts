import type { Fixture, Point } from './game.ts';

// +u is south along the steps. Walking down the nave decreases d.
export const church = { x: 11.09, z: 399.68, yaw: -1.279, y: 38.675 };
const c = Math.cos(church.yaw),
  s = Math.sin(church.yaw);
export const churchPoint = (u: number, d: number, turn = 0) => ({
  x: church.x + u * c + d * s,
  z: church.z - u * s + d * c,
  yaw: church.yaw + turn,
});
export function churchLocal(p: Point) {
  const x = p.x - church.x,
    z = p.z - church.z;
  return { u: c * x - s * z, d: s * x + c * z };
}
export const churchArrival = churchPoint(0, 13.35);
export const churchViews = [
  { ...churchPoint(0, -8.47), pitch: 0.26, title: 'Nave' },
  { ...churchPoint(-2.51, -34.61, -0.134), pitch: 0.269, title: 'High altar' },
  { ...churchPoint(0, -43.2, Math.PI), pitch: 1.286, title: 'Vault' },
  { ...churchPoint(0, -22.3, Math.PI), pitch: 0.396, title: 'Contius organ' },
];
export function atChurch(p: Point) {
  const { u, d } = churchLocal(p);
  return d > -0.4 && d < 15.55 && Math.abs(u) < (d < 9 ? 9.85 : 5.86);
}

export function churchSteps(p: Point, floor: number) {
  const { u, d } = churchLocal(p);
  if (d > 5.99 || d < 0) return 0;
  return (
    Math.max(0, church.y - floor) *
    Math.max(0, Math.min(1, (5.522 - d) / (8 * 0.437), (5.28 + 0.5 * Math.max(0, d - 2.2) - Math.abs(u)) / 0.49))
  );
}

export function churchRoof(x: number, z: number) {
  if (Math.abs(x - church.x) > 72 || Math.abs(z - church.z) > 41) return -Infinity;
  const a = churchLocal({ x, z }),
    u = Math.abs(a.u);
  if (a.d > 2.51 || a.d < -59.13) return -Infinity;
  if (a.d > -2 && u < 12.83) return church.y + (u < 5.7 ? 33.6 : 17.2);
  if (
    u < 6.57 ||
    (Math.abs(a.d + 38.78) < 6.71 && u < 14.1) ||
    (Math.abs(a.d + 31.214) < 2.13 && Math.abs(u - 8.37) < 2.13)
  )
    return church.y + 28.6;
  if (u < 12.88 || (Math.abs(a.d + 38.79) < 6.851 && u < 18.9)) return church.y + 21.87;
  return -Infinity;
}

export function churchFixtures(): Fixture[] {
  const fixtures: Fixture[] = [];
  for (const side of [-1, 1]) {
    const post = (u: number, d: number, radius: number, top: number) => {
      const { x, z } = churchPoint(u * side, d);
      fixtures.push({ x, z, radius, parts: [{ radius, bottom: 0, top }] });
    };
    for (let i = 0; i < 4; i++) post(3.653 + 1.972 * i, 6.853, 0.175, 1.08);
    for (let i = 0; i < 5; i++) post(4.952, 2.38 + i * 0.829, 0.424, 2.4);
    for (const u of [3.357, 4.753]) post(u, 1.01, 0.653, 10.3);
    for (let i = 0; i < 14; i++) post(0.453 + i * 0.9, 0.02, 0.536, 11.67);
  }
  return fixtures;
}

export function naveOpen(u: number, d: number) {
  const x = Math.abs(u),
    t = -d;
  if (t < 1.46 || t > 47.64 || x > 11.26) return false;
  if (t < 7.9 && x > 4.03) return false;
  if (Math.hypot(x - 2.821, t - 4.199) < 0.644) return false;
  if (t > 43.91 && x > 4.7) return false;
  if (Math.abs(x - 5.96) < 1.25 && (Math.abs(t - 34.42) < 0.8 || Math.abs(t - 43.89) < 0.8)) return false;
  if (t > 9.9 && t < 31.637 && x > 0.98 && x < 5.13) return false;
  if (t > 32.14 && t < 35.74 && Math.abs(u - 5.31) < 2.33) return false;
  if (t < 34.89 && Math.abs(x - 5.94) < 1.056 && Math.abs(t - 6.46 - 5.41 * Math.round((t - 6.46) / 5.41)) < 1.056)
    return false;
  return true;
}
export function naveWalk(p: Point, dx: number, dz: number) {
  const count = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.102));
  const du = (dx * c - dz * s) / count,
    dd = (dx * s + dz * c) / count;
  let { u, d } = churchLocal(p);
  for (let i = 0; i < count; i++) {
    if (naveOpen(u + du, d)) u += du;
    if (naveOpen(u, d + dd)) d += dd;
  }
  const world = churchPoint(u, d);
  p.x = world.x;
  p.z = world.z;
}
