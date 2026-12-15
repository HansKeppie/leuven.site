import { margarethaFixtures } from './margarethaplein.ts';
import { portalFixtures } from './pieterskerk.ts';
import { westFixtures } from './stadhuis.ts';
import type { Fixture, Point } from './game.ts';
import { publicRoom } from './publicRoom.ts';
import plan from './onthaal.json' with { type: 'json' };

// Poses measured at the middle of the street-facing wall. Local +Z points
// out onto the square. Keep the two pairs of canopies clear of the portals.
export const marketWalls = {
  Tafelrond: { x: 98.625, z: 92.44, yaw: -1.921716 },
  Onthaal: { x: 75.56, z: 105.875, yaw: 2.960699 },
  Hoekhuis: { x: 87.75, z: 113.655, yaw: -1.9303 },
  Brouwershuis: { x: 128.285, z: 44.405, yaw: 0.417561 },
};
export function atWall(wall: keyof typeof marketWalls, u: number, d: number) {
  const { x, z, yaw } = marketWalls[wall];
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  return { x: x + u * c + d * s, z: z - u * s + d * c, yaw };
}
export const fonskeSite = { x: 126.77, z: 55.59, yaw: (56 * Math.PI) / 180 };
export const fountainView = { x: 129.735, z: 57.223, yaw: 1.322 };
// Local +Z points towards the audience, +X along the guitar neck.
export const guitarist = { x: 70.5, z: 89, yaw: 1.14 };
export function besideGuitar(u: number, d: number) {
  const { x, z, yaw } = guitarist;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return { x: x + c * u + s * d, z: z - s * u + c * d, yaw };
}
export const easel = besideGuitar(-0.96, 0.165);
export function audience(aspect: number) {
  // Frame the far end of the case and the easel even on tall screens.
  // The maximum keeps the player within throwing distance.
  const d = Math.min(4.55, Math.max(2.49, 1.535 / aspect + 0.275));
  return { ...besideGuitar(-0.394, d), pitch: -Math.atan2(1.19, d - 0.32) };
}
// The low wing faces Grote Markt. Its floor follows the local paving grade.
export const entranceHall = publicRoom(marketWalls.Onthaal, plan, (u, d) =>
  (u < plan.reception[0] + 1.03 && Math.abs(d - plan.reception[1]) < 2.78) ||
  plan.benches.some(([x, z]) => Math.hypot(u - x, d - z) < 1.22),
);
const [fanX, fanY, fanZ] = plan.fanlight;
export const fanlightView = {
  ...entranceHall.point(fanX, fanZ - 3.06, Math.PI),
  pitch: Math.atan2(fanY - plan.floor - 1.66, 3.06),
};
export function inspectingFanlight(p: Point & { yaw: number; pitch: number }) {
  return Math.hypot(p.x - fanlightView.x, p.z - fanlightView.z) < 0.39 &&
    Math.cos(p.yaw - fanlightView.yaw) > 0.96 && Math.abs(p.pitch - fanlightView.pitch) < 0.22;
}
export const tafelrondView = { x: 71.63, z: 80.25, yaw: -1.993 };
export const hotelApproach = { ...atWall('Tafelrond', -3.177, 2.25), yaw: marketWalls.Tafelrond.yaw + Math.PI * 0.5 };

export const canopies = [-9.72, -5.34, 5.34, 9.72];
export const planters = [-11.9, -2.189, 2.189, 11.9];
export const terraceDepth = 3.18;
export const hotelSeats = canopies.flatMap((u) =>
  [-1.03, 1.03].flatMap((t) =>
    [-1, 1].map((side) => {
      const { x, z, yaw } = atWall('Tafelrond', u + t, terraceDepth + side * 0.831);
      return {
        x,
        z,
        yaw: yaw + (side > 0 ? Math.PI : 0),
        occupied: false,
        reserved: Math.abs(u) === 5.34 && t * u < 0,
      };
    }),
  ),
);

export function groteMarktFixtures(): Fixture[] {
  const fixtures: Fixture[] = [...westFixtures(), ...portalFixtures(), ...margarethaFixtures()];
  // The stool, instrument, shoes and easel leave a clear path behind the player.
  for (const [u, d, radius, top] of [
    [0, 0.07, 0.293, 1.375],
    [-0.235, 0.313, 0.223, 1.006],
    [0.26, 0.36, 0.211, 0.99],
    [0.466, 0.29, 0.121, 0.99],
    [0.31, 0.587, 0.15, 0.21],
    // The open case is narrow at its headstock. Keep the low lip close
    // enough for a view of the picking hand over the neck.
    [-0.46, 0.912, 0.162, 0.13],
    [-0.302, 0.906, 0.145, 0.13],
    [-0.1, 0.911, 0.103, 0.13],
    [0.081, 0.932, 0.088, 0.12],
    [0.24, 0.94, 0.088, 0.12],
    [0.4, 0.94, 0.08, 0.12],
    [-0.416, 0.707, 0.154, 0.498],
    [-0.137, 0.722, 0.14, 0.426],
    [-0.96, -0.02, 0.241, 1.34],
    [-1.189, 0.205, 0.198, 1.17],
    [-0.731, 0.205, 0.198, 1.17],
  ]) {
    const { x, z } = besideGuitar(u, d);
    fixtures.push({ x, z, radius, parts: [{ radius, bottom: 0, top }] });
  }
  function solid(wall: keyof typeof marketWalls, u: number, d: number, radius: number, top: number) {
    const { x, z } = atWall(wall, u, d);
    fixtures.push({ x, z, radius, parts: [{ radius, bottom: 0, top }] });
  }
  for (const u of canopies) {
    solid('Tafelrond', u, terraceDepth, 0.2, 3.3);
    for (const t of [-1.03, 1.03]) {
      solid('Tafelrond', u + t, terraceDepth, 0.47, 0.85);
      for (const side of [-1, 1]) solid('Tafelrond', u + t, terraceDepth + side * 0.831, 0.322, 0.98);
    }
  }
  for (const u of planters) solid('Tafelrond', u, 4.59, 0.437, 1.48);
  for (const side of [-1, 1]) for (let i = -2; i <= 2; i++) solid('Onthaal', side * 4.33 + i * 0.701, 0.7, 0.415, 1.2);
  for (let i = -2; i <= 2; i++) solid('Onthaal', i * 0.704, 0.84, 0.584, 0.55);
  return fixtures;
}
