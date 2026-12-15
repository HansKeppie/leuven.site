import faces from './lakenhalRoof.json' with { type: 'json' };
import { SurfaceTriangles } from './streetGround.ts';

// Tile b/-1_-1, from the Krakenstraat corner to the last long wall vertex.
export const lakenhal = { x: 2.75, z: 244.125, y: 30.51, yaw: Math.atan2(50.6875, 9.6875) };
const c = Math.cos(lakenhal.yaw),
  s = Math.sin(lakenhal.yaw);
export function hallPoint(u: number, d: number) {
  return { x: lakenhal.x + u * c + d * s, z: lakenhal.z - u * s + d * c };
}
export const hallView = hallPoint(29.86, 8.52);

// Generated with the Blender mesh. Each triangle is in local millimetres.
const roof = new SurfaceTriangles(
  Float32Array.from(
    faces.flatMap((face) => [0, 3, 6].flatMap((k) => [face[k] / 1000, face[k + 2] / 1000, face[k + 1] / 1000])),
  ),
);
export function hallRoof(x: number, z: number) {
  if (Math.abs(x - 1) > 23 || Math.abs(z - 213) > 35) return -Infinity;
  const dx = x - lakenhal.x,
    dz = z - lakenhal.z;
  const u = dx * c - dz * s,
    d = dx * s + dz * c;
  const span = Math.abs(u - 29.86);
  if (Math.abs(d) < 0.33) {
    if (span < 0.25) return lakenhal.y + 28.184;
    if (Math.abs(span - 8.15) < 0.25) return lakenhal.y + 25.501;
  }
  let h = roof.elevation(u, d) ?? -Infinity;
  if (d >= -0.14 && d <= 0.52 && u >= 0 && u <= 59.72) h = Math.max(h, 19.04);
  if (d >= -0.15 && d <= 0.414 && span < 8.39) h = Math.max(h, 27.362 - Math.min(span, 8.166) * (2.683 / 8.166));
  return lakenhal.y + h;
}
