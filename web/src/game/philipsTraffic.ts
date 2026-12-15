import { localPhilips, alongPhilips } from '../../../shared/philipsSouth.ts';
import { uphillLocal } from '../../../shared/philipsNorth.ts';
import { Path } from './routes.ts';

// Midpoints of the surveyed carriageway at each change of curvature.
// The local grid remains fixed as the road turns towards Oudebaan.
const bend = [
  [345, 1.36],
  [351, 1.36],
  [356.73, 0.34],
  [362, 1.46],
  [380, 1.71],
  [410, 1.62],
  [420, 1.36],
  [428, 0.98],
  [440, 0.25],
  [455, -1],
  [472, -2.74],
  [478, -3.28],
  [490, -4.88],
  [499, -6.14],
  [506, -7.2],
  [511, -8.25],
  [515, -9.43],
  [519, -10.65],
  [524, -12.7],
  [529, -14.99],
  [537, -18.96],
];
function line(v: number) {
  let i = 1;
  while (i < bend.length - 1 && v > bend[i][0]) i++;
  const [start, a] = bend[i - 1],
    [end, b] = bend[i];
  return a + ((b - a) * (v - start)) / (end - start);
}

// Offset the lightweight route with the surveyed kerbs. Keep the true
// junction positions at both ends so other streets can still connect.
export class PhilipsPath extends Path {
  override at(distance: number, side = 0, direction = 1) {
    const origin = super.at(distance, 0, direction);
    if (!side) return origin;
    if (origin.z > 1394) {
      const { u, v } = localPhilips(origin.x, origin.z);
      if (v < 14 || v > 537) return super.at(distance, side, direction);
      if (v >= 345) {
        // Move at right angles to the curve so opposing traffic stays
        // separated when the original route cuts across the bend.
        const slope = (line(v + 2.6) - line(v - 2.6)) / 5.2;
        const lane = side >= 3.25 ? 4.5 : side >= 2 ? 2.12 : 1.26;
        const offset = (direction * lane) / Math.hypot(1, slope);
        const point = alongPhilips(line(v) + offset, v - slope * offset);
        const heading = Math.atan2(direction * (0.90146 + 0.43286 * slope), direction * (-0.43286 + 0.90146 * slope));
        if (v <= 529) return { ...point, heading };
        const end = super.at(distance, side, direction);
        const t = (v - 529) / 8;
        return {
          x: point.x + t * (end.x - point.x),
          z: point.z + t * (end.z - point.z),
          heading: heading + t * (end.heading - heading),
        };
      }
      const t = Math.max(0, Math.min(1, (v - 14) / 15));
      const centre = v <= 303.27 ? -1.24 + 0.008 * v : 1.36;
      // Flare the footway at the eastern seam along with the asphalt.
      const end = v <= 303.27 ? Math.max(0, (v - 291) / 12.27) : Math.max(0, (314 - v) / 10.73);
      const lane = side >= 3.25 ? 4.5 : side >= 2 ? 2.12 : 1.26;
      const offset = side + (lane + direction * (centre * Math.max(0, 1 - end) - u) - side) * t * t * (3 - 2 * t);
      return super.at(distance, offset, direction);
    }
    const { u, v } = uphillLocal(origin.x, origin.z);
    const t = Math.max(0, Math.min(1, (v - 21) / 12, (216 - v) / 15));
    const lane = -1.16 + 0.0024 * v;
    const walk =
      direction === 1 ? 2.45 + 0.001 * v + (1 - t) * (v < 100 ? 2.09 : 1.32) : -4.98 + 0.0029 * v - (1 - t) * 0.64;
    const blend = side >= 3.25 ? Math.max(0, Math.min(1, (v - 11) / 10, (227 - v) / 11)) : t;
    const target = side >= 3.25 ? walk : lane + direction * (side >= 2 ? 2.11 : 1.32);
    const offset = side + ((target - u) * direction - side) * blend * blend * (3 - 2 * blend);
    return super.at(distance, offset, direction);
  }
}
