import { MathUtils as M, Vector3 } from 'three';

// Signed speed is positive along the vehicle. Integrate the upper body's
// inertial response separately from the seat, which is fixed to the chassis.
export class RideMotion {
  private speed = 0;
  private rate = 0;
  lean = 0;
  reset(speed = 0) {
    this.speed = speed;
    this.rate = this.lean = 0;
  }
  update(speed: number, dt: number) {
    if (dt <= 0) return;
    const target = M.clamp((this.speed - speed) / dt, -3, 3) * 0.035;
    this.speed = speed;
    const steps = Math.ceil(dt * 120),
      h = dt / steps;
    for (let i = 0; i < steps; i++) {
      this.rate += (75 * (target - this.lean) - 12 * this.rate) * h;
      this.lean += this.rate * h;
    }
  }
}

export type Seated = { kind: 'passenger'; seat: 'bus' | 'rail' | 'cab' | 'wheel'; size: number; lean: number; weight?: number };
export function seatedPose({ size, lean, seat }: Seated) {
  const rail = seat === 'rail',
    cab = seat === 'cab';
  // Cushion tops above the local floor in perrons.py, kerstmarkt.py and stadsbus.py.
  const height = rail ? 0.5075 : seat === 'wheel' ? 0.467 : 0.4515;
  const depth = rail ? 0.016 : 0.082;
  // Shorter riders reach with the ball of the foot. The two sole
  // supports exchange contact as the heel rises.
  const tilt = Math.max(0, (height - 0.414 * size) / (0.216 * size));
  const ankle =
    (Math.max(0.037 * Math.cos(tilt) + 0.214 * Math.sin(tilt), 0.031 * Math.cos(tilt) + 0.245 * Math.sin(tilt)) *
      size) /
    1.019;
  return {
    hip: new Vector3(0, height + (0.094 - 0.77432) * size, depth + 0.01398 * size),
    pitch: (cab ? 0.132 : 0.104) + lean,
    twist: 0,
    goal(side: number) {
      // The cab has a pair of grips on the console. The other riders
      // rest both hands on their thighs, with the forearms free to flex.
      const palm = rail ? (side > 0 ? 0.19 : 0.2) : side > 0 ? 0.188 : 0.203;
      const hand = cab
        ? new Vector3(0.21 * side, side > 0 ? 0.755 : 0.787, 0.332)
        : new Vector3(0.129 * size * side, height + palm * size, depth + 0.17 * size);
      return {
        hand,
        foot: new Vector3(
          0.123 * size * side,
          ankle,
          depth + (rail ? 0.37 - 0.012 * side : 0.284 - 0.023 * side) * size,
        ),
        tilt,
      };
    },
  };
}
