import { poseInterval, type Pose } from '../../../shared/presence.ts';

const interval = poseInterval / 1000;
// The two 10 Hz clocks can miss each other once. Hold one broadcast
// interval plus a render frame so a late update does not stop the legs.
const reserve = interval + 0.02;
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const turn = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

// Replay short segments at the sender's cadence. A little spare time absorbs
// jitter without accelerating to every new snapshot or predicting through walls.
export function remoteMotion(start: Pose) {
  let from = start,
    latest = start,
    elapsed = 0,
    remaining = 0,
    rate = 1;
  const queue: { to: Pose; duration: number }[] = [];
  const pose = { ...start };
  const frame = { pose, travel: 0, stride: 0, warped: false };
  return (next: Pose, dt: number) => {
    const x = pose.x,
      z = pose.z,
      yaw = pose.yaw;
    frame.warped = false;
    // A snapshot also includes unchanged players. Don't restart their segments.
    if (next !== latest) {
      const prev = latest;
      latest = next;
      const gap = Math.hypot(next.x - prev.x, next.y - prev.y, next.z - prev.z);
      if (
        gap ||
        next.yaw !== prev.yaw ||
        next.mode !== prev.mode ||
        next.speed !== prev.speed ||
        next.jacket !== prev.jacket ||
        next.jump !== prev.jump ||
        next.wing?.some((value, i) => value !== prev.wing?.[i]) ||
        (!next.wing && !!prev.wing) ||
        next.bike?.some((value, i) => value !== prev.bike?.[i]) ||
        (!next.bike && !!prev.bike)
      ) {
        const delta = next.tick !== undefined && prev.tick !== undefined ? (next.tick - prev.tick) / 1000 : interval;
        const duration = delta >= 0.03 && delta <= 0.32 ? delta : interval;
        const maxStep = Math.max(2, Math.max(Math.abs(prev.speed), Math.abs(next.speed)) * duration * 1.6 + 0.5);
        if (gap > Math.min(8, maxStep) || remaining > 0.4 || queue.length >= 6) {
          queue.length = 0;
          elapsed = remaining = 0;
          from = next;
          frame.warped = true;
        } else {
          if (!queue.length) {
            elapsed = -reserve;
            remaining = -elapsed;
          }
          queue.push({ to: next, duration });
          remaining += duration;
          rate = clamp(1 + (remaining - reserve - interval) * 1.4, 0.9, 1.25);
        }
      }
    }
    const step = Math.min(remaining, dt * rate);
    elapsed += step;
    remaining -= step;
    while (queue.length && elapsed >= queue[0].duration - 1e-8) {
      const segment = queue.shift()!;
      elapsed -= segment.duration;
      from = segment.to;
    }
    if (!queue.length) {
      Object.assign(pose, from);
      pose.bike = from.bike;
      pose.jump = from.jump;
      pose.wing = from.wing;
      elapsed = remaining = 0;
    } else {
      const { to, duration } = queue[0];
      const u = Math.max(0, elapsed / duration);
      pose.x = from.x + (to.x - from.x) * u;
      pose.y = from.y + (to.y - from.y) * u;
      pose.z = from.z + (to.z - from.z) * u;
      pose.yaw = from.yaw + turn(to.yaw - from.yaw) * u;
      pose.speed = from.speed + (to.speed - from.speed) * u;
      pose.mode = u < 0.5 ? from.mode : to.mode;
      pose.jacket = to.jacket;
      // Blend into takeoff and out of recovery, but never play a landing
      // backwards if the player jumps again on the first frame of contact.
      const begin = from.jump ?? 0,
        end = to.jump ?? 1.48;
      if (from.mode !== to.mode || end < begin) pose.jump = u < 0.5 ? from.jump : to.jump;
      else if (from.jump === undefined && to.jump === undefined) pose.jump = undefined;
      else pose.jump = begin + (end - begin) * u;
      const wing = from.wing,
        target = to.wing;
      pose.wing =
        wing && target ? (wing.map((v, i) => v + (target[i] - v) * u) as Pose['wing']) : u < 0.5 ? wing : target;
      const a = from.bike,
        b = to.bike;
      pose.bike =
        a && b
          ? [a[0] + turn(b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u]
          : u < 0.5
            ? a
            : b;
    }
    const bearing = yaw + turn(pose.yaw - yaw) / 2;
    frame.travel = frame.warped ? 0 : (x - pose.x) * Math.sin(bearing) + (z - pose.z) * Math.cos(bearing);
    frame.stride = frame.warped || dt <= 0 ? 0 : Math.min(8, Math.hypot(x - pose.x, z - pose.z) / dt);
    return frame;
  };
}
