import { Path } from './routes.ts';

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
  new Path([
    [1126, 250],
    [1143, 270],
    [1161, 282],
  ]),
  new Path([
    [1158, 246],
    [1143, 270],
    [1127, 283],
  ]),
];
