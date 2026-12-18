import { MathUtils } from 'three';
import type { Pose } from '../../../shared/presence.ts';
import { windowSeats } from '../../../shared/werfSeats.ts';

const { lerp, smoothstep, clamp } = MathUtils;
type Spot = Pick<Pose, 'x' | 'y' | 'z' | 'yaw'>;
function offset(origin: Spot, left: number, forward: number) {
  const c = Math.cos(origin.yaw),
    s = Math.sin(origin.yaw);
  return { x: origin.x - c * left - s * forward, z: origin.z + s * left - c * forward, y: origin.y, yaw: origin.yaw };
}
function between(a: Spot, b: Spot, t: number) {
  const turn = b.yaw - a.yaw;
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    z: lerp(a.z, b.z, t),
    yaw: a.yaw + t * Math.atan2(Math.sin(turn), Math.cos(turn)),
  };
}
function windowChair(p: Pose) {
  return p.mode === 'seated' ? windowSeats.find((c) => Math.hypot(c.x - p.x, c.z - p.z) < 0.06) : undefined;
}

// A chair is tucked in under the table. Approach on the aisle side
// of the backrest, pivot towards the table, then transfer weight to
// the cushion. The outside shoe supports the turn until the inner one
// is under the table. Run the same contacts backwards when standing.
export function chairStep(aisle: Spot, seat: Spot, side: number, t: number) {
  const behind = clamp(
    ((aisle.x - seat.x) * Math.sin(seat.yaw) + (aisle.z - seat.z) * Math.cos(seat.yaw)) / 0.65,
    0,
    1,
  );
  const pivot = offset(seat, -side * (0.35 + 0.073 * behind), -0.012);
  pivot.yaw += side * 0.64;
  const inside = offset(seat, -side * 0.154, 0.035);
  inside.yaw += side * 0.29;
  // Four alternating steps around the outside post. The first pair
  // lands partway there so neither leg must span the whole approach.
  const path = (u: number) => {
    const spot = between(aisle, pivot, u);
    const arc = 0.086 * behind * Math.sin(Math.PI * u);
    spot.x += arc * side * Math.cos(seat.yaw);
    spot.z -= arc * side * Math.sin(seat.yaw);
    return spot;
  };
  const root =
    t < 0.48
      ? path(smoothstep(t, 0, 0.48))
      : t < 0.71
        ? between(pivot, inside, smoothstep(t, 0.48, 0.71))
        : between(inside, seat, smoothstep(t, 0.71, 0.97));
  const feet = [1, -1].map((sign) => {
    const inner = sign === side;
    const stride = offset(path(inner ? 0.49 : 0.241), 0.102 * sign, -0.036);
    const plant = offset(pivot, 0.102 * sign, -0.036);
    const under = offset(seat, 0.107 * sign, 0.313 + 0.009 * sign);
    const step = smoothstep(t, inner ? 0.14 : 0.01, inner ? 0.252 : 0.121);
    const carry = smoothstep(t, inner ? 0.39 : 0.263, inner ? 0.5 : 0.381);
    const turn = smoothstep(t, inner ? 0.52 : 0.739, inner ? 0.711 : 0.94);
    const foot = between(between(stride, plant, carry), under, turn);
    const lift = 0.059 * Math.sin(Math.PI * (step + carry + turn)) ** 2;
    return { ...foot, step, lift };
  });
  const sink = smoothstep(t, 0.49, 0.955);
  const lean = 0.31 * Math.sin(Math.PI * sink);
  return { root, aisle, feet, sink, lean };
}
export type ChairStep = ReturnType<typeof chairStep>;

// Keep interpolation of ordinary poses and the server's occupancy
// timestamps independent of how fast the observing browser draws.
export function chairMotion(start: Pose) {
  let resting: ChairStep | undefined;
  let prev = start,
    chair = windowChair(start);
  let aisle = start,
    seat = start,
    t = chair ? 1 : 0,
    sitting = !!chair;
  return (next: Pose, pose: Pose, dt: number, warped: boolean) => {
    if (next !== prev) {
      // If the short trip to a neighbouring chair fell between two
      // snapshots, don't keep a cached pose at the old table.
      const movedSeat = next.mode === 'seated' && (next.x !== prev.x || next.z !== prev.z);
      if (next.mode !== prev.mode || movedSeat || warped) {
        resting = undefined;
        const target = windowChair(next);
        if (target) {
          if (!chair || target !== chair || warped) {
            aisle = prev;
            t = !warped && prev.mode === 'walk' && Math.hypot(prev.x - next.x, prev.z - next.z) < 1.6 ? 0 : 1;
          }
          chair = target;
          seat = next;
          sitting = true;
        } else if (chair && !warped && next.mode === 'walk' && Math.hypot(next.x - seat.x, next.z - seat.z) < 2) {
          aisle = next;
          sitting = false;
        } else chair = undefined;
      }
      prev = next;
    }
    if (!chair) return;
    if (resting) return resting;
    const turningAway = !sitting && (pose.speed !== 0 || pose.jump !== undefined);
    t = clamp(t + ((sitting ? 1 : -1) * dt) / (turningAway ? 0.68 : 1.56), 0, 1);
    if (!t && !sitting) {
      chair = undefined;
      return;
    }
    const from = !sitting && t < 0.42 ? between(aisle, pose, 1 - smoothstep(t, 0, 0.42)) : aisle;
    const step = chairStep(from, seat, chair.side, t);
    if (t === 1) resting = step;
    return step;
  };
}
