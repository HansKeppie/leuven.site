import { MathUtils } from 'three';
import type { Point } from '../../../shared/game.ts';
import { church, churchLocal, churchPoint } from '../../../shared/sintMichiel.ts';

// The eight 515 mm stone caps in sint_michiel.py overlap. Centre each
// shoe on the exposed part of its tread, just beyond the nosing above.
const run = 0.437;
const first = 2.424 + (0.515 - run) / 2;
const { smoothstep, clamp, lerp, euclideanModulo } = MathUtils;
const centre = (index: number) => first + index * run;
const top = (index: number, ground: number) =>
  index < 0 ? church.y + 0.001 : index > 7 ? ground : Math.max(ground, church.y - 0.001 - 0.176 * (index + 1));

export function stepPace(p: Point, sprint: boolean) {
  const { u, d } = churchLocal(p);
  if (d < 1.7 || d > 6.7 || Math.abs(u) > 4.85) return 1;
  const blend = smoothstep(d, 1.7, 2.05) * (1 - smoothstep(d, 5.65, 6.7));
  // Keep the cadence near three treads per second walking, five running.
  return lerp(1, ((sprint ? 5 : 3) * run) / (sprint ? 6.8 : 2.45), blend);
}

export function stepFoot(d: number, side: number, ground: number, stopped: number) {
  // Distance drives both feet, so reversing unwinds exactly the same arc.
  const q = (d - first) / run;
  const phase = euclideanModulo(q - side, 2);
  const i = Math.round(q - phase);
  const swing = clamp(phase - 0.5, 0, 1);
  const t = lerp(swing, Math.round(2 * swing) / 2, smoothstep(stopped, 0, 0.62));
  // Carry the trailing toe over each nosing before dropping onto the
  // next tread. At rest the free leg settles onto the nearest cap.
  const along = 2 * smoothstep(t, 0.16, 0.84);
  const height = lerp(top(i, ground), top(i + 1, ground), smoothstep(t, 0.481, 0.64 - 0.14 * stopped));
  return {
    d: centre(i + along),
    y: lerp(height, top(i + 2, ground), smoothstep(t, 0.78, 1)) + 0.085 * Math.sin(Math.PI * t) ** 2 * (1 - stopped),
  };
}

export interface StairFrame {
  weight: number;
  feet: { x: number; y: number; z: number }[];
  camera: number;
}

export function stairMotion() {
  let rest = 0;
  let eye: number | undefined;
  return function update(
    p: Point,
    facing: number,
    active: boolean,
    dt: number,
    speed: number,
    ground: number,
    level: number,
  ): StairFrame | undefined {
    const { u, d } = churchLocal(p);
    if (!active || Math.abs(u) > 4.85 || d < 1.7 || d > 6.7) {
      eye = undefined;
      rest = 0;
      return;
    }
    const weight = smoothstep(4.85 - Math.abs(u), 0, 0.4) * (1 - smoothstep(d, 6, 6.7));
    if (eye === undefined || Math.abs(eye - level) > 0.6) {
      eye = level;
      rest = speed < 0.1 ? 1 : 0;
    }
    if (dt) rest = clamp(rest + (speed < 0.1 ? dt * 5 : -dt * 10), 0, 1);
    eye = MathUtils.damp(eye, level, 18, dt);
    const angle = facing - church.yaw;
    const feet = [0, 1].map((side) => {
      const step = stepFoot(d + (side ? 0.112 : -0.112) * Math.sin(angle), side, ground, smoothstep(rest, 0, 1));
      const lateral = (side ? 0.118 : -0.118) * Math.cos(angle);
      const point = churchPoint(u + lateral, step.d);
      // The centre of the trainer is 10 cm ahead of the ankle.
      return { x: point.x + 0.1 * Math.sin(facing), y: step.y, z: point.z + 0.1 * Math.cos(facing) };
    });
    return { weight, feet, camera: (eye - level) * weight };
  };
}
