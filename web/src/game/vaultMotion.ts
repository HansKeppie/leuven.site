import { MathUtils as M, Vector3 } from 'three';
import { fieldPoint, mats, vault } from '../../../shared/arenaField.ts';
import type { Point } from '../../../shared/game.ts';

export const mat = mats[2];
export const runway = { ...fieldPoint(mat, 0, 12), yaw: mat.rotation + 2 * Math.PI };
export const barZ = 4.98,
  boxZ = 5.29,
  plantTime = 3,
  takeoff = 3.65,
  landing = 2.14;
export const barHeight = (level: number) => 4.46 + 0.2 * level;
export const windowSize = (level: number) => 0.37 - 0.052 * level;
export function nearRunway(p: Point) {
  const dx = p.x - mat.x,
    dz = p.z - mat.z,
    c = Math.cos(mat.rotation),
    s = Math.sin(mat.rotation);
  const across = Math.abs(c * dx - s * dz),
    along = s * dx + c * dz;
  return across < 3.7 && along > 4.7 && along < vault.half + 2;
}

export function judgePlant(level: number, press?: number) {
  const offset = press === undefined ? Infinity : press - plantTime;
  const error = Math.abs(offset) / windowSize(level);
  return {
    clear: error <= 1,
    error,
    timing:
      press === undefined
        ? 'No plant'
        : error > 1
          ? offset < 0
            ? 'Too early'
            : 'Too late'
          : error < 0.25
            ? 'Perfect plant'
            : 'Good plant',
  };
}

// Measured from the centre of the landing pad. Keyframes follow the
// pelvis through takeoff, rock-back, inversion, push-off and back landing.
// The last column is rotation about the athlete's hips in radians.
const swing = [
  [0, 9.28, 0.81, 0],
  [0.23, 7.99, 1.4, -0.24],
  [0.48, 6.99, 2.48, -1.02],
  [0.74, 6.22, 4.07, -2.36],
  [0.96, 5.64, 5.16, -3.13],
  [1.22, 4.83, 5.73, -3.66],
  [1.49, 3.98, 5.45, -4.18],
  [1.82, 2.93, 3.86, -4.56],
  [landing, 1.95, 1.08, -Math.PI * 1.5],
  [2.26, 1.76, 1.24, -4.8],
  [2.52, 1.68, 1.13, -4.71],
  [3.15, 1.63, 1.17, -4.78],
];
function curve(t: number, col: number) {
  const i = swing.findIndex((k) => k[0] > t);
  if (i < 0) return swing.at(-1)![col];
  const a = swing[Math.max(0, i - 2)],
    b = swing[i - 1],
    c = swing[i],
    d = swing[Math.min(swing.length - 1, i + 1)];
  const span = c[0] - b[0],
    k = (t - b[0]) / span;
  const m0 = (c[col] - a[col]) / (c[0] - a[0]),
    m1 = (d[col] - b[col]) / (d[0] - b[0]);
  return M.lerp(b[col], c[col], k * k * (3 - 2 * k)) + k * (1 - k) * span * ((1 - k) * m0 - k * m1);
}
export function vaultFrame(time: number, level: number, press?: number) {
  const t = time - takeoff,
    result = judgePlant(level, press);
  const run = Math.min(time, takeoff);
  const speed = 7.6 * Math.min(1, run / 1.22);
  const distance = 7.6 * (takeoff - run) - (Math.max(0, 1.22 - run) ** 2 * 3.8) / 1.22;
  const tuck = M.smoothstep(t, 0, 0.4) - M.smoothstep(t, 0.52, 0.9);
  const land = M.smoothstep(t, 1.79, 2.18) - 0.74 * M.smoothstep(t, 2.26, 2.84);
  // A late or short plant loses lift. The body still reaches the mat.
  const penalty = result.clear ? 0.15 * result.error : 1.54 - 0.2 * level;
  const z = t < 0 ? 9.28 + distance : curve(t, 1);
  const height = t < 0 ? 0.81 : curve(t, 2) - penalty * (M.smoothstep(t, 0.53, 1.18) - M.smoothstep(t, 1.5, landing));
  const angle = t < 0 ? 0 : curve(t, 3);
  return { t, z, height, angle, tuck, land, result, speed: t < 0 ? speed : 0 };
}

// Endpoints alone determine the circular arc. Solve sinc(theta) for
// half the subtended angle so the shaft bends without changing length.
export function shaft(base: Vector3, grip: Vector3, bend: number) {
  const chord = grip.clone().sub(base),
    length = chord.length();
  const normal = new Vector3(-0.25, chord.z, -chord.y).normalize();
  normal.addScaledVector(chord, -normal.dot(chord) / chord.lengthSq()).normalize();
  const ratio = length / M.lerp(length, Math.max(4.34, length), bend);
  let lo = 0,
    hi = Math.PI;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    if (Math.sin(mid) / mid > ratio) lo = mid;
    else hi = mid;
  }
  return (u: number) => {
    if (lo < 0.001) return base.clone().addScaledVector(chord, u);
    const a = (2 * u - 1) * lo,
      scale = 0.5 / Math.sin(lo);
    return base
      .clone()
      .addScaledVector(chord, 0.5 + Math.sin(a) * scale)
      .addScaledVector(normal, length * scale * (Math.cos(a) - Math.cos(lo)));
  };
}
