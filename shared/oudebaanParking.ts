import type { Site } from './livingCity.ts';
import { bendX, bendZ, bendKerbs, bendBays } from './oudebaanBend.ts';

// Follow the blue and white cars in the winter orthophoto. The painted
// parking strip shares its origin with the northern kerb, not the road axis.
const [x0, z0, x1, z1] = bendKerbs[0];
const slope = (z1 - z0) / (x1 - x0);
const norm = Math.hypot(1, slope);
export function bendPoint(x: number, d: number) {
  return [bendX + x - (d * slope) / norm, bendZ + z0 + (x - x0) * slope + d / norm];
}
const [start] = bendBays[0];
function inBay(at: number, seed: number): Site {
  const [x, z] = bendPoint(start + at, 1.12);
  return ['car', x, z, Math.PI - Math.atan(slope), seed];
}
export const oudebaanParking: Site[] = [
  inBay(2.35, 8),
  inBay(7.5, 17),
  // Vengerhof, along the garden walls on the south of the parking area.
  ['van', 3883, 1976.3, -0.101, 1],
  ['car', 3911, 1979.15, Math.PI - 0.101, 21],
  // West and north kerbs of the Rondelaan loop.
  ['car', 3964.43, 1982.18, 1.48, 5],
  ['car', 3999.68, 1970.11, -0.106, 9],
];
