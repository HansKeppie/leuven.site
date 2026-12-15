import { MathUtils, Vector3 } from 'three';
import { launch, balconyY } from '../../../shared/bibliotheek.ts';
import type { Point } from '../../../shared/game.ts';
import { quay, waterline } from '../../../shared/vaartkom.ts';
const { smoothstep, clamp, lerp } = MathUtils;

// Stop in the open part of the square, before the kiosk on the north edge.
export const zipFinish = { x: 416.8375, z: 102.4125 };
export const zipHeading = Math.atan2(launch.x - zipFinish.x, launch.z - zipFinish.z);
const forward = { x: -Math.sin(zipHeading), z: -Math.cos(zipHeading) };
// Hook on at the lip of the wooden deck so the shoes clear the last plank.
export const zipStart = { x: launch.x + forward.x * 1.03, z: launch.z + forward.z * 1.03 };
const acceleration = 5.7,
  brake = 11,
  fast = 19;
const rampTime = fast / acceleration,
  brakeTime = fast / brake;
const rampLength = (fast * rampTime) / 2,
  brakeLength = (fast * brakeTime) / 2;
// Damped response of the hanging seat to the start, cruise and brake.
// Recover the same motion for an observer from the position on the cable.
function step(time: number) {
  if (time <= 0) return 0;
  return 1 - Math.exp(-time * 2.7) * (Math.cos(time * 4.8) + (2.7 / 4.8) * Math.sin(time * 4.8));
}

export const cableY = 2.35;
export const cableHeight = (start: number, end: number, t: number, sag = 6.4) =>
  lerp(start, end, t) - 4 * sag * t * (1 - t);

function path(startPoint: Point, finish: Point, height: number, sag: number) {
  const heading = Math.atan2(startPoint.x - finish.x, startPoint.z - finish.z);
  const forward = { x: -Math.sin(heading), z: -Math.cos(heading) };
  const span = Math.hypot(startPoint.x - finish.x, startPoint.z - finish.z);
  const brakeAt = rampTime + (span - rampLength - brakeLength) / fast;
  const duration = brakeAt + brakeTime;
  function zipProgress(time: number) {
    const t = clamp(time, 0, duration);
    const distance =
      t < rampTime
        ? 0.5 * acceleration * t * t
        : t < brakeAt
          ? rampLength + fast * (t - rampTime)
          : span - 0.5 * brake * (duration - t) ** 2;
    return distance / span;
  }
  function cablePoint(t: number, endY: number): [number, number, number] {
    return [
      lerp(startPoint.x, finish.x, t),
      cableHeight(height, endY, t, sag) + cableY,
      lerp(startPoint.z, finish.z, t),
    ];
  }

  function zipMotion(x: number, z: number, endY: number) {
    const d = clamp((x - startPoint.x) * forward.x + (z - startPoint.z) * forward.z, 0, span);
    const time =
      d < rampLength
        ? Math.sqrt((2 * d) / acceleration)
        : d < span - brakeLength
          ? rampTime + (d - rampLength) / fast
          : duration - Math.sqrt((2 * (span - d)) / brake);
    const left = duration - time;
    const swing =
      (0.195 * (step(time) - step(time - rampTime)) - 0.245 * step(time - brakeAt)) * smoothstep(left, 0, 1.16);
    const tuck = smoothstep(time, 0, 0.33) * smoothstep(left, 0.04, 0.96);
    const pitch = smoothstep(time, 0, 0.7) * smoothstep(left, 0, 1.12);
    const start = (endY - height - 4 * sag) / span,
      slope = start + (8 * sag * d) / (span * span);
    // Arc length of the parabolic cable. The wheel rolls on the inclined
    // wire, so horizontal travel alone would make its tread slide.
    const arc = (m: number) => m * Math.hypot(1, m) + Math.asinh(m);
    const travel = ((arc(slope) - arc(start)) * span * span) / (16 * sag);
    return { progress: d / span, swing, tuck, pitch, slope: -Math.atan(slope), travel };
  }

  return {
    start: startPoint,
    finish,
    height,
    heading,
    duration,
    progress: zipProgress,
    point: cablePoint,
    motion: zipMotion,
  };
}
export const libraryZip = path(zipStart, zipFinish, balconyY, 6.4);
export const { duration: zipDuration, progress: zipProgress, point: cablePoint, motion: zipMotion } = libraryZip;
// The final descent is above the west quay, beyond the lookout.
export const basinZip = path(quay(92, 37), quay(-50, 9.6), waterline + 59, 2.4);
// The two routes are over 900 m apart. Peer poses already supply the position.
export const cableAt = (z: number) =>
  Math.abs(z - basinZip.start.z) < Math.abs(z - libraryZip.start.z) ? basinZip : libraryZip;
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
