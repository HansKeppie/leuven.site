// Local x follows the wall from left to right. Local z points towards the street.
export function streetFace(a: number, b: number, e: number, f: number, base: number) {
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
  return { x, z, angle, point, pavement, width, base };
}
