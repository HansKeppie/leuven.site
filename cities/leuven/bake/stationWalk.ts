import { stationPoint as at } from '../../../shared/benedenplein.ts';
import { SurfaceTriangles } from '../../../shared/streetGround.ts';

export const crossing = [
  [-116, -0.55],
  [-113, -0.55],
  [-90, -0.55],
  [-76, -0.55],
  [-45, -0.55],
  [-14, -0.55],
  [-4, -0.55],
  [2, -0.55],
  [14, -2.61],
  [29, -5.27],
  [42, -8],
  [53, -10.22],
  [59, -12.6],
  [69, -17.2],
  [80.4, -21.76],
  [90, -23.25],
  [98, -23.45],
].map(([u, v]) => at(u, v));

export function measuredPaving(positions: ArrayLike<number>) {
  const world = [];
  for (let i = 0; i < positions.length; i += 3) {
    const { x, z } = at(positions[i], positions[i + 2]);
    world.push(x, z, positions[i + 1]);
  }
  const surface = new SurfaceTriangles(Float32Array.from(world));
  return surface;
}
