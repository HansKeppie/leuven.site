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
