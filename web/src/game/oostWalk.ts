import {
  bikeShelters,
  campusCrossings,
  campusPoint,
  clinicCrossing,
  clinicRoof,
  platformLocal,
  platformPoint,
} from '../../../shared/gasthuisberg.ts';
import { emergencyRoom } from '../../../shared/spoed.ts';
import type { Point } from '../../../shared/game.ts';

// Start on the public side, clear of the entire reversing arc. The car
// faces east with its passenger door opening away from the bus lanes.
export const oostStart = emergencyRoom.at(5, 5, -Math.PI / 2 - 0.067);
const bayU = -6,
  bayD = 21;
export const visitorEstate = { ...platformPoint(bayU, bayD), yaw: clinicRoof.yaw };
const behind = campusPoint(visitorEstate, -3.55, 1.8);
const handle = campusPoint(visitorEstate, -1.14, 1.64);
export function oostStops(scenic: boolean) {
  const crossing = campusCrossings[1];
  const stop = (name: string, at: Point, radius = 1.6) => ({ name, ...at, radius });
  return [
    stop('Herestraat', campusPoint(crossing, 0, 6.1)),
    stop('Cross Herestraat', campusPoint(crossing, 0, -6.1)),
    ...(scenic
      ? [stop('Oost bike shelter', campusPoint(bikeShelters[0], 0, 4), 3), stop('Line 11 crossing', clinicCrossing[0])]
      : []),
    stop('Parking Oost', clinicCrossing[1]),
    stop('Behind the green estate', behind, 1.15),
    stop('Passenger door', handle, 0.5),
  ];
}
export function compass(from: Point, to: Point) {
  const dir = Math.round((Math.atan2(to.x - from.x, from.z - to.z) * 4) / Math.PI);
  return ['North', 'Northeast', 'East', 'Southeast', 'South', 'Southwest', 'West', 'Northwest'][(dir + 8) % 8];
}

export function nearHandle(p: Point) {
  const { u, d } = platformLocal(p);
  // Stay behind the rear edge of the swinging front door.
  return u - bayU >= -1.6 && u - bayU <= -0.97 && d - bayD > 1.22 && d - bayD <= 2.21;
}
export function blocksVisitor(p: Point, open: boolean) {
  const { u, d } = platformLocal(p),
    x = u - bayU,
    z = d - bayD;
  return (Math.abs(x) < 2.54 && Math.abs(z) < 1.22) || (open && x > -0.92 && x < 1.24 && z > 0 && z < 2.44);
}
