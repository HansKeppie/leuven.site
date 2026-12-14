// Metres east and south of (4360,1900) on the Leuven grid. Generalised
// from GRB WBN/WGO/WPI and the 2025 orthophoto, Digitaal Vlaanderen.
export const bx = 4360,
  bz = 1900;

export const publicWay = [
  -42, -3, -4, 11.2, 1.9, -4.4, 2.4, -12, 12.6, -12, 12, 17.6, 25.2, 22.5, 34, 26.7, 52, 33.2, 52, 52.5, 15.6, 39.3, 13,
  40.7, 10.1, 128, 0.7, 128, 0.8, 115.8, -0.7, 112.8, -3.3, 110.9, -25.9, 113.6, -25.8, 115.2, -42, 116.7, -42, 105,
  -28.3, 102.9, -28.2, 104.1, -7.8, 101.3, -3.1, 99.5, -1.1, 97.7, 0.1, 95.8, 0.8, 91.5, 1.6, 59.9, 2.5, 59.9, 2.1,
  49.8, 2.5, 47.3, 2, 44.8, 0.8, 42.8, 0.6, 36.7, -0.3, 35.8, -42, 20.6,
];
// Follow each kerb with traffic on the right, with a lowered return
// at each pedestrian landing. The five gaps are the road approaches.
export const kerbs = [
  [-42, 0.2, -14.1, 10.6, -10.9, 11.7, -5.5, 13.7, -2.9, 12.7, 0.4, 10.2, 1.8, 8.3, 3.2, 5.2, 4.2, -12],
  [10.4, -12, 9.6, 15.4, 10.8, 19.6, 11.6, 20, 20.8, 23.3, 34.2, 28.1, 52, 34.8],
  [
    52, 46.9, 29.4, 38.6, 27.4, 37.8, 19.9, 35.2, 17.1, 34.7, 14.3, 35.6, 12.8, 36.7, 11.8, 38, 11, 40.2, 9.6, 91, 8.8,
    117.8, 8.5, 128,
  ],
  [
    2.4, 128, 2.7, 117.3, 2.5, 115.6, 2.1, 114.2, 1.1, 112.4, -0.1, 111.2, -1.5, 110, -3.1, 109.3, -6.2, 108.6, -42,
    114.2,
  ],
  [
    -42, 108.1, -7.3, 102.4, -5, 101.9, -3, 101.2, -1.4, 100.2, 0, 99, 1.4, 97.2, 2.6, 95.1, 3.4, 90.9, 5, 38.7, 5.1,
    33.9, 4.6, 32.4, 3.5, 30.3, 1.1, 28.5, -16.2, 22.1, -42, 12.6,
  ],
];
export const carriageway = kerbs.flat();

// Positions of the poles are surveyed. The signs and signal heads are
// reconstructed from the AWV crossing diagram. Bearings face approaching users.
export const posts = [
  [-12.3, 24.3, -70, 'main'],
  [24.6, 23.7, 110, 'main'],
  [-2, 11, -2, 'side'],
  [13.2, 37.2, 178, 'side'],
  [-7.5, 12.1, 200, 'walk'],
  [3.6, 32.3, 110, 'walk'],
  [11.3, 15.7, -110, 'walk'],
  [17.3, 21.6, 200, 'walk'],
  [19.8, 36.4, 20, 'walk'],
  [-0.3, 112.7, -81, 'street'],
  [10.55, 96.8, 179, 'zebra'],
  [2.62, 85.6, -2, 'zebra'],
  [3.5, 46.7, -2, 'zone'],
] as const;

export function crossingPhase(seconds: number) {
  const t = seconds % 60;
  // Simulated cycle. Pedestrian signals in all directions turn green
  // together after the two vehicle phases have cleared.
  return {
    main: t < 23 ? 'green' : t < 26 ? 'amber' : 'red',
    side: t >= 29 && t < 42 ? 'green' : t >= 42 && t < 45 ? 'amber' : 'red',
    walk: t >= 48 && t < 57 ? 'green' : 'red',
  } as const;
}

export function inBierbeekJunction(x: number, z: number, margin = 0) {
  return Math.abs(x - bx - 6) < 26 + margin && Math.abs(z - bz - 24.6) < 25 + margin;
}

// Distance left before the front of a passing vehicle or pedestrian
// reaches the stop line. People already in the junction continue across.
export function crossingRoom(
  x: number,
  z: number,
  dx: number,
  dz: number,
  kind: 'walking' | 'cycling' | 'driving',
  seconds: number,
) {
  const u = x - bx - 6,
    v = z - bz - 24.6;
  if (!inBierbeekJunction(x, z, 22)) return Infinity;
  const phase = crossingPhase(seconds);
  const walking = kind === 'walking';
  const main = Math.abs(dx) > 0.84;
  if (phase[walking ? 'walk' : main ? 'main' : 'side'] === 'green') return Infinity;
  const clearance = walking ? 0.32 : kind === 'driving' ? 2.37 : 1.04;
  let gap: number;
  if (main) {
    const along = 0.938 * u + 0.347 * v;
    const across = -0.347 * u + 0.938 * v;
    if (Math.abs(across) > 8.4) return Infinity;
    const stop = walking ? (across > 0 ? 5.58 : -5.7) : 0;
    gap = (stop - along) * Math.sign(dx) - (walking ? (across > 0 ? 3.5 : 7) : 22.2);
  } else {
    if (Math.abs(u) > 8 || Math.abs(dz) < 0.85) return Infinity;
    const stop = walking ? 24.6 + (u > 0 ? 7 : -7) - Math.sign(dz) * 7.2 : dz > 0 ? 5 : 47;
    gap = (stop + bz - z) * Math.sign(dz);
  }
  return gap < 0 ? Infinity : Math.max(0, gap - clearance);
}
