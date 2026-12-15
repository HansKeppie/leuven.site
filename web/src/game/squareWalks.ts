import { provincePoint, approachCentre } from '../../../shared/provincieplein.ts';
import { stadiumPoint } from '../../../shared/denDreef.ts';
import { Path } from './routes.ts';

// The outline runs under the awnings. Keep through traffic in the
// space between the pump and planters, including at the former dogleg.
export function oudeMarktWay(points: [number, number][]) {
  const [x, z] = points[0];
  const last = points[points.length - 1];
  if (x === last[0] && z === last[1]) return { mode: 'path', path: new Path(points) } as const;
  if (Math.hypot(last[0] + 28.43, last[1] - 117.79) > 1) return;
  const through = new Path([
    points[0],
    [-60.5, 163.44],
    [-56.12, 154.6],
    [-52.6, 151],
    [-49, 147],
    [-43.3, 136.5],
    [-40.1, 130],
    [-36, 123.82],
    last,
  ]);
  return { mode: 'plaza', path: through } as const;
}

// Routes through the interiors of squares. The pedestrian areas in the
// street extract are closed outlines following building walls. Inside the
// station square route people either side of the memorial and through the
// actual hall opening. No bicycle or vehicle routes use the doorway.
function forecourt(...points: [number, number][]) {
  return new Path(points.map(([u, v]) => [954.3 + 0.9692 * u + 0.2463 * v, -140.7 - 0.2463 * u + 0.9692 * v]));
}
const stationWalks = [
  forecourt([114, -2.53], [101, -2.53], [89, -0.34], [64, 12], [48, 13.89], [25, 4.71], [2, 4.89]),
  forecourt(
    [114, -2.53],
    [102, -2.53],
    [84, -6.8],
    [62, -12.34],
    [43, -11.89],
    [26, -12.92],
    [12, -12.8],
    [7.16, -14.2],
  ),
  forecourt([102, -2.53], [95, -4.26], [80, -17], [70, -33], [63, -48]),
  forecourt([16, -42], [22, -31], [30, -14.92], [40, -4], [46, 12], [33, 13.43], [12, 24]),
  forecourt([85, -48], [89, -22], [96, -5], [96, 10], [89, 27], [80, 42]),
  forecourt([103, 34], [97, 17], [95, 3], [95, -4.26]),
];

function approach(...points: [number, number][]) {
  return new Path(
    points.map(([u, d]) => {
      const { x, z } = stadiumPoint(u, d);
      return [x, z];
    }),
  );
}

// The survey outline runs inside the wall of the Provinciehuis. Give
// the esplanade its two diagonals, a path behind the flags and a turn
// in front of the projecting vestibule.
function province(...points: [number, number][]) {
  return new Path(
    points.map(([u, v]) => {
      const { x, z } = provincePoint(u, v);
      return [x, z];
    }),
  );
}
export const provinceWalks = [
  province(
    [34.4, 71],
    ...Array.from({ length: 11 }, (_, i): [number, number] => {
      const v = 42 - i * 3;
      return [approachCentre(v), v];
    }),
    [19.85, 8.6],
  ),
  province([5, 41], [5, 31], [8, 24], [21, 16], [29, 12], [41, 7]),
  province([36, 39], [36, 23], [34, 15], [29, 9.5], [21, 9.5], [10, 7.3], [4, 6]),
];

// Shortcuts linking the library to the commercial streets, the middle of
// the market squares and the east side of the tracks at Provincieplein.
export const squareWalks = [
  ...stationWalks,
  new Path([
    [402, 92],
    [420, 119],
    [438, 148],
    [464, 179],
  ]),
  new Path([
    [366, 134],
    [396, 129],
    [420, 119],
    [440, 118],
  ]),
  new Path([
    [390, 109],
    [403, 126],
    [416, 153],
    [444, 191],
  ]),
  new Path([
    [443, 190],
    [425, 175],
    [425, 141],
    [446, 126],
  ]),
  new Path([
    [-101, 247],
    [-93, 209],
    [-81, 184],
    [-64, 151],
    [-43, 119],
  ]),
  new Path([
    [-107, 248],
    [-99, 225],
    [-76, 197],
    [-63, 174],
    [-48, 145],
  ]),
  new Path([
    [18, 70],
    [46, 69],
    [68, 70],
    [90, 70],
    [103, 51],
  ]),
  new Path([
    [50, 74],
    [66, 67],
    [74, 69],
    [108, 78],
  ]),
  ...provinceWalks,
  // Walk between the main entrance, bike racks, car park and turnstiles.
  approach([-13, 81], [0, 81], [27, 81], [46, 81], [46, 65]),
  approach([1, 80.8], [5.3, 83.5], [21, 84.6], [31.5, 84], [46, 81]),
  approach([25, 81], [35.5, 81], [39, 76], [46, 73], [51.3, 73], [54, 78], [54, 95]),
  approach([43, 96], [46, 91], [46, 81], [38, 81], [26, 81], [21.75, 78], [21.75, 75.4]),
];
