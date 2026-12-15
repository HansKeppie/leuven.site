// The short face between the two streets is the glazed entrance. Endpoints
// are the 1/16 m building tile coordinates, in left-to-right street order.
function face(a: number, b: number, e: number, f: number) {
  const x = (a + e) / 2,
    z = (b + f) / 2,
    angle = Math.atan2(b - f, e - a);
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const point = (u: number, out: number) => ({ x: x + c * u + s * out, z: z - s * u + c * out });
  const width = Math.hypot(e - a, f - b);
  function pavement(px: number, pz: number) {
    const dx = px - x,
      dz = pz - z;
    const offset = dx * s + dz * c;
    return offset >= 0.81 && offset <= 3.35 && Math.abs(dx * c - dz * s) < width / 2 + 0.63;
  }
  return { x, z, angle, point, pavement, width, base: 42.875 };
}
export const apotheek = {
  avenue: face(1818.875, 1248.5, 1804, 1243.8125),
  entrance: face(1819.75, 1250.1875, 1818.875, 1248.5),
  side: face(1814.1875, 1267.5, 1819.75, 1250.1875),
};
const wall = apotheek.avenue;
// On this bevel the coarse grid blocks the pavement up to 2.1 m from
// the door. Stay within the surveyed kerb and keep the stone sill solid.
export function pharmacyPavement(x: number, z: number) {
  return (
    x > 1803 &&
    x < 1824 &&
    z > 1240 &&
    z < 1267.5 &&
    (apotheek.entrance.pavement(x, z) || wall.pavement(x, z) || apotheek.side.pavement(x, z))
  );
}
export const pharmacySlope = [
  [-0.23, 4.52],
  [4.83, 8.94],
  [9.85, 6.53],
] as const;
export const capRadius = 0.092;
export function pharmacyRoof(x: number, z: number) {
  const dx = x - wall.x,
    dz = z - wall.z;
  if (Math.abs(dx) > 15 || Math.abs(dz) > 15) return -Infinity;
  const c = Math.cos(wall.angle),
    s = Math.sin(wall.angle);
  const u = c * dx - s * dz,
    d = -s * dx - c * dz;
  if (u < -wall.width / 2 - 1.49 || u > wall.width / 2 + 0.24 || d < pharmacySlope[0][0] || d > pharmacySlope[2][0])
    return -Infinity;
  const i = d <= pharmacySlope[1][0] ? 0 : 1;
  const across = d - pharmacySlope[1][0];
  if (Math.abs(across) <= capRadius) return wall.base + pharmacySlope[1][1] + Math.sqrt(capRadius ** 2 - across ** 2);
  const [a, y] = pharmacySlope[i],
    [b, h] = pharmacySlope[i + 1];
  return wall.base + y + ((h - y) * (d - a)) / (b - a);
}
