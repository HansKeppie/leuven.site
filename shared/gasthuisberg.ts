import { spoed } from './spoed.ts';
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

type Site = Point & { yaw: number };

export function campusPoint(at: Site, u: number, d: number) {
  const c = Math.cos(at.yaw),
    s = Math.sin(at.yaw);
  return { x: at.x + u * c + d * s, z: at.z - u * s + d * c };
}

// Roadside faces look back at the approach. Keep the signs on the
// pavement, clear of the line 11 door, crossing and ambulance sweep.
export const campusSigns = [
  { x: -1587.76, z: 31.7, yaw: 1.77, name: 'Ring Zuid' },
  { x: -1692.3, z: 66.55, yaw: 1.5, name: 'Oost' },
  { x: -2266, z: 346.7, yaw: -1.2, name: 'West' },
  { x: -2022, z: 374, yaw: 1.79, name: 'Spoed' },
];
export const bikeShelters = [
  { x: -1737.3, z: 17, yaw: 1.444 },
  { x: -2237.2, z: 355.4, yaw: 0 },
];
export const dropOff = [4.6, 6.65].map((u) => campusPoint(spoed, u, 2.67));

function crossing(at: Site, half: number) {
  return { ...at, half, cos: Math.cos(at.yaw), sin: Math.sin(at.yaw) };
}
export const campusCrossings = [
  crossing({ ...platformPoint(crossingU, 8.86), yaw: clinicRoof.yaw }, 6.92),
  crossing({ x: -2012.05, z: 363.28, yaw: 0.45595 }, 4.86),
];

// Ten centimetres above the sloping road with a smooth run-in for both
// wheels and a short taper into each footway. No grade outside the table.
function taper(t: number) {
  return t <= 0 ? 1 : t >= 1 ? 0 : 1 - t * t * (3 - 2 * t);
}
export function campusRise(x: number, z: number) {
  if (x > -1695 || x < -2022 || z < 40 || z > 375) return 0;
  for (const p of campusCrossings) {
    const dx = x - p.x,
      dz = z - p.z;
    if (Math.abs(dx) > 9 || Math.abs(dz) > 9) continue;
    const u = Math.abs(dx * p.cos - dz * p.sin);
    const d = Math.abs(dx * p.sin + dz * p.cos);
    return 0.1 * taper((u - 1.89) / 1.64) * taper((d - p.half + 0.87) / 0.87);
  }
  return 0;
}
