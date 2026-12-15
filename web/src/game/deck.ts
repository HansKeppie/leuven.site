import { MathUtils, Quaternion, Vector3, type Object3D } from 'three';
import { driverPose, launchSeat } from './driverPose.ts';
import { boardingTime, type Transfer, type Vessel } from './mooring.ts';
import type { pedestrian } from './pedestrian.ts';

const up = new Vector3(0, 1, 0);
const { lerp, smoothstep } = MathUtils;
export function crossLaunch(
  model: ReturnType<typeof pedestrian>,
  hull: Object3D,
  ship: Vessel,
  transfer: Transfer,
  dt: number,
) {
  const t = boardingTime(transfer),
    { shore } = transfer;
  const root = model.root;
  const edge = new Vector3(ship.step.x, ship.step.height, ship.step.z);
  const start = new Vector3(shore.x, shore.height, shore.z);
  const deck = hull.getWorldQuaternion(new Quaternion());
  const onto = deck.clone().multiply(new Quaternion().setFromAxisAngle(up, Math.PI / 2));
  if (t < 0.68) {
    root.position.copy(start).lerp(edge, smoothstep(t, 0, 0.68));
    root.quaternion.setFromAxisAngle(up, shore.yaw + Math.PI).slerp(onto, smoothstep(t, 0, 0.58));
    model.update(dt, start.distanceTo(edge) * 1.47 * Math.sin((Math.PI * t) / 0.68), !transfer.boarding);
    return;
  }
  const ramp = (a: number, b: number) => smoothstep(t, a, b);
  const step = ramp(0.68, 1.32);
  const down = ramp(1.22, 1.89);
  const sit = ramp(1.72, 2.3);
  const high = hull.localToWorld(new Vector3(-0.9, 0.68, 0.46));
  const inside = hull.localToWorld(new Vector3(-0.33, 0.115, 0.51));
  root.position.copy(edge).lerp(high, step).lerp(inside, down).lerp(hull.localToWorld(launchSeat.clone()), sit);
  root.quaternion.copy(onto).slerp(deck.multiply(new Quaternion().setFromAxisAngle(up, Math.PI)), ramp(1.26, 2));
  const drive = driverPose(0, -hull.rotation.x, true);
  const relative = (v: Vector3) => v.sub(root.position).applyQuaternion(root.quaternion.clone().invert());
  const pose = {
    hip: new Vector3(0, -0.08 * (step - down), 0).lerp(drive.hip, sit),
    pitch: lerp(0.19, drive.pitch, sit),
    twist: 0,
    goal(sign: number) {
      const target = drive.goal(sign);
      const left = sign > 0,
        move = left ? ramp(1.04, 1.59) : ramp(0.68, 1.13),
        land = left ? ramp(1.6, 2.17) : ramp(1.52, 2.03);
      const foot = edge.clone();
      foot.y += 0.036;
      foot.addScaledVector(new Vector3(1, 0, 0).applyQuaternion(onto), 0.115 * sign);
      const tread = left ? new Vector3(-0.48, 0.15, 0.49) : new Vector3(-0.914, 0.714, 0.54);
      foot.lerp(hull.localToWorld(tread), move);
      foot.y += Math.sin(Math.PI * move) * (left ? 0.69 : 0.21);
      const planted = hull.localToWorld(
        launchSeat.clone().add(new Vector3(-target.foot.x, target.foot.y, -target.foot.z)),
      );
      foot.lerp(planted, land);
      foot.y += Math.sin(Math.PI * land) * 0.19;
      const hand = new Vector3(sign * (0.37 + 0.16 * (step - down)), 1.02, 0.29).lerp(
        target.hand,
        ramp(left ? 1.52 : 1.75, 2.3),
      );
      return { hand, foot: relative(foot), tilt: 0 };
    },
  };
  model.update(dt, 0, false, { kind: 'driver', helm: true, lean: 0, steer: 0, pose, weight: ramp(0.68, 0.81) });
}

