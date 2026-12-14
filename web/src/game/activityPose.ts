import { driverPose } from './driverPose.ts';
import { basketPose, type Balance } from './basketMotion.ts';
import * as T from 'three';
import { fitLimb, limb, turnJoint, worldPosition } from './survivorRun.ts';
import { type MatchPose, matchTargets } from './footballPose.ts';
import { hangingPose, type ZipMotion } from './zipMotion.ts';
import { flyingPose } from './wingMotion.ts';
import type { Wing } from '../../../shared/presence.ts';

export type Activity =
  | MatchPose
  | { kind: 'driver'; steer: number }
  | { kind: 'balloon'; motion: Balance }
  | { kind: 'zip'; motion: ZipMotion }
  | { kind: 'glide'; wing: Wing };
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const pos = (o: T.Object3D) => o.getWorldPosition(new T.Vector3());

// Arm bones have different scales along each axis. Find the elbow angle
// in shoulder space that leaves exactly one forearm's reach to the grip.
// This avoids decomposing a sheared world matrix as the rider turns.
function gripSolver(base: T.Object3D, hinge: T.Object3D, hand: T.Object3D) {
  const start = base.quaternion.clone(),
    bend = hinge.quaternion.clone();
  const arm = hinge.position.clone().multiply(base.scale).applyQuaternion(start).normalize();
  const wrist = hinge.worldToLocal(pos(hand)).multiply(hinge.scale).applyQuaternion(bend);
  const reach = wrist.lengthSq();
  wrist.normalize();
  const direction = new T.Vector3(),
    local = new T.Vector3(),
    inverse = new T.Quaternion();
  return (point: T.Vector3, pole: T.Vector3) => {
    const parent = base.parent!;
    const goal = parent.worldToLocal(point.clone());
    parent.worldToLocal(pole.add(point)).sub(goal);
    goal.sub(base.position);
    const forward = goal.clone().normalize();
    pole.addScaledVector(forward, -pole.dot(forward)).normalize();
    let low = -1,
      high = 1;
    for (let i = 0; i < 15; i++) {
      const cos = (low + high) * 0.5;
      direction
        .copy(forward)
        .multiplyScalar(cos)
        .addScaledVector(pole, Math.sqrt(1 - cos * cos));
      base.quaternion.setFromUnitVectors(arm, direction).multiply(start);
      local.copy(goal).applyQuaternion(inverse.copy(base.quaternion).invert()).divide(base.scale).sub(hinge.position);
      if (local.lengthSq() > reach) low = cos;
      else high = cos;
    }
    hinge.quaternion.setFromUnitVectors(wrist, local.normalize()).multiply(bend);
  };
}

// Solve in the actor's frame, restoring the mixed gait before returning to street play.
export function activityPose(figure: T.Object3D, owner: T.Object3D) {
  const bone = (name: string) => figure.getObjectByName(name)!;
  const waist = bone('waist'),
    pelvis = bone('pelvis'),
    neck = bone('neck');
  const moved = [waist, pelvis, neck];
  const chains = ['L', 'R'].flatMap((side, i) =>
    [false, true].map((arm) => {
      const base = bone((arm ? 'armup' : 'legup') + side),
        hinge = bone((arm ? 'armlo' : 'leglo') + side);
      const control = bone((arm ? 'ikhand' : 'ikfoot') + side);
      moved.push(base, hinge, control);
      return {
        arm,
        sign: i ? -1 : 1,
        ...limb(base, hinge, control),
        grip: arm ? gripSolver(base, hinge, control) : undefined,
      };
    }),
  );
  const bones = moved.map((j) => ({
    j,
    p: j.position.clone(),
    q: j.quaternion.clone(),
    before: new T.Vector3(),
    rotation: new T.Quaternion(),
  }));
  let active = false;
  return {
    restore() {
      if (!active) return;
      for (const { j, before, rotation } of bones) {
        j.position.copy(before);
        j.quaternion.copy(rotation);
      }
      active = false;
    },
    apply(frame: Activity) {
      active = true;
      for (const { j, p, q, before, rotation } of bones) {
        before.copy(j.position);
        rotation.copy(j.quaternion);
        j.position.copy(p);
        j.quaternion.copy(q);
      }
      const pose =
        frame.kind === 'zip'
          ? hangingPose(frame.motion)
          : frame.kind === 'glide'
            ? flyingPose(frame.wing)
            : frame.kind === 'balloon'
              ? basketPose(frame.motion)
              : frame.kind === 'driver'
                ? driverPose(frame.steer)
                : matchTargets(frame);
      const rotation = owner.getWorldQuaternion(new T.Quaternion());
      const axis = v(1, 0, 0).applyQuaternion(rotation),
        up = v(0, 1, 0).applyQuaternion(rotation);
      const shift = pose.hip.applyQuaternion(rotation);
      for (const joint of [waist, pelvis]) worldPosition(joint, pos(joint).add(shift));
      turnJoint(waist, axis, pose.pitch);
      turnJoint(waist, up, pose.twist);
      turnJoint(pelvis, up, -0.5 * pose.twist);
      turnJoint(neck, axis, -pose.pitch * 0.8);
      turnJoint(neck, up, -pose.twist * 0.78);
      if (frame.kind === 'driver') turnJoint(neck, up, frame.steer * 0.5);
      if (frame.kind === 'balloon') turnJoint(neck, up, frame.motion.look * 0.62);
      for (const chain of chains) {
        const { arm, sign } = chain;
        const { hand, foot, tilt } = pose.goal(sign);
        const point = owner.localToWorld(arm ? hand : foot);
        const pole = arm ? v(0.46 * sign, -0.73, -0.51) : v(0.095 * sign, 0, 1);
        pole.applyQuaternion(rotation);
        if (
          chain.grip &&
          (frame.kind === 'glide' || frame.kind === 'zip' || frame.kind === 'balloon' || frame.kind === 'driver')
        )
          chain.grip(point, pole);
        else fitLimb(chain, point, pole);
        if (arm && (frame.kind === 'balloon' || frame.kind === 'driver')) {
          // Keep the palms on the rim as the elbows flex. For the driver
          // rotate around the slanted column as well as turning the wrist.
          worldPosition(chain.control, point);
          turnJoint(chain.control, axis, -Math.PI / 2);
          turnJoint(chain.control, v(0, 0, 1).applyQuaternion(rotation), (sign * Math.PI) / 2);
          turnJoint(chain.control, axis, frame.kind === 'balloon' ? -0.17 : -0.085);
          if (frame.kind === 'driver') {
            // Wrap the fingers around the outside of the wheel with the
            // thumbs at the spokes. The two hands are sculpted differently.
            turnJoint(chain.control, v(0, 0, 1).applyQuaternion(rotation), sign > 0 ? -0.0915 : 0.0972);
            turnJoint(chain.control, up, sign > 0 ? 0.756 : -0.8643);
            turnJoint(chain.control, axis, (sign > 0 ? 0.07915 : -0.10077) - Math.atan2(0.6, 0.8));
            turnJoint(chain.control, v(0, 0.8, -0.6).applyQuaternion(rotation), frame.steer);
          }
        }
        if (!arm) {
          if (frame.kind === 'keeper') {
            const roll = v(0, 0, 1).applyQuaternion(rotation);
            turnJoint(chain.control, roll, frame.lean);
            turnJoint(chain.control, axis.clone().applyAxisAngle(roll, frame.lean), tilt);
          } else turnJoint(chain.control, axis, tilt);
        }
      }
    },
  };
}
