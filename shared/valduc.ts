// Front corners of Naamsestraat 46 on the detailed building tile. Local
// +u points towards Sint-Antoniusberg, +d into the house from the street.
const width = Math.hypot(3.1875, 11.125);
export const valduc = {
  x: -18.40625,
  z: 395.9375,
  yaw: Math.atan2(11.125, -3.1875),
  width,
  base: 36.91,
  eave: 9.54,
};
const c = Math.cos(valduc.yaw),
  s = Math.sin(valduc.yaw);
export function valducPoint(u: number, d: number) {
  return { x: valduc.x + c * u - s * d, z: valduc.z - s * u - c * d };
}

// The new ridge sits above the hip fitted to the whole block. Keep
// airborne clearance in sync with the two gables in valduc.py.
export function valducRoof(x: number, z: number) {
  const dx = x - valduc.x,
    dz = z - valduc.z;
  const u = c * dx - s * dz,
    d = -s * dx - c * dz;
  if (d < -0.46 || d > 9.38 || u < -5.84 + 0.213 * d || u > 5.84 + 0.308 * d) return -Infinity;
  return valduc.base + 13.42 - Math.abs(Math.min(9.3, Math.max(0, d)) - 4.65) * (3.88 / 4.65);
}
