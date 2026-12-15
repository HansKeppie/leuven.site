import { Path } from './routes.ts';
import { squareWalks } from './squareWalks.ts';
import type { BusTrip } from './busTrip.ts';

// The main hall doors open towards the square. Follow the north diagonal,
// then take the opening between the tree and the solid platform canopy.
export const returnToSquare = squareWalks[2];
const end = returnToSquare.at(returnToSquare.length, 0.39, -1);
const toStop: [number, number][] = [
  squareWalks[0].points[0], [1053, -168.35], [1045, -168.3], [1028, -176.9],
  [1014, -190], [1003.54, -202.74], [994.2, -203.7], [993.03, -205.52],
  [992.69, -207.9], [990.43, -210.58], [987.12, -216.1], [986.98, -219.02],
  [986.67, -219.77],
];

// Keep an aisle beside the waiting spot. After a pause, walk back to the
// square and rejoin the ordinary pedestrian route without changing models.
export const stationPassengers = new Path([
  ...toStop, [986.17, -220.2], [985.7, -219.85], [985.6, -218.35],
  [986.12, -215.94], [989.51, -210.23], [991.95, -207.6],
  [992.28, -205.3], [993.56, -203.1], [end.x, end.z],
]);
export const platformWait = stationPassengers.distances[toStop.length - 1];

// Lines 4a and 11 run across the entrance from north to south. Wait on
// the hall side until a walker can clear the lane ahead of the next bus.
export function crossingAtHall(buses: Pick<BusTrip, 'position'>[]) {
  return buses.some(({ position: { x, z, heading } }) =>
    z > -235 && z < -159 && Math.abs(x - 1048.55 - 0.254 * (z + 168.3)) < 3 &&
    Math.cos(heading - 0.25) > 0.93);
}
