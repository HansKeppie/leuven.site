import { halfTrack, tyreRadius } from './livingVehicles.ts';
import { poseInterval, type Pose } from '../../../shared/presence.ts';

const interval = poseInterval / 1000;
// The two 10 Hz clocks can miss each other once. Hold one broadcast
// interval plus a render frame so a late update does not stop the legs.
const reserve = interval + 0.02;
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const turn = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

type Segment = { to: Pose; duration: number; exitRate?: number; roll?: number };

// The driver reports the rear left wheel modulo one turn. Project the
// centre displacement onto the halfway heading and convert the chord to
// an arc. The inside rear tyre travels half a track less per radian.
// Use this estimate only to choose the whole turns, so both endpoints
// still match the sender even on slopes or during a skid.
function wheelTravel(a: Pose['vehicle'], b: Pose['vehicle']) {
  if (
    !a ||
    !b ||
    a.key !== b.key ||
    a.slot !== b.slot ||
    a.phase !== 'ride' ||
    b.phase !== 'ride' ||
    !a.key.startsWith('driving:')
  )
    return;
  const yaw = turn(b.yaw - a.yaw);
  const mid = a.yaw + yaw / 2;
  const chord = (b.x - a.x) * Math.cos(mid) - (b.z - a.z) * Math.sin(mid);
  const arc = Math.abs(yaw) < 0.001 ? chord : (chord * yaw) / (2 * Math.sin(yaw / 2));
  const estimate = -(arc - halfTrack * yaw) / tyreRadius;
  const spin = b.wheel - a.wheel;
  const tau = 2 * Math.PI;
  return spin + tau * Math.round((estimate - spin) / tau);
}

// Use the two known steering speeds at a packet boundary. Their harmonic
// mean stays within twice the slower speed. At a reversal, stop or gap,
// ease to rest without predicting the position of the next tyre.
function steeringRate(a: Pose, segment: Segment, next?: Segment) {
  const l = a.vehicle,
    m = segment.to.vehicle,
    r = next?.to.vehicle;
  if (
    !l ||
    !m ||
    !r ||
    !next ||
    !m.key.startsWith('driving:') ||
    l.phase !== 'ride' ||
    m.phase !== 'ride' ||
    r.phase !== 'ride' ||
    l.key !== m.key ||
    m.key !== r.key ||
    l.slot !== m.slot ||
    m.slot !== r.slot ||
    !segment.to.speed
  )
    return 0;
  const before = (m.steer - l.steer) / segment.duration;
  const after = (r.steer - m.steer) / next.duration;
  return before * after > 0 ? (2 * before * after) / (before + after) : 0;
}

function blendVehicle(
  a: Pose['vehicle'],
  b: Pose['vehicle'],
  u: number,
  entry: number,
  exit: number,
  roll?: number,
): Pose['vehicle'] {
  const pose = u < 0.5 ? a : b;
  if (!a || !b || !pose || a.key !== b.key || a.slot !== b.slot) return pose;
  const mix = (l: number, r: number) => l + (r - l) * u;
  const angle = (l: number, r: number) => l + turn(r - l) * u;
  // Cubic Hermite interpolation in segment time. One angle drives the
  // steering column, the wrists and both front wheel contact directions.
  const steer =
    a.phase === 'ride' && b.phase === 'ride' && a.key.startsWith('driving:')
      ? a.steer + (b.steer - a.steer) * u * u * (3 - 2 * u) + u * (1 - u) * ((1 - u) * entry - u * exit)
      : mix(a.steer, b.steer);
  const h = a.walker,
    k = b.walker;
  return {
    ...pose,
    x: mix(a.x, b.x),
    y: mix(a.y, b.y),
    z: mix(a.z, b.z),
    yaw: angle(a.yaw, b.yaw),
    time: a.phase === b.phase ? mix(a.time, b.time) : pose.time,
    bank: mix(a.bank, b.bank),
    grade: mix(a.grade, b.grade),
    weight: mix(a.weight, b.weight),
    steer,
    wheel: roll === undefined ? angle(a.wheel, b.wheel) : a.wheel + roll * u,
    crank: angle(a.crank, b.crank),
    dive: mix(a.dive ?? 0, b.dive ?? 0),
    bump: mix(a.bump ?? 0, b.bump ?? 0),
    support: mix(a.support ?? 0, b.support ?? 0),
    walker:
      h && k ? [mix(h[0], k[0]), mix(h[1], k[1]), angle(h[2], k[2]), mix(h[3], k[3]), mix(h[4], k[4])] : pose.walker,
  };
}

