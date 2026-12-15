import { MathUtils, Quaternion, Vector3, type Object3D } from 'three';
import type { Cruise } from './boating.ts';
import { driverPose } from './driverPose.ts';
import { ashore, boarding, handover, school, waiting } from './lesson.ts';
import type { pedestrian } from './pedestrian.ts';

const { smoothstep, lerp, clamp } = MathUtils;
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const up = v(0, 1, 0);
const reverse = new Quaternion().setFromAxisAngle(up, Math.PI);
const seat = v(0, 0.85, 0.36);
export const wheelCentre = seat.clone().add(v(0, 0.861, -0.572));
type Actor = ReturnType<typeof pedestrian>;

// Rail, seat, shoes and hand targets stay in the local deck frame. Early
// cancellation runs the same planted steps backwards while the hull moves on.
export function helmPose(skipper: boolean, time: number, steer: number, lean: number, leaving = 0) {
  const at = (a: number, b: number) => smoothstep(time, a, b);
  const leave = (a: number, b: number) => smoothstep(leaving, a, b);
  const rise = skipper ? at(0.14, 0.81) : 1;
  const sit = skipper ? at(1.59, 2.4) : at(2.31, handover);
  const across = skipper ? at(0.61, 1.94) : at(1.31, 2.63);
  const walk = leave(0.46, 2.31);
  const standing = rise - sit + leave(0, 0.59);
  const x = (skipper ? 0.926 * across : -0.926 * (1 - across)) - walk * 1.852;
  const origin = v(x, seat.y, lerp(0.36, 0.03, standing));
  const helm = driverPose(steer, lean, true);
  const toLocal = (point: Vector3) => point.sub(origin).applyQuaternion(reverse);
  const grip = skipper ? 1 - at(0.04, 0.55) : at(1.68, 2.69);
  const shift = Math.sin(across * Math.PI);
  const pose = {
    hip: v(0.035 * shift, -0.07 * shift - 0.02, 0).lerp(helm.hip, 1 - standing),
    pitch: lerp(0.12 + 0.18 * shift, helm.pitch, 1 - standing),
    twist: helm.twist * grip + (skipper ? 0.31 : -0.29) * shift,
    goal(sign: number) {
      const target = helm.goal(sign);
      const left = sign > 0;
      const footway = skipper ? (left ? at(1.15, 1.91) : at(0.52, 1.21)) : left ? at(1.93, 2.64) : at(1.29, 1.93);
      const first = left ? leave(0.39, 0.92) : leave(0.9, 1.44);
      const last = left ? leave(1.43, 1.95) : leave(1.92, 2.46);
      const stride = footway - (first + last);
      const lift = 0.12 * (Math.sin(Math.PI * footway) + Math.sin(Math.PI * first) + Math.sin(Math.PI * last));
      const foot = v(
        (skipper ? 0 : -0.926) + 0.926 * stride - target.foot.x,
        seat.y + 0.036 + lift,
        seat.z - target.foot.z,
      );
      const rim = seat.clone().add(v(-target.hand.x, target.hand.y, -target.hand.z));
      const rail = v(left ? -1.072 : -0.796, 1.807, -0.39);
      const free = v(origin.x - 0.267 * sign, origin.y + 1.015, origin.z - 0.302);
      const lap = v(0.925 - 0.18 * sign, 1.56, 0.05);
      let hand: Vector3;
      if (skipper) {
        const release = left ? at(0.04, 0.46) : at(0.38, 1.02);
        const arrive = left ? at(1.36, 2.24) : at(1.26, 1.92);
        hand = rim.lerp(free, release).lerp(lap, arrive * (1 - leave(0, 0.48)));
        hand.y += 0.127 * Math.sin(Math.PI * release);
      } else {
        const release = left ? at(1.41, 1.91) : at(1.06, 1.48);
        const grasp = left ? at(1.88, 2.65) : at(2.34, 2.99);
        hand = rail.lerp(free, release).lerp(rim, grasp);
        hand.y += 0.14 * Math.sin(Math.PI * grasp);
      }
      return { hand: toLocal(hand), foot: toLocal(foot), tilt: 0 };
    },
  };
  return { origin, pose, standing };
}

export function animateLesson(
  actor: Actor,
  hull: Object3D,
  trip: Cruise | undefined,
  dt: number,
  skipper: boolean,
  landed: boolean,
) {
  const root = actor.root;
  const crew = trip?.lesson;
  const transfer = trip?.transfer;
  const leaving = transfer && !transfer.boarding ? Math.max(0, ashore - (transfer.duration - transfer.time)) : 0;
  let time = crew?.elapsed ?? 0;
  let walk = boarding;
  let depart = 0;
  if (skipper) {
    if (landed || crew?.solo) {
      root.position.set(waiting.x, waiting.height, waiting.z);
      root.rotation.set(0, waiting.yaw + Math.PI, 0, 'YXZ');
      actor.update(dt, 0);
      return 0;
    }
    depart = clamp(leaving - 2.03, 0, 2.57);
    walk = Math.min(boarding, ashore - leaving);
  } else if (transfer?.boarding) {
    walk = Math.min(boarding, transfer.time);
    if (crew?.solo) time = 1.13 + 1.93 * smoothstep(transfer.time, boarding, transfer.aboard);
  } else if (leaving) {
    time = handover - 1.93 * smoothstep(leaving, 0, 1.62);
    walk = Math.min(boarding, boarding + 1.62 - leaving);
  }
  const deck = hull.getWorldQuaternion(new Quaternion());
  const local = helmPose(skipper, time, -0.61 * (trip?.turn ?? 0), -hull.rotation.x, depart);
  const onDeck = hull.localToWorld(local.origin.clone());
  const facing = deck.clone().multiply(reverse);
  if (walk < boarding) {
    const from = skipper ? waiting : transfer!.shore;
    const edge = school.step;
    const bank = v(from.x, from.height, from.z);
    const start = v(edge.x, edge.height, edge.z);
    if (skipper) start.lerp(bank, 0.43);
    const progress = clamp((walk - 0.54) / 2.34, 0, 1);
    const port = deck.clone().multiply(new Quaternion().setFromAxisAngle(up, ((leaving ? -1 : 1) * Math.PI) / 2));
    const turn = smoothstep(walk, 2.82, boarding);
    root.position
      .copy(bank)
      .lerp(start, smoothstep(walk, 0, 0.54))
      .lerp(onDeck, progress);
    root.quaternion
      .setFromAxisAngle(up, from.yaw + Math.PI)
      .slerp(port, smoothstep(walk, 0, 0.54))
      .slerp(facing, turn);
    if (turn === 0) {
      const speed = walk < 0.54 ? bank.distanceTo(start) / 0.54 : start.distanceTo(onDeck) / 2.34;
      actor.update(dt, speed);
    } else
      actor.update(dt, 0, false, { kind: 'driver', helm: true, steer: 0, lean: 0, pose: local.pose, weight: turn });
    return 0;
  }
  root.position.copy(onDeck);
  root.quaternion.copy(facing);
  actor.update(dt, 0, false, {
    kind: 'driver',
    helm: true,
    steer: -0.61 * (trip?.turn ?? 0),
    lean: -hull.rotation.x,
    pose: local.pose,
  });
  return 1 - local.standing;
}
