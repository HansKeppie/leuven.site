import type { Shop } from './shopSites.ts';

// Match the original wall coordinates. The names also occur elsewhere
// and the opposite pavement already belongs to the next group.
const pins = new Map([
  [104.42, 18.45],
  [111.49, 13.62],
  [116.11, 10.63],
  [122.1, 6.92],
  [129.91, 2.26],
  [136.9, -2.01],
  [144.29, -6.4],
  [152.32, -10.78],
]);
export function diestWindow([, street, , x, z]: Shop) {
  return street === 'Diestsestraat' && pins.get(x) === z;
}
const walls = new Map([
  [122.0625, 6.9375],
  [126.21875, 4.4375],
  [136.75, -1.9375],
  [148.5, -8.75],
  [152.34375, -10.78125],
]);
export function diestUpper(x: number, z: number) {
  return walls.get(x) === z;
}

// Keep both sides of the crossing separate from the first survey.
// Number 29's old label points into the block, behind the actual entrance.
const junctionPins = new Map([
  [119.61, 22.59],
  [156.76, -13.06],
  [162.48, -15.83],
  [167.85, -23.24],
  [175.73, -22.06],
  [184.31, -12.14],
  [189.67, -14.66],
  [194.54, -31.96],
]);
export function junctionWindow([, street, , x, z]: Shop) {
  return street === 'Diestsestraat' && junctionPins.get(x) === z;
}
const junctionWalls = new Map([
  [122.28125, 20.90625],
  [156.78125, -13.0625],
  [162.46875, -15.8125],
  [166.78125, -25.28125],
  [167.90625, -18.34375],
  [171.71875, -20.125],
  [175.71875, -22.03125],
  [182.96875, -11.53125],
  [185.78125, -12.875],
  [190.0625, -14.84375],
  [197.65625, -11.53125], // Leopold Vanderkelenstraat
  [194.53125, -31.96875],
  [201.71875, -34.25],
]);
export function junctionUpper(x: number, z: number) {
  return junctionWalls.get(x) === z;
}