// Replay short segments at the sender's cadence. A little spare time absorbs
// jitter without accelerating to every new snapshot or predicting through walls.
export function remoteMotion(start: Pose) {
  let from = start,
    latest = start,
    elapsed = 0,
    remaining = 0,
    rate = 1;
  let entryRate = 0;
  const queue: Segment[] = [];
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
        ((next.vehicle || prev.vehicle) && next.tick !== prev.tick) ||
        next.vehicle?.key !== prev.vehicle?.key ||
        next.speed !== prev.speed ||
        next.jacket !== prev.jacket ||
        next.jump !== prev.jump ||
        next.fall?.[0] !== prev.fall?.[0] ||
        next.wing?.some((value, i) => value !== prev.wing?.[i]) ||
        (!next.wing && !!prev.wing) ||
        next.bike?.some((value, i) => value !== prev.bike?.[i]) ||
        (!next.bike && !!prev.bike)
      ) {
        const delta = next.tick !== undefined && prev.tick !== undefined ? (next.tick - prev.tick) / 1000 : interval;
        // Preserve contact through a short rendering stall instead of
        // skipping the middle of a reach as the snapshots catch up.
        const paired = next.vehicle && next.vehicle.key === prev.vehicle?.key;
        const duration = delta >= 0.03 && delta <= (paired ? 0.48 : 0.32) ? delta : interval;
        const maxStep = Math.max(2, Math.max(Math.abs(prev.speed), Math.abs(next.speed)) * duration * 1.6 + 0.5);
        if (gap > Math.min(8, maxStep) || remaining > (paired ? 0.83 : 0.4) || queue.length >= (paired ? 10 : 6)) {
          queue.length = 0;
          elapsed = remaining = 0;
          from = next;
          frame.warped = true;
        } else {
          if (!queue.length) {
            elapsed = -reserve;
            remaining = -elapsed;
          }
          queue.push({ to: next, duration, roll: wheelTravel(prev.vehicle, next.vehicle) });
          remaining += duration;
          rate = clamp(1 + (remaining - reserve - interval) * 1.4, 0.9, paired ? 1.52 : 1.25);
        }
      }
    }
    const step = Math.min(remaining, dt * rate);
    elapsed += step;
    remaining -= step;
    while (queue.length && elapsed >= queue[0].duration - 1e-8) {
      const segment = queue.shift()!;
      elapsed -= segment.duration;
      entryRate = segment.exitRate ?? 0;
      from = segment.to;
    }
    if (!queue.length) {
      entryRate = 0;
      Object.assign(pose, from);
      pose.vehicle = from.vehicle;
      pose.bike = from.bike;
      pose.jump = from.jump;
      pose.fall = from.fall;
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
      // Choose the end tangent only once, when playback actually starts.
      // A late packet must not reshape a turn already on screen.
      if (u > 0 && from.vehicle) queue[0].exitRate ??= steeringRate(from, queue[0], queue[1]);
      pose.vehicle = blendVehicle(
        from.vehicle,
        to.vehicle,
        u,
        entryRate * duration,
        (queue[0].exitRate ?? 0) * duration,
        queue[0].roll,
      );
      // Blend into takeoff and out of recovery, but never play a landing
      // backwards if the player jumps again on the first frame of contact.
      const begin = from.jump ?? 0,
        end = to.jump ?? 1.48;
      if (from.mode !== to.mode || end < begin) pose.jump = u < 0.5 ? from.jump : to.jump;
      else if (from.jump === undefined && to.jump === undefined) pose.jump = undefined;
      else pose.jump = begin + (end - begin) * u;
      const fall = from.fall,
        targetFall = to.fall;
      pose.fall =
        fall && targetFall && targetFall[0] >= fall[0]
          ? [fall[0] + (targetFall[0] - fall[0]) * u, fall[1], fall[2]]
          : u < 0.5
            ? fall
            : targetFall;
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