// Cross the stern gangway and the steps specific to this steering platform.
// Walking the same path backwards puts the player back on the correct bank.
export function crossYacht(
  model: ReturnType<typeof pedestrian>,
  hull: Object3D,
  ship: Vessel,
  transfer: Transfer,
  dt: number,
) {
  const t = boardingTime(transfer),
    { shore, destination, aboard } = transfer;
  const { seat, steps } = ship.style!;
  const root = model.root;
  const { step, berth } = destination;
  const edge = new Vector3(step.x, step.height, step.z);
  const start = new Vector3(shore.x, shore.height, shore.z);
  const deck = hull.getWorldQuaternion(new Quaternion());
  const sign = (berth.d < 10 ? -1 : 1) * Math.cos(berth.heading);
  const onto = deck.clone().multiply(new Quaternion().setFromAxisAngle(up, (-sign * Math.PI) / 2));
  const stern = hull.localToWorld(new Vector3(sign * 1.52, 0.958, 4.33));
  const ramp = (a: number, b: number) => smoothstep(t, a, b);
  if (t < 3.18) {
    const from = t < 0.86 ? start : edge;
    const to = t < 0.86 ? edge : stern;
    const phase = t < 0.86 ? ramp(0, 0.86) : (t - 0.86) / 2.32;
    root.position.copy(from).lerp(to, phase);
    root.quaternion.setFromAxisAngle(up, shore.yaw + Math.PI).slerp(onto, ramp(0, 0.81));
    model.update(dt, from.distanceTo(to) / (t < 0.86 ? 0.86 : 2.32), !transfer.boarding);
    return;
  }
  const stand = aboard - 0.77;
  const sit = ramp(stand, aboard);
  const chair = hull.localToWorld(seat.clone());
  const landing = hull.localToWorld(new Vector3(sign * 0.32, seat.y, 4.2));
  root.position
    .copy(stern)
    .lerp(landing, Math.min(1, (t - 3.18) / (stand - 3.18)))
    .lerp(chair, sit);
  root.quaternion
    .copy(onto)
    .slerp(deck.multiply(new Quaternion().setFromAxisAngle(up, Math.PI)), ramp(stand - 0.16, aboard - 0.26));
  const drive = driverPose(0, -hull.rotation.x, true);
  const relative = (v: Vector3) => v.sub(root.position).applyQuaternion(root.quaternion.clone().invert());
  const pose = {
    hip: new Vector3(0, -0.04, 0).lerp(drive.hip, sit),
    pitch: lerp(0.22, drive.pitch, sit),
    twist: 0,
    goal(side: number) {
      const target = drive.goal(side);
      const tread = (index: number) => {
        const x = index <= 0 ? 1.52 : index > steps ? 0.32 : 1.46 - ((index - 0.5) * 1.04) / steps;
        return new Vector3(
          x * sign,
          lerp(0.96, seat.y, MathUtils.clamp(index / (steps + 1), 0, 1)) + 0.036,
          4.3 + side * sign * 0.108,
        );
      };
      const phase = Math.max(0, ((t - 3.18) / (stand - 3.18)) * (steps + 1));
      const prev = Math.floor((phase + (side > 0 ? 1 : 0)) / 2) * 2 - (side > 0 ? 1 : 0);
      const active = prev <= steps ? smoothstep(phase, prev + 1, prev + 2) : 0;
      const foot = tread(prev).lerp(tread(prev + 2), active);
      foot.y += Math.sin(Math.PI * active) * 0.177;
      const end = seat.clone().add(new Vector3(-target.foot.x, target.foot.y, -target.foot.z));
      const settle = ramp(stand + (side > 0 ? 0 : 0.18), aboard - (side > 0 ? 0.18 : 0));
      foot.lerp(end, settle);
      foot.y += Math.sin(Math.PI * settle) * 0.19;
      const hand = new Vector3(0.35 * side, 1.05, 0.24 + 0.11 * side * Math.sin(phase * Math.PI)).lerp(
        target.hand,
        sit,
      );
      return { hand, foot: relative(hull.localToWorld(foot)), tilt: 0 };
    },
  };
  model.update(dt, 0, false, { kind: 'driver', helm: true, lean: 0, steer: 0, pose, weight: ramp(3.18, 3.32) });
}
