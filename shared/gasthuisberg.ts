import type { Point } from './game.ts';

// The installed line 11 stops on the old alignment. Preserve the actual
// front-door landing even when the timetable description changes.
export const clinicStop = {
  x: -1693.84653,
  z: 51.69835,
  yaw: 1.55,
  name: 'Gasthuisberg Kliniek perron 1',
};
export const clinicRoof = { x: -1694, z: 50.16, yaw: 0.104, half: 15, width: 4 };
export const clinicSeats = [-7.5, 2.5, 12.5];
export const crossingU = -11.5;
const c = Math.cos(clinicRoof.yaw),
  s = Math.sin(clinicRoof.yaw);

export function platformPoint(u: number, d: number) {
  return { x: clinicRoof.x + c * u + s * d, z: clinicRoof.z - s * u + c * d };
}
export function platformLocal(p: Point) {
  const x = p.x - clinicRoof.x,
    z = p.z - clinicRoof.z;
  return { u: c * x - s * z, d: s * x + c * z };
}
export const clinicCrossing = [platformPoint(crossingU, 1), platformPoint(crossingU, 16)];
