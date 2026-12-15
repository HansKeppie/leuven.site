import type { Point } from './game.ts';

// South-east corner, GRB 4976300. +u runs east along the park and +d
// follows Sluisstraat towards the former Burchtstraat.
export const deHoorn = { x: -31.07, y: 19.25, z: -806.34, yaw: -Math.atan2(4.04, 35.47) };
const c = Math.cos(deHoorn.yaw),
  s = Math.sin(deHoorn.yaw);

export function breweryPoint(u: number, d: number) {
  return { x: deHoorn.x + c * u - s * d, z: deHoorn.z - s * u - c * d };
}
export function breweryLocal({ x, z }: Point) {
  x -= deHoorn.x;
  z -= deHoorn.z;
  return { u: x * c - z * s, d: -x * s - z * c };
}
