import { MathUtils as M, SphereGeometry } from 'three';
import { streetModel } from './streetModel.ts';
const turn = Math.PI * 2;
export const footHeight = 0.015;

// A loop from the flower towards the path, with a quiet feeding interval.
// Local +Z points towards the observer. Derivatives of the loop determine
// forward direction, turn rate and the bank needed to follow that curve.
export function butterflyPose(time: number, i: number, still = false) {
  const flight = 4.8 + i * 0.153;
  const phase = still ? 1 : Math.min(1, M.euclideanModulo(time + i * 1.94, flight + 2.35) / flight);
  const a = turn * M.smoothstep(phase, 0, 1);
  const rate = (turn * 6 * phase * (1 - phase)) / flight;
  const side = 0.39 + 0.035 * i;
  const depth = 0.56 - 0.018 * i;
  const sway = 0.062 * Math.cos(i * 1.81);
  const u = side * Math.sin(a) + sway * (1 - Math.cos(3 * a));
  const d = depth * (1 - Math.cos(a));
  const du = side * Math.cos(a) + 3 * sway * Math.sin(3 * a),
    dd = depth * Math.sin(a);
  const ddu = -side * Math.sin(a) + 9 * sway * Math.cos(3 * a),
    ddd = depth * Math.cos(a);
  const forward = Math.hypot(du, dd);
  const turnRate = (rate * (dd * ddu - du * ddd)) / (forward * forward);
  const bank = Math.atan2(rate * forward * turnRate, 9.81);
  const lift = Math.sin(phase * Math.PI) ** 1.54;
  const height = lift * (0.977 + 0.121 * Math.sin(3 * a) + 0.043 * Math.sin(5 * a));
  const beat = turn * (23 + i) * phase + 1.72 * Math.sin(a) + 0.92 * Math.sin(3 * a);
  const flying = M.smoothstep(Math.min(phase, 1 - phase), 0, 0.087);
  const yaw = Math.atan2(-du, -dd);
  const pitch =
    flying * (0.35 * Math.cos(Math.PI * phase) + 0.114 * Math.cos(3 * a) + 0.49 * M.smoothstep(phase, 0.72, 0.95));
  const wing = M.lerp(0.46, 0.484 + 0.79 * Math.sin(beat), flying);
  return { u, d, h: footHeight + height - 0.013 * lift * Math.sin(beat), yaw, pitch, bank, wing };
}

export function butterflyBody() {
  const { paint, rod, finish } = streetModel();
  const brown = '#392b29';
  const bead = (x: number, y: number, z: number, r: number, c = brown, length = 1) =>
    paint(new SphereGeometry(r, 10, 7).scale(1, 1, length).translate(x, y, z), c);
  bead(0, 0, 0.014, 0.005, '#604835', 3.3);
  bead(0, 0, -0.004, 0.0065, brown, 1.56);
  bead(0, 0, -0.016, 0.0052);
  for (const s of [-1, 1]) {
    bead(0.004 * s, 0.001, -0.017, 0.0026, '#15141c');
    rod([0, 0.002, -0.016], [s * 0.017, 0.011, -0.038], 0.00052, brown);
    bead(s * 0.017, 0.011, -0.038, 0.0011);
    for (const z of [-0.008, 0, 0.008]) {
      rod([0, 0, z], [0.008 * s, -0.004, z * 1.4], 0.00077, brown);
      rod([0.008 * s, -0.004, z * 1.4], [0.012 * s, -footHeight, z * 1.5], 0.00064, brown);
    }
  }
  return finish();
}
