import * as T from 'three';
import { curve } from './survivorRun.ts';

export const COIN_RELEASE = 0.48;
export const COIN_GESTURE = 1.12;
const up = new T.Vector3(0, 1, 0);

// Metres in the standing player's frame. Carry the coin past the hip,
// then uncurl the wrist as the forearm rises. Neither motion stops at release.
export function coinPose(time: number) {
  const ease = (start: number, end: number) => T.MathUtils.smoothstep(time, start, end);
  const ready = ease(0, 0.143);
  const back = ease(0.117, 0.287);
  const lift = ease(0.309, 0.592);
  const flick = ease(0.401, 0.536);
  const settle = ease(0.637, 1.025);
  const bend = ease(0.226, 0.529) - ease(0.594, 0.994);
  const turn = -0.176 * back + 0.459 * ease(0.273, 0.584) - 0.283 * settle;
  // Hermite tangents in metres per second. Together with the wrist
  // rotation these put the coin on a rising arc at the moment it leaves.
  const wrist = new T.Vector3(
    curve(time, [
      [0, -0.254, 0],
      [0.15, -0.266, -0.21],
      [0.292, -0.365, 0],
      [COIN_RELEASE, -0.232, 0.302],
      [0.631, -0.205, 0],
      [0.97, -0.272, 0],
      [COIN_GESTURE, -0.254, 0],
    ]),
    curve(time, [
      [0, 0.867, 0],
      [0.143, 0.988, 0],
      [0.299, 0.862, 0],
      [COIN_RELEASE, 1.31, 1.55],
      [0.611, 1.438, 0],
      [1, 0.869, -0.21],
      [COIN_GESTURE, 0.867, 0],
    ]),
    curve(time, [
      [0, 0.053, 0],
      [0.143, 0.189, 0],
      [0.289, -0.108, 0],
      [COIN_RELEASE, 0.5295, 2.42],
      [0.603, 0.648, 0],
      [1.026, 0.018, 0],
      [COIN_GESTURE, 0.053, 0],
    ]),
  );
  // In the fitted idle pose the fingers point down and the thumb forwards.
  const roll = 0.58 * ready + 0.82 * ease(0.26, 0.443) - 1.4 * ease(0.59, 1.006);
  const curl =
    0.73 * ready -
    0.677 * back +
    0.858 * ease(0.293, 0.446) +
    1.055 * flick -
    0.436 * ease(0.54, 0.714) -
    1.53 * ease(0.716, 1.004);
  const rotation = new T.Quaternion()
    .setFromEuler(new T.Euler(Math.PI / 2 - curl, 0, roll))
    .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2));
  return {
    wrist,
    rotation,
    balance: new T.Vector3(
      0.267 + 0.093 * (back - settle),
      0.881 + 0.11 * (back - lift) + 0.06 * (lift - settle),
      0.027 + 0.21 * back - 0.298 * lift + 0.088 * settle,
    ),
    turn,
    bend,
    open: ease(COIN_RELEASE, 0.553) - ease(0.68, 0.918),
    weight: ease(0, 0.098) - ease(0.92, COIN_GESTURE),
  };
}

// A point on the cupped index finger. Sampling the same motion for both
// modes gives the exact release even if a frame skips across COIN_RELEASE.
export function coinInHand(time: number, x: number, ground: number, z: number, yaw: number) {
  const { wrist, rotation } = coinPose(Math.min(time, COIN_RELEASE));
  return new T.Vector3(0.047, -0.079, 0.023)
    .applyQuaternion(rotation)
    .add(wrist)
    .applyAxisAngle(up, yaw + Math.PI)
    .add(new T.Vector3(x, ground, z));
}
