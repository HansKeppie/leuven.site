import { MathUtils as M, Vector3, type Object3D } from 'three';

// Mand in arenberg.py is centred vertically on its bottom board.
// Its padded rail is a cylinder of radius .109 m at y=1.051, z=-.994.
export const basketFloor = 0.082,
  basketBase = 0.087;
const stance = 0.542;
export type Balance = { roll: number; pitch: number; compression: number; look: number };

// The envelope and rigging are one assembly. Resolve horizontal inertia
// in basket axes, then let the suspended load settle under the envelope.
export class BasketMotion {
  readonly balance: Balance = { roll: 0, pitch: 0, compression: 0, look: 0 };
  private time = 0;
  private vx = 0;
  private vz = 0;
  private rollSpeed = 0;
  private pitchSpeed = 0;
  private rollAngle = 0;
  private pitchAngle = 0;

  reset() {
    this.vx = this.vz = this.rollSpeed = this.pitchSpeed = this.rollAngle = this.pitchAngle = this.time = 0;
    Object.assign(this.balance, { roll: 0, pitch: 0, compression: 0, look: 0 });
  }

  update(
    dt: number,
    dx: number,
    dz: number,
    heading: number,
    look: number,
    height: number,
    rate: number,
    previousRate: number,
  ) {
    if (dt <= 0) return;
    const vx = dx / dt,
      vz = dz / dt;
    const ax = M.clamp((vx - this.vx) / dt, -5, 5),
      az = M.clamp((vz - this.vz) / dt, -5, 5);
    this.vx = vx;
    this.vz = vz;
    const b = this.balance,
      c = Math.cos(heading),
      s = Math.sin(heading);
    const air = M.smoothstep(height, 0, 2.4);
    this.time += dt;
    const roll = air * (0.012 * Math.sin(1.47 * this.time) - 0.012 * (ax * c - az * s));
    const pitch = air * (0.009 * Math.sin(1.03 * this.time) + 0.012 * (ax * s + az * c));
    const load = M.clamp((rate - previousRate) / dt, -8, 12);
    // Pause and skip can change speed in one frame. Integrate in short
    // steps, with a separate, faster response in the rider's knees.
    const steps = Math.ceil(dt * 120),
      h = dt / steps;
    for (let i = 0; i < steps; i++) {
      this.rollSpeed += h * (6.25 * (roll - this.rollAngle) - 2.1 * this.rollSpeed);
      this.pitchSpeed += h * (6.25 * (pitch - this.pitchAngle) - 2.1 * this.pitchSpeed);
      this.rollAngle += this.rollSpeed * h;
      this.pitchAngle += this.pitchSpeed * h;
    }
    b.roll = air * this.rollAngle;
    b.pitch = air * this.pitchAngle;
    const brace = M.smoothstep(-rate, 0.4, 3) * (1 - M.smoothstep(height, 0.25, 3.8));
    b.compression = M.damp(b.compression, M.clamp(load * 0.005 + 0.052 * brace, -0.018, 0.066), load > 0 ? 14 : 7, dt);
    b.look = M.damp(b.look, M.clamp(Math.atan2(Math.sin(look), Math.cos(look)), -1, 1), 6, dt);
  }
}

export function standInBasket(rider: Object3D, basket: Object3D) {
  rider.position.set(0, basketFloor, -stance).applyQuaternion(basket.quaternion).add(basket.position);
  rider.quaternion.copy(basket.quaternion);
  rider.rotateY(Math.PI);
}

export function basketPose({ pitch, roll, compression, look }: Balance) {
  return {
    hip: new Vector3(roll * 0.51, -0.059 - compression, 0.023 - 0.48 * pitch),
    pitch: 0.11 + pitch * 0.8 + compression,
    twist: 0.15 * look - 0.47 * roll,
    goal(side: number) {
      return {
        hand: new Vector3(0.308 * side, 1.131, 0.382),
        foot: new Vector3(0.166 * side, 0.038, 0.025 + 0.072 * side),
        tilt: 0,
      };
    },
  };
}
