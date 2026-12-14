import { margarethaFixtures } from './margarethaplein.ts';
import { portalFixtures } from './pieterskerk.ts';
import { westFixtures } from './stadhuis.ts';
import type { Fixture } from './game.ts';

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
