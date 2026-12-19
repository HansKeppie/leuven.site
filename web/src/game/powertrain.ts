import { MathUtils as M } from 'three';
import type { GameInput } from '../../../shared/game.ts';
import type { Footing } from '../../../shared/streetGround.ts';

export type Motor = 'street' | 'mx';
export type Engine = Motor | 'car' | 'van';
export type RoadInput = GameInput & { surface?: Footing; rain?: number; brake?: boolean };
const profiles = {
  car: { top: 27, accel: 6.25, stop: 14, grip: 0.62, steer: 0.569, ratio: [9, 15, 21, 28, 37] },
  van: { top: 21, accel: 4.7, stop: 11, grip: 0.59, steer: 0.557, ratio: [7, 12, 17, 23, 30] },
  street: { top: 34, accel: 9.5, stop: 16, grip: 0.54, steer: 0.57, ratio: [11, 18, 24, 31, 38, 45] },
  mx: { top: 23, accel: 8.6, stop: 13, grip: 0.98, steer: 0.68, ratio: [8, 13, 18, 24, 33] },
};
// Drive and coast use the same hysteretic gearbox. All speeds are m/s.
// Called in short substeps shared with the wheel and obstacle sweeps.
export class Powertrain {
  gear = 1;
  revs = 0.12;
  load = 0;
  boost = 1;
  boosting = false;
  shift = 0;
  turn = 0;
  slip = 0;
  skid = 0;
  impact = 0;
  braking = false;
  constructor(readonly kind: Engine) {}
  step(speed: number, input: RoadInput, dt: number, brake = false, slope = 0, parking = false) {
    const cfg = profiles[this.kind],
      v = Math.abs(speed);
    const two = this.kind === 'mx' || this.kind === 'street';
    const rough = input.surface === 'grass' || input.surface === 'path';
    const grip = (rough ? cfg.grip : 1) * (1 - 0.18 * (input.rain ?? 0));
    const throttle = input.forward;
    this.braking = brake || !!input.brake || throttle * speed < 0 || (two && throttle < 0);
    const pushing = throttle > 0.45 && !this.braking;
    this.boosting = pushing && input.sprint && this.boost > 0 && (!rough || this.kind === 'mx');
    this.boost = M.clamp(this.boost + dt * (this.boosting ? -0.32 : input.sprint && pushing ? 0 : 0.18), 0, 1);
    this.load = M.damp(this.load, this.braking ? 0 : Math.abs(throttle), 9, dt);
    this.shift = Math.max(0, this.shift - dt);
    const old = this.gear;
    if (speed < -0.05) this.gear = -1;
    else if (this.gear < 1 || v < 0.5) this.gear = 1;
    else if (!this.shift) {
      if (this.gear < cfg.ratio.length && v > cfg.ratio[this.gear - 1] * 0.94) this.gear++;
      else if (this.gear > 1 && v < cfg.ratio[this.gear - 2] * 0.69) this.gear--;
    }
    if (old !== this.gear) this.shift = two ? 0.113 : 0.177;
    const redline = this.gear < 0 ? 8 : cfg.ratio[this.gear - 1];
    this.revs = M.damp(
      this.revs,
      Math.min(1, 0.11 + (0.83 * v) / redline + 0.083 * this.load),
      this.shift ? 24 : 12,
      dt,
    );
    const steer = -input.strafe;
    const slide = !two && !!input.brake && v > 6 && Math.abs(steer) > 0.24;
    const drift = slide ? steer * 0.29 : 0;
    this.slip = M.damp(this.slip, drift, slide ? 6 : 4, dt);
    // Limit lateral acceleration at speed but keep full lock for parking.
    const limit = cfg.steer / (1 + Math.pow(Math.max(0, v - (two ? 1.8 : 5)) / (two ? 5.8 : 6.7), 1.61));
    this.turn = M.damp(
      this.turn,
      steer * limit * (0.6 + 0.4 * grip) * (slide ? 1.31 : 1),
      steer ? (two ? 12 : this.kind === 'van' ? 5 : 9) : 14,
      dt,
    );
    this.skid = M.damp(
      this.skid,
      M.smoothstep(v, 3, 13) *
        Math.min(1, (this.braking ? 0.64 : 0) + Math.abs(this.slip) * 2.1 + Math.abs(steer) * (0.95 - grip * 0.72)),
      10,
      dt,
    );
    this.impact = Math.max(0, this.impact - 3.7 * dt);
    const top = cfg.top * (this.boosting ? 1.29 : 1) * (rough ? cfg.grip : 1);
    const reverse = parking ? 2 : 5.5;
    const target = brake || input.brake ? 0 : Math.max(two ? 0 : -reverse, throttle * (throttle < 0 ? reverse : top));
    const pull =
      cfg.accel *
      grip *
      (this.boosting ? 1.53 : 1) *
      (this.shift > 0.055 ? 0.46 : 1) *
      (1 - 0.54 * Math.min(1, (v / top) ** 2));
    const rate = this.braking
      ? cfg.stop * (slide ? 0.6 : 1) * (0.5 + 0.5 * grip)
      : !target
        ? 1.28 + 0.004 * v * v + (rough ? 1.15 : 0)
        : Math.abs(target) < v
          ? 4.7
          : pull;
    const next = speed + M.clamp(target - speed, -rate * dt, rate * dt);
    if (!next || this.braking) return next;
    return Math.max(two ? 0 : -5.5, next - M.clamp(6 * slope, -2, 2) * dt);
  }
  hit(speed: number) {
    if (Math.abs(speed) > 1) this.impact = Math.max(this.impact, Math.min(1, Math.abs(speed) / 15));
    this.slip = 0;
  }
}
