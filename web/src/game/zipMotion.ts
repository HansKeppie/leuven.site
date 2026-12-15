import { MathUtils, Vector3 } from 'three';
import { launch, balconyY } from '../../../shared/bibliotheek.ts';
const { smoothstep, clamp, lerp } = MathUtils;

// Stop in the open part of the square, before the kiosk on the north edge.
export const zipFinish = { x: 416.8375, z: 102.4125 };
export const zipHeading = Math.atan2(launch.x - zipFinish.x, launch.z - zipFinish.z);
const forward = { x: -Math.sin(zipHeading), z: -Math.cos(zipHeading) };
// Hook on at the lip of the wooden deck so the shoes clear the last plank.
export const zipStart = { x: launch.x + forward.x * 1.03, z: launch.z + forward.z * 1.03 };
const span = Math.hypot(zipStart.x - zipFinish.x, zipStart.z - zipFinish.z);
const acceleration = 5.7,
  brake = 11,
  fast = 19;
const rampTime = fast / acceleration,
  brakeTime = fast / brake;
const rampLength = (fast * rampTime) / 2,
  brakeLength = (fast * brakeTime) / 2;
const brakeAt = rampTime + (span - rampLength - brakeLength) / fast;
export const zipDuration = brakeAt + brakeTime;
export const cableHeight = (start: number, end: number, t: number) => lerp(start, end, t) - 6.4 * 4 * t * (1 - t);
export const cableY = 2.35;

export function zipProgress(time: number) {
  const t = clamp(time, 0, zipDuration);
  const distance =
    t < rampTime
      ? 0.5 * acceleration * t * t
      : t < brakeAt
        ? rampLength + fast * (t - rampTime)
        : span - 0.5 * brake * (zipDuration - t) ** 2;
  return distance / span;
}
export function cablePoint(t: number, endY: number): [number, number, number] {
  return [lerp(zipStart.x, zipFinish.x, t), cableHeight(balconyY, endY, t) + cableY, lerp(zipStart.z, zipFinish.z, t)];
}

// Damped response of the hanging seat to the start, cruise and brake.
// Recover the same motion for an observer from the position on the cable.
function step(time: number) {
  if (time <= 0) return 0;
  return 1 - Math.exp(-time * 2.7) * (Math.cos(time * 4.8) + (2.7 / 4.8) * Math.sin(time * 4.8));
}
export function zipMotion(x: number, z: number, endY: number) {
  const d = clamp((x - zipStart.x) * forward.x + (z - zipStart.z) * forward.z, 0, span);
  const time =
    d < rampLength
      ? Math.sqrt((2 * d) / acceleration)
      : d < span - brakeLength
        ? rampTime + (d - rampLength) / fast
        : zipDuration - Math.sqrt((2 * (span - d)) / brake);
  const left = zipDuration - time;
  const swing =
    (0.195 * (step(time) - step(time - rampTime)) - 0.245 * step(time - brakeAt)) * smoothstep(left, 0, 1.16);
  const tuck = smoothstep(time, 0, 0.33) * smoothstep(left, 0.04, 0.96);
  const pitch = smoothstep(time, 0, 0.7) * smoothstep(left, 0, 1.12);
  const start = (endY - balconyY - 25.6) / span,
    slope = start + (51.2 * d) / (span * span);
  // Arc length of the parabolic cable. The wheel rolls on the inclined
  // wire, so horizontal travel alone would make its tread slide.
  const arc = (m: number) => m * Math.hypot(1, m) + Math.asinh(m);
  const travel = ((arc(slope) - arc(start)) * span * span) / 102.4;
  return { progress: d / span, swing, tuck, pitch, slope: -Math.atan(slope), travel };
}
export type ZipMotion = ReturnType<typeof zipMotion>;
export const zipGrip = (side: number) => new Vector3(0.311 * side, 1.86, 0.173);
export function hangingPose({ swing, tuck, pitch }: ZipMotion) {
  return {
    hip: new Vector3(0, -0.021 * tuck, -0.015 * tuck),
    pitch: -0.115 * pitch - 0.18 * swing,
    twist: 0.035 * swing,
    goal(side: number) {
      return {
        hand: zipGrip(side),
        foot: new Vector3(
          side * 0.137,
          0.038 + tuck * (0.436 - 0.21 * swing + 0.024 * side),
          0.019 + tuck * (0.413 - 0.31 * swing + 0.07 * side),
        ),
        tilt: tuck * (0.32 - 0.33 * swing + 0.047 * side),
      };
    },
  };
}
