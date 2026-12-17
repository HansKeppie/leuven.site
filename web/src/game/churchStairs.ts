import { MathUtils } from 'three';
import type { Point } from '../../../shared/game.ts';
import { church, churchLocal, churchPoint } from '../../../shared/sintMichiel.ts';

// The eight 515 mm stone caps in sint_michiel.py overlap. Centre each
// shoe on the exposed part of its tread, just beyond the nosing above.
const run = 0.437;
const first = 2.424 + (0.515 - run) / 2;
const { smoothstep, clamp, lerp, euclideanModulo } = MathUtils;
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
  return treadFoot(d, side, stopped, first, run, (i) => top(i, ground));
}

export function treadFoot(
  d: number,
  side: number,
  stopped: number,
  first: number,
  run: number,
  surface: (index: number) => number,
) {
  // Distance drives both feet, so reversing unwinds exactly the same arc.
  const q = (d - first) / run;
  const phase = euclideanModulo(q - side, 2);
  const i = Math.round(q - phase);
  const swing = clamp(phase - 0.5, 0, 1);
  const t = lerp(swing, Math.round(2 * swing) / 2, smoothstep(stopped, 0, 0.62));
  // Carry the trailing toe over each nosing before dropping onto the
  // next tread. At rest the free leg settles onto the nearest cap.
  const along = 2 * smoothstep(t, 0.16, 0.84);
  const height = lerp(surface(i), surface(i + 1), smoothstep(t, 0.481, 0.64 - 0.14 * stopped));
  return {
    d: first + (i + along) * run,
    y: lerp(height, surface(i + 2), smoothstep(t, 0.78, 1)) + 0.085 * Math.sin(Math.PI * t) ** 2 * (1 - stopped),
  };
}

export interface StairFrame {
  weight: number;
  feet: { x: number; y: number; z: number }[];
  camera: number;
}

interface Flight {
  yaw: number;
  local(p: Point): { u: number; d: number };
  point(u: number, d: number): Point;
  weight(u: number, d: number): number;
  foot(d: number, side: number, ground: number, stopped: number, level: number): { d: number; y: number };
}

const churchFlight: Flight = {
  yaw: church.yaw,
  local: churchLocal,
  point: churchPoint,
  weight: (u, d) => d < 1.7 ? 0 : smoothstep(4.85 - Math.abs(u), 0, 0.4) * (1 - smoothstep(d, 6, 6.7)),
  foot: stepFoot,
};

export function stairMotion(terrain?: (x: number, z: number) => number, flight = churchFlight) {
  let rest = 0, previous = 0;
  let eye: number | undefined;
  return function update(
    p: Point,
    facing: number,
    active: boolean,
    dt: number,
    speed: number,
    ground: number,
    level: number,
    landing = level,
  ): StairFrame | undefined {
    if (!active && eye === undefined) return;
    const { u, d } = flight.local(p);
    const weight = active ? flight.weight(u, d) : 0;
    if (!weight) {
      eye = undefined;
      rest = 0;
      return;
    }
    if (eye === undefined || Math.abs(eye - level) > 0.6) {
      eye = previous = level;
      rest = speed < 0.1 ? 1 : 0;
    }
    if (dt) rest = clamp(rest + (speed < 0.1 ? dt * 5 : -dt * 10), 0, 1);
    // Integrate a moving target across the interval. On a long frame the
    // walker gains height continuously between the two known positions.
    if (dt > 0) {
      const rate = 18 * dt;
      const travel = level - previous;
      eye = level + (eye - previous) * Math.exp(-rate) + travel * Math.expm1(-rate) / rate;
      previous = level;
    }
    const angle = facing - flight.yaw;
    const feet = [0, 1].map((side) => {
      const step = flight.foot(d + (side ? 0.112 : -0.112) * Math.sin(angle), side, ground, smoothstep(rest, 0, 1), landing);
      const lateral = (side ? 0.118 : -0.118) * Math.cos(angle);
      const point = flight.point(u + lateral, step.d);
      // At the last riser the pavement may cover part of the stone.
      // Test both ends of this shoe, independently of the player's centre.
      if (terrain && step.y < ground + 0.06) {
        const dx = 0.184 * Math.sin(facing), dz = 0.184 * Math.cos(facing);
        step.y = Math.max(step.y, terrain(point.x - dx, point.z - dz), terrain(point.x + dx, point.z + dz));
      }
      // The centre of the trainer is 10 cm ahead of the ankle.
      return { x: point.x + 0.1 * Math.sin(facing), y: step.y, z: point.z + 0.1 * Math.cos(facing) };
    });
    return { weight, feet, camera: (eye - level) * weight };
  };
}
