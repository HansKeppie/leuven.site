import { stationDeckRise } from './benedenplein.ts';
import { campusBridge } from './sportcampus.ts';

// The generic road bake arches each individual OSM way relative to the
// ground. These two cycle paths otherwise run through the train.
// Use identical offsets on the packed tiles and both walking surfaces.
export function cycleBridgeRise(x: number, z: number) {
  if (x > 1242 && x < 1303 && Math.abs(z - 976) < 4) {
    // Tivolibrug, level above the catenary and eased into both banks.
    return Math.round(100 * Math.max(0, Math.min(1, (x - 1242.5) / 22, (1302.6 - x) / 19))) / 16;
  }
  if (x > 1051 && x < 1154 && z > -145 && z < -90) {
    // Cycle crossing above Leuven station. Follow the bend to the west.
    return Math.round(114 * Math.max(0, Math.min(1, (x - 1051) / 34, (1154 - x) / 17, (-z - 90) / 23))) / 16;
  }
  return stationDeckRise(x,z);
}
export function cycleBridgeDecks(points: Float32Array) {
  for (let i = 0; i < points.length; i += 3) {
    points[i + 2] += cycleBridgeRise(points[i], points[i + 1]);
    const shift = campusBridge(points[i], points[i + 1]);
    if (shift) {
      points[i] += shift[0] / 16;
      points[i + 1] += shift[2] / 16;
      points[i + 2] += shift[1] / 16;
    }
  }
  return points;
}
