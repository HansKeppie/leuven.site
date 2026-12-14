import { landingWeight } from './jump.ts';
import { MathUtils } from 'three';

// The board points along local +Z. Positive bank is a left turn (+X).
// Mix solved poses with identical foot targets so the grip stays planted.
export const stances = {
  board: { flex: 0, drive: 0, carve: 0 },
  coast: { flex: 0.46, drive: 0.16, carve: 0 },
  accelerate: { flex: 0.7, drive: 1, carve: 0 },
  brake: { flex: 0.93, drive: -1, carve: 0 },
  carveLeft: { flex: 0.78, drive: 0, carve: 1 },
  carveRight: { flex: 0.78, drive: 0, carve: -1 },
  compress: { flex: 1.42, drive: 0.04, carve: 0 },
};
export type BoardWeights = Record<keyof typeof stances, number>;
export const boardClips = Object.keys(stances) as (keyof BoardWeights)[];

export function boardMotion() {
  let velocity = 0,
    bank = 0,
    thrust = 0,
    flex = 0,
    lastYaw = 0,
    pitch = 0,
    mounted = false;
  const weights: BoardWeights = {
    board: 1,
    coast: 0,
    accelerate: 0,
    brake: 0,
    carveLeft: 0,
    carveRight: 0,
    compress: 0,
  };
  return {
    weights,
    reset() {
      mounted = false;
    },
    update(dt: number, speed: number, yaw: number, slope: number, still = false, phase?: number) {
      const { clamp, damp } = MathUtils;
      if (!mounted) {
        bank = thrust = flex = 0;
        velocity = 0;
        pitch = slope;
        lastYaw = yaw;
        mounted = true;
      }
      const elapsed = Math.max(0.008, dt);
      const turn = Math.atan2(Math.sin(yaw - lastYaw), Math.cos(yaw - lastYaw)) / elapsed;
      const acceleration = (speed - velocity) / elapsed;
      const change = Math.abs(slope - pitch) / elapsed;
      const load = clamp(acceleration / (acceleration > 0 ? 8 : 16) + 2.4 * slope, -1, 1);
      const bend = clamp(Math.abs(slope) * 2.1 + change * 0.32, 0, 1);
      const lean = still ? 0 : clamp(turn * speed * 0.022, -0.14, 0.14);
      bank = damp(bank, lean, 8, dt);
      thrust = damp(thrust, load, 9, dt);
      flex = damp(flex, bend, bend > flex ? 16 : 6, dt);
      lastYaw = yaw;
      pitch = slope;
      velocity = speed;
      const compression = Math.max(flex * 0.88, landingWeight(phase));
      const carve = (bank / 0.14) * (1 - compression);
      const drive = thrust * (1 - compression - Math.abs(carve));
      const remaining = 1 - compression - Math.abs(carve) - Math.abs(drive);
      weights.compress = compression;
      weights.carveLeft = Math.max(0, carve);
      weights.carveRight = Math.max(0, -carve);
      weights.accelerate = Math.max(0, drive);
      weights.brake = Math.max(0, -drive);
      weights.coast = remaining * clamp(Math.abs(speed) / 8, 0, 1);
      weights.board = remaining - weights.coast;
      return bank;
    },
  };
}
