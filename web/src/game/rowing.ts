import { Euler, MathUtils, Vector3 } from 'three';
import type { Cruise } from './boating.ts';

const { smoothstep, lerp } = MathUtils;
export const stations = [-0.87, 0.87];
export const beat = 2.2;
const pivot = 2 * beat;
const reach = 3.64; // Covers both the bow and the outer blade at the catch.

// The seats travel together. The blades square before the catch, drive
// underwater and feather for recovery. Back water on one side to pivot.
export function stroke(phase: number, turn: number) {
  const progress = smoothstep(phase, 0.035, 0.444) - smoothstep(phase, 0.535, 0.982);
  const wet = smoothstep(phase, 0.01, 0.093) - smoothstep(phase, 0.393, 0.52);
  const feather = smoothstep(phase, 0.433, 0.562) - smoothstep(phase, 0.82, 0.97);
  // A pivot uses a shorter slide and forward lean to keep the outside
  // handle within reach as the arms move in opposite directions.
  const slide = lerp(-0.415, -0.154, turn) * (smoothstep(phase, 0.028, 0.347) - smoothstep(phase, 0.593, 0.989));
  const oars = [1, -1].map((side) => {
    const gate = new Vector3(0.744 * side, 0.475, 0.105);
    const sweep = lerp(0.665, -0.495, progress) * (side === 1 ? 1 : 1 - 1.73 * turn);
    const rotation = new Euler(
      feather * Math.PI * 0.49,
      side > 0 ? sweep : Math.PI - sweep,
      -0.086 - 0.181 * wet,
      'YZX',
    );
    const onShaft = (x: number) => new Vector3(x, 0, 0).applyEuler(rotation).add(gate);
    return { gate, rotation, grip: onShaft(-0.608), blade: onShaft(1.896) };
  });
  const pose = {
    kind: 'scull' as const,
    hip: new Vector3(0, -0.386, slide),
    pitch: lerp(0.345, lerp(-0.15, 0.234, turn), progress),
    twist: 0.086 * turn,
    goal(sign: number) {
      return { hand: oars[sign > 0 ? 0 : 1].grip.clone(), foot: new Vector3(0.11 * sign, 0.164, 0.292), tilt: 0.025 };
    },
  };
  return { oars, slide, pose };
}

export class Practice {
  u = 28;
  d = 19.12;
  heading = 0;
  phase = 0;
  speed = 0;
  turn = 0;
  private swing = 0;
  private direction = 1;
  blocks(u: number, d: number, margin: number) {
    return (u - this.u) ** 2 + (d - this.d) ** 2 < (reach + 1.13 + margin) ** 2;
  }
  // Reserve enough room for a cruiser to pivot and come alongside.
  crossing(u: number) {
    return Math.abs(this.u - u) < 10.3;
  }
  private clear(u: number, boat?: Cruise) {
    if (!boat || Math.abs(boat.u - u) > 13) return true;
    const large = !!boat.vessel?.style;
    if (large && boat.transfer && (!boat.transfer.boarding || boat.transfer.time > boat.transfer.aboard)) {
      if (Math.abs(boat.transfer.destination.approach.u - u) < 10.3) return false;
    }
    const half = large ? 3.87 : 1.52;
    const margin = large ? 0.87 : boat.lesson ? 0.43 : 0;
    const c = Math.cos(boat.heading),
      s = Math.sin(boat.heading);
    const along = MathUtils.clamp((u - boat.u) * c + (this.d - boat.d) * s, -half, half);
    return (boat.u + c * along - u) ** 2 + (boat.d + s * along - this.d) ** 2 >= (reach + 1.13 + margin) ** 2;
  }
  update(dt: number, boat?: Cruise) {
    const n = Math.ceil(dt * 60);
    for (let i = 0; i < n; i++) {
      const h = dt / n;
      this.phase = (this.phase + h / beat) % 1;
      if (this.swing > 0) {
        this.speed = 0;
        this.swing += h;
        this.heading =
          Math.PI * (this.direction === 1 ? smoothstep(this.swing, 0, pivot) : 1 - smoothstep(this.swing, 0, pivot));
        this.turn = smoothstep(this.swing, 0, 0.62) - smoothstep(this.swing, pivot - 0.62, pivot);
        if (this.swing >= pivot) {
          this.swing = 0;
          this.direction *= -1;
        }
      } else {
        const run = this.direction === 1 ? 44 - this.u : this.u - 18.5;
        this.speed = (2.51 + 0.39 * Math.sin(this.phase * Math.PI * 2)) * (0.21 + 0.79 * smoothstep(run, 0, 2.52));
        const u = this.u + this.direction * this.speed * h;
        if (run < 0.045 || !this.clear(u, boat)) {
          this.swing = h;
          this.speed = 0;
        } else this.u = u;
      }
    }
  }
}
