// Opposite the station, the office block faces up the esplanade. Use
// the same local axes for the setback, the paving and the tower roof.
const yaw = Math.PI + Math.atan2(6.0625, 38.875);
export const tower = { x: 1167.5, z: 282.75, y: 37.7, yaw };
const c = Math.cos(yaw),
  s = Math.sin(yaw);
export const provincePoint = (u: number, v: number) => ({
  x: tower.x + u * c + v * s,
  z: tower.z - u * s + v * c,
});
export function provinceLocal(x: number, z: number) {
  x -= tower.x;
  z -= tower.z;
  return { u: c * x - s * z, v: s * x + c * z };
}
export function provinceRoof(x: number, z: number) {
  if (x < 1125 || x > 1175 || z < 273 || z > 310) return -Infinity;
  const { u, v } = provinceLocal(x, z);
  if (u >= 1.48 && u <= 37.43 && v >= -14.1 && v <= 0.16) return tower.y + 48.365;
  if (u >= -0.75 && u <= 39.65 && v >= -16.3 && v <= 2.8) return tower.y + 44.31;
  if (u >= 39.55 && u <= 41.3 && v >= -11.56 && v <= -8.58) return tower.y + 34.89;
  if (u >= 15.45 && u <= 22.97 && v >= 2.7 && v <= 6.95) return tower.y + 3.88;
  return -Infinity;
}
export function provinceOpen(u: number, v: number) {
  if (u >= -1.04 && u <= 39.96 && v >= -16.6 && v < 1.6) return false;
  if (u >= -1.04 && u <= 39.96 && v >= 1.6 && v < 3.19 && (u < 0.95 || u > 23.92)) return false;
  if (u >= 15.02 && u <= 23.38 && v >= 0.8 && v < 7.35) return false;
  if (Math.abs(u) < 0.79 && v >= 2.5 && v < 42) return false;
}
// The narrow station path opens out into a red brick walk. Each
// end of the curve is tangent to the straight approach.
export function approachCentre(v: number) {
  const d = Math.max(0, Math.min(1, (v - 12) / 30));
  return 19.85 + 12.95 * d * d * (3 - 2 * d);
}
// The rail side rises almost four metres above the sloping terrain.
// Sample the terrain once per half-metre vertex. Resolve every footstep
// against the same diagonal used by the indexed pavement.
export function provinceTerrace(terrain: (x: number, z: number) => number) {
  const cols = 80,
    rows = 84;
  const levels = new Float32Array((cols + 1) * (rows + 1));
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= cols; j++) {
      const u = j / 2,
        v = i / 2,
        { x, z } = provincePoint(u, v);
      const rise = Math.min(1, (40 - u) / 8) * Math.min(1, (42 - v) / 34);
      const y = terrain(x, z);
      levels[i * (cols + 1) + j] = y + (tower.y - y) * rise;
    }
  }
  function height(x: number, z: number) {
    if (x < 1119 || x > 1168 || z < 239 || z > 290) return;
    const { u, v } = provinceLocal(x, z);
    if (u < 0 || u > 40 || v < 0 || v > 42) return;
    const i = Math.min(Math.floor(2 * v), rows - 1),
      j = Math.min(Math.floor(2 * u), cols - 1);
    const k = i * (cols + 1) + j,
      r = 2 * u - j,
      t = 2 * v - i;
    const a = levels[k],
      b = levels[k + 1],
      c = levels[k + cols + 1],
      d = levels[k + cols + 2];
    return r + t <= 1 ? a + (b - a) * r + (c - a) * t : d + (c - d) * (1 - r) + (b - d) * (1 - t);
  }
  return { levels, cols, rows, height };
}

const flags: [number, number, string][] = [
  [12, 31, 'Brabant'],
  [14.75, 31, 'Brabant'],
  [17.5, 31, 'Brabant'],
  [33, 18, 'Brabant'],
  [33, 20.8, 'Geel'],
  [33, 23.6, 'Driekleur'],
  [33, 26.4, 'Europa'],
  [33, 29.2, 'Wit'],
];
export const plazaMasts = flags.map(([u, v, name]) => ({ ...provincePoint(u, v), rotation: yaw + 0.45, name }));
export const provinceFixtures = () =>
  plazaMasts.map(({ x, z }) => ({ x, z, radius: 0.16, parts: [{ radius: 0.16, bottom: 0, top: 10.65 }] }));

// The platform edge overlooks the tracks. Fit each handrail section to
// its two supports, including the descent to the esplanade.
export function provinceRails(floor: (x: number, z: number) => number) {
  return Array.from({ length: 20 }, (_, i) => {
    const v = 3.5 + i * 2,
      p = provincePoint(0.12, v);
    const level = (d: number) => {
      const a = provincePoint(0.12, v + d);
      return floor(a.x, a.z);
    };
    const a = level(-1),
      b = level(1);
    return { ...p, y: (a + b) / 2, rotation: yaw - Math.PI / 2, name: 'Spoorleuning', rise: b - a };
  });
}

export function provinceSites(floor: (x: number, z: number) => number) {
  const grasses = [
    ...Array.from({ length: 14 }, (_, i) => provincePoint(33, 17.1 + i)),
    ...Array.from({ length: 9 }, (_, i) => provincePoint(10.75 + i, 31)),
  ].map((p, i) => ({ ...p, name: 'Pluimgras', rotation: yaw + 2.4 * i }));
  return [{ ...tower, name: 'Provinciehuis', rotation: yaw }, ...plazaMasts, ...provinceRails(floor), ...grasses];
}
