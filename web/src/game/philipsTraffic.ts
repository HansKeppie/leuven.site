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
function interpolate(points: number[][], v: number) {
  let i = 1;
  while (i < points.length - 1 && v > points[i][0]) i++;
  const [start, a] = points[i - 1],
    [end, b] = points[i];
  return a + (b - a) * Math.max(0, Math.min(1, (v - start) / (end - start)));
}
const line = (v: number) => interpolate(bend, v);
// Distances from the southern end of the baked street route, with
// offsets to clear the lamp and verge on either side of Oudebaan.
const walkEast = [
  [546, 4.52],
  [553, 4.41],
  [560, 4.14],
  [566, 3.54],
  [569, 3.47],
  [573, 3.35],
  [579, 2.52],
  [585, 2.47],
  [591, 4.09],
  [594, 4.57],
];
const walkWest = [
  [546, 4.52],
  [555, 4.21],
  [558, 4.08],
  [561, 4],
  [566, 5.16],
  [575, 5.4],
  [584, 5.1],
  [594, 5.56],
];
// Signed displacement of the lane centre through the two narrow
// returns. The simplified route is up to 1.38 m east of the centre.
const junctionLine = [
  [546, 0],
  [563, 0],
  [572, -0.28],
  [580, -1.23],
  [584, -1.38],
  [587, -1.32],
  [594, 0],
];
const lowerLine = [
  [0, 0],
  [7, -0.14],
  [13, -1.01],
  [20, -0.94],
  [31, -1.06],
  [36, -0.18],
  [39, -0.52],
];
const lowerWalkEast = [
  [0, 4.2],
  [9, 3.51],
  [14, 3.19],
  [27, 3.43],
  [33, 4.47],
  [36, 4.72],
  [43, 3.8],
];
const lowerWalkWest = [
  [0, 5.52],
  [12, 5.44],
  [24, 5.52],
  [36, 5.23],
  [43, 5.44],
];

// Offset the lightweight route with the surveyed kerbs. Keep the true
// junction positions at both ends so other streets can still connect.
export class PhilipsPath extends Path {
  override at(distance: number, side = 0, direction = 1) {
    const origin = super.at(distance, 0, direction);
    if (!side) return origin;
    let initial = side;
    if (distance < 44) {
      initial =
        side >= 3.25
          ? interpolate(direction === 1 ? lowerWalkEast : lowerWalkWest, distance)
          : (side >= 2 ? 2.12 : 1.26) + direction * interpolate(lowerLine, distance);
      if (distance <= 39) return super.at(distance, initial, direction);
    }
    if (distance >= (side >= 3.25 ? 546 : 557) && distance <= 594) {
      const blend = Math.min(1, (distance - 557) / 6, (594 - distance) / 5);
      const lane = side + ((side >= 2 ? 2.12 : 1.26) - side) * blend;
      const offset =
        side >= 3.25
          ? interpolate(direction === 1 ? walkEast : walkWest, distance)
          : lane + direction * interpolate(junctionLine, distance);
      return super.at(distance, offset, direction);
    }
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
      const t = Math.max(0, Math.min(1, (distance - 39) / 4));
      const centre = v <= 303.27 ? -1.24 + 0.008 * v : 1.36;
      // Flare the footway at the eastern seam along with the asphalt.
      const end = v <= 303.27 ? Math.max(0, (v - 291) / 12.27) : Math.max(0, (314 - v) / 10.73);
      const lane = side >= 3.25 ? 4.5 : side >= 2 ? 2.12 : 1.26;
      const offset = initial + (lane + direction * (centre * Math.max(0, 1 - end) - u) - initial) * t * t * (3 - 2 * t);
      return super.at(distance, offset, direction);
    }
    const { u, v } = uphillLocal(origin.x, origin.z);
    if (v >= 216) {
      // Stay inside the taper past number 1. The pole just beyond
      // the crossing is on the outside of the east pavement.
      const k = Math.min(1, (v - 216) / 5);
      const walking = direction === 1 ? 3.986 - 0.99 * k : -4.994 + 0.61 * k;
      const lane = side >= 3.25 ? walking : -0.78 + direction * (side >= 2 ? 2.12 : 1.32);
      const t = Math.min(1, (v - 216) / 4);
      const next = side + ((lane - u) * direction - side) * t;
      return super.at(distance, side >= 3.25 ? (lane - u) * direction : next, direction);
    }
    const t = Math.max(0, Math.min(1, (v - 21) / 12, (216 - v) / 15));
    const lane = -1.16 + 0.0024 * v;
    const walk =
      direction === 1 ? 2.45 + 0.001 * v + (1 - t) * (v < 100 ? 2.09 : 1.32) : -4.98 + 0.0029 * v - (1 - t) * 0.64;
    const blend = side >= 3.25 ? Math.max(0, Math.min(1, (v - 11) / 10)) : t;
    const target = side >= 3.25 ? walk : lane + direction * (side >= 2 ? 2.11 : 1.32);
    const offset = side + ((target - u) * direction - side) * blend * blend * (3 - 2 * blend);
    return super.at(distance, offset, direction);
  }
}
