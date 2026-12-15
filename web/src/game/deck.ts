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
