import type { Fixture } from './game.ts';

// South transept. +u runs towards the choir, +d faces out into Grote Markt.
export const portal = { x: 42.7, z: 53.69, y: 26.88, yaw: (-34.16 * Math.PI) / 180 };
const c = Math.cos(portal.yaw),
  s = Math.sin(portal.yaw);
export const portalPoint = (u: number, d: number) => ({ x: portal.x + c * u + s * d, z: portal.z - s * u + c * d });

export function portalHeight(x: number, z: number) {
  const dx = x - portal.x,
    dz = z - portal.z;
  if (Math.abs(dx) > 7 || Math.abs(dz) > 7) return;
  const u = c * dx - s * dz,
    d = s * dx + c * dz;
  if (Math.abs(u) > 2.58 || d < 0 || d > 6.1) return;
  // Match the crossfall at the street, then level out at the top. Spread
  // each low sill over one stride to keep the first-person view steady.
  if (d > 1.96) return portal.y + 0.256 + ((0.058 + 0.0362 * u - 0.256) * (d - 1.96)) / 4.14;
  const rise = (edge: number) => 0.057 * Math.max(0, Math.min(1, (edge - d) / 0.32));
  return portal.y + 0.256 + rise(1.96) + rise(1.54);
}

export function portalFixtures() {
  const fixtures: Fixture[] = [];
  function post(u: number, d: number, radius: number, top: number) {
    fixtures.push({ ...portalPoint(u, d), radius, parts: [{ radius, bottom: 0, top }] });
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 11; i++) post(sign * 2.88, 1.12 + 0.437 * i, 0.47, 4.1);
    post(sign * 5.08, 0.67, 0.87, 24.8);
    post(sign * 2.32, 0.81, 0.39, 6.1);
    for (let i = 0; i < 4; i++) post(sign * (1.9 + i * 0.69), 0.38, 0.464, 10);
  }
  for (let i = -4; i <= 4; i++) post(i * 0.426, 0.36, 0.404, 4.5);
  post(0, 0.68, 0.31, 9);
  return fixtures;
}
