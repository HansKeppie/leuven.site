import type { MealReach } from './cartonPass.ts';
import type { Greeting } from './greeting.ts';
import type { FallPose } from './riderFall.ts';
import type { VaultPose } from './poleVault.ts';
import { coinPose } from './coinPose.ts';
import type { stroke } from './rowing.ts';
import type { CarPose } from './carPose.ts';
import type { TakePose } from './takeBike.ts';
import { seatedPose, type Seated } from './rideMotion.ts';
import { driverPose, columnAngle, columnAxis } from './driverPose.ts';
import { basketPose, type Balance } from './basketMotion.ts';
import * as T from 'three';
import { fitLimb, limb, turnJoint, worldPosition } from './survivorRun.ts';
import { type MatchPose, matchTargets } from './footballPose.ts';
import { hangingPose, type ZipMotion } from './zipMotion.ts';
import { flyingPose } from './wingMotion.ts';
import type { Wing } from '../../../shared/presence.ts';

export type Activity =
  | Greeting
  | MealReach
  | { kind: 'protest'; time: number }
  | { kind: 'coin'; time: number }
  | ReturnType<typeof stroke>['pose']
  | FallPose
  | VaultPose
  | TakePose
  | CarPose
  | MatchPose
  | Seated
  | { kind: 'driver'; steer: number; lean: number; helm?: boolean; pose?: ReturnType<typeof driverPose>; weight?: number }
  | { kind: 'balloon'; motion: Balance }
  | { kind: 'zip'; motion: ZipMotion }
  | { kind: 'glide'; wing: Wing };
function targets(frame: Exclude<Activity, Greeting | MealReach | { kind: 'protest' | 'coin' }>) {
  switch (frame.kind) {
    case 'scull':
    case 'car':
    case 'fall':
    case 'vault':
    case 'takeBike':
      return frame;
    case 'passenger':
      return seatedPose(frame);
    case 'driver':
      return frame.pose ?? driverPose(frame.steer, frame.lean, frame.helm);
    case 'zip':
      return hangingPose(frame.motion);
    case 'balloon':
      return basketPose(frame.motion);
    case 'glide':
      return flyingPose(frame.wing);
    default:
      return matchTargets(frame);
  }
}
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const pos = (o: T.Object3D) => o.getWorldPosition(new T.Vector3());

// Arm bones have different scales along each axis. Find the elbow angle
// in shoulder space that leaves exactly one forearm's reach to the grip.
// This avoids decomposing a sheared world matrix as the rider turns.
function gripSolver(base: T.Object3D, hinge: T.Object3D, hand: T.Object3D, point?: T.Vector3) {
  const start = base.quaternion.clone(),
    bend = hinge.quaternion.clone();
  const arm = hinge.position.clone().multiply(base.scale).applyQuaternion(start).normalize();
  const wrist = (point ?? hinge.worldToLocal(pos(hand))).multiply(hinge.scale).applyQuaternion(bend);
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
  const fingers = [bone('f2R002'), bone('f2R'), bone('f1R004'), bone('f1R'), bone('f1R002')];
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
        // Centroids of the two Hands mesh halves in forearm space.
        // Solve for those points when a grip or a sleeve is moving
        // relative to the cuff, including during the sideways reach.
        palm: arm
          ? gripSolver(base, hinge, control, i ? v(0.03943, 0.58793, 0.01044) : v(-0.05271, 0.53703, -0.03821))
          : undefined,
      };
    }),
  );
  const bones = [...moved, ...fingers].map((j) => ({
    j,
    p: j.position.clone(),
    q: j.quaternion.clone(),
    before: new T.Vector3(),
    rotation: new T.Quaternion(),
  }));
  const leftPalm = chains.find((c) => c.arm && c.sign > 0)!.palm!;
  const leftArm = bone('armloL');
  const left = bones.filter(({ j }) => j === leftArm || j.name === 'armupL');
  const carryPoint = new T.Vector3(), carryPole = new T.Vector3();
  const right = bones.find(({ j }) => j.name === 'ikhandR')!;
  let active = false;
  return {
    // The wrist follows the cuff first. Roll just the hand so that the
    // fingers open upwards and the back of the hand faces the courier.
    wave(frame: Greeting) {
      const amount = frame.wave * (1 - (frame.guide ?? 0)) * (1 - frame.reach);
      if (amount < .003) return;
      const rotation = new T.Quaternion().setFromEuler(new T.Euler(0, Math.PI / 2, Math.PI, 'YXZ'));
      rotation.premultiply(new T.Quaternion().setFromAxisAngle(v(0, 0, 1), -frame.sweep * 2.4));
      const world = owner.getWorldQuaternion(new T.Quaternion());
      const local = right.j.parent!.getWorldQuaternion(new T.Quaternion()).invert().multiply(world);
      const target = local.clone().multiply(rotation).multiply(local.invert()).multiply(right.q);
      right.j.quaternion.slerp(target, amount);
      const axis = v(0, 0, 1).applyQuaternion(rotation).applyQuaternion(world);
      turnJoint(fingers[0], axis, -.82 * amount);
      turnJoint(fingers[1], axis, -.76 * amount);
      turnJoint(fingers[2], axis, .21 * amount);
      // The middle, ring and little fingers share a curled base joint.
      turnJoint(fingers[3], axis, -.98 * amount);
      turnJoint(fingers[4], axis, -.28 * amount);
    },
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
        if (frame.kind === 'meal' || frame.kind === 'protest' || frame.kind === 'greeting' || j.name.startsWith('f')) continue;
        if (frame.kind === 'vault' && frame.running && !j.name.startsWith('arm') && !j.name.startsWith('ikhand')) continue;
        if (frame.kind === 'coin' && !j.name.startsWith('arm') && !j.name.startsWith('ikhand')) continue;
        j.position.copy(p);
        j.quaternion.copy(q);
      }
      if (frame.kind === 'meal') {
        // Keep the seat and feet on the original clip. Tip from the waist
        // and brace the right hand beside the bottles while the left takes the lip.
        turnJoint(waist, v(1,0,0), .34 * frame.reach);
        turnJoint(neck, v(1,0,0), -.13 * frame.reach);
        for (const { sign, palm } of chains) {
          if (!palm) continue;
          const point = sign > 0 ? frame.palm : owner.localToWorld(carryPoint.set(-.188,.754,.446));
          palm(point, carryPole.set(sign*.51,-.89,-.29));
        }
        for(const {j, rotation} of bones)
          if (j.name.startsWith('arm')) j.quaternion.slerp(rotation,1-frame.reach);
        return;
      }
      if (frame.kind === 'greeting') {
        const turn = owner.getWorldQuaternion(new T.Quaternion());
        if (frame.twoHands) {
          // Aim both palms at one rigid vessel, with elbows free to swing.
          frame.twoHands.grip(owner);
          for (const { sign, palm } of chains) {
            palm?.(
              owner.localToWorld(frame.twoHands.palm(sign, carryPoint)),
              carryPole.set(sign * .54, -.73, -.39).applyQuaternion(turn),
            );
          }
          return;
        }
        // The courier carries on the left. The right arm can keep its
        // gait, wave independently or reach to receive the cone.
        if (frame.carry) {
          leftPalm(
            owner.localToWorld(carryPoint.copy(frame.carry.palm)),
            carryPole.set(.47, -.77, -.44).applyQuaternion(turn),
          );
          if (frame.carry.weight < 1)
            for (const { j, rotation } of left) j.quaternion.slerp(rotation, 1 - frame.carry.weight);
          frame.carry.grip(leftArm);
          if (!frame.wave) return;
        }
        const up = v(0, 1, 0).applyQuaternion(turn);
        const across = v(1, 0, 0).applyQuaternion(turn);
        turnJoint(neck, up, frame.look);
        turnJoint(waist, across, .092 * frame.reach);
        turnJoint(neck, across, .13 * frame.reach);
        const guide = frame.guide ?? 0;
        const weight = Math.min(1, Math.max(frame.wave, guide) + frame.reach);
        if (!weight) return;
        const hand = frame.reply
          ? v((-.155 + .68 * frame.sweep) * (frame.span ?? 1), 1.598, .507)
          : v(-.435 + frame.sweep, 1.64, .29);
        if (guide) {
          const a = frame.direction ?? 0;
          hand.lerp(v(-.184 + .482 * Math.sin(a), 1.297, .482 * Math.cos(a)), guide / (guide + frame.wave));
        }
        hand.lerp(v(-.183, 1.19, .485), frame.reach / (frame.reach + frame.wave + guide));
        for (const { sign, palm, grip } of chains) {
          const solve = frame.reply ? grip : palm;
          if (sign < 0 && solve) solve(owner.localToWorld(hand), v(-.53, -.75, -.44).applyQuaternion(turn));
        }
        for (const { j, rotation } of bones)
          if (j.name === 'armupR' || j.name === 'armloR') j.quaternion.slerp(rotation, 1 - weight);
        return;
      }
      if (frame.kind === 'protest') {
        // Look over the right shoulder, hold an open arm up after
        // the departing vehicle, then check the pavement to the left.
        const ease = (a: number, b: number) => T.MathUtils.smoothstep(frame.time, a, b);
        const look = ease(0, 0.39) - ease(1.05, 1.48);
        const gesture = ease(0.19, 0.68) - ease(0.96, 1.47);
        const turn = owner.getWorldQuaternion(new T.Quaternion());
        const up = v(0, 1, 0);
        turnJoint(waist, up, -0.48 * look);
        turnJoint(neck, up, -0.92 * look + 0.46 * (ease(1.14, 1.61) - ease(1.64, 1.98)));
        for (const { sign, palm } of chains) {
          if (!palm) continue;
          const hand = sign < 0 ? v(-0.49, 1.54 - 0.12 * ease(0.65, 1), 0.31) : v(0.49, 1.03, 0.13);
          palm(owner.localToWorld(hand), v(0.51 * sign, -0.7, -0.5).applyQuaternion(turn));
        }
        for (const { j, rotation } of bones) if (j.name.startsWith('arm')) j.quaternion.slerp(rotation, 1 - gesture);
        return;
      }
      if (frame.kind === 'coin') {
        // Keep the planted idle gait. Lead with the shoulder, counterbalance
        // with the left arm and keep the gaze near the musician's case.
        const pose = coinPose(frame.time);
        const turn = owner.getWorldQuaternion(new T.Quaternion());
        const up = v(0, 1, 0).applyQuaternion(turn);
        const across = v(1, 0, 0).applyQuaternion(turn);
        turnJoint(waist, up, pose.turn);
        turnJoint(waist, across, 0.113 * pose.bend);
        turnJoint(neck, up, -0.84 * pose.turn);
        turnJoint(neck, across, 0.126 * pose.bend);
        for (const { sign, grip, control } of chains) {
          if (!grip) continue;
          const wrist = owner.localToWorld(sign < 0 ? pose.wrist : pose.balance);
          grip(wrist, v(0.46 * sign, -0.73, -0.51).applyQuaternion(turn));
          worldPosition(control, wrist);
          if (sign < 0) {
            const local = control.parent!.getWorldQuaternion(new T.Quaternion()).invert().multiply(turn);
            control.quaternion.premultiply(local.clone().multiply(pose.rotation).multiply(local.invert()));
            // The hand's index, other fingers and thumb have separate joints.
            // Roll the coin off the tip instead of keeping a fixed fist.
            const acrossPalm = v(0, 0, 1).applyQuaternion(pose.rotation).applyQuaternion(turn);
            turnJoint(fingers[0], acrossPalm, -0.65 * pose.open);
            turnJoint(fingers[1], acrossPalm, -0.51 * pose.open);
            turnJoint(fingers[2], acrossPalm, 0.18 * pose.open);
          } else turnJoint(control, across, pose.turn);
        }
        for (const { j, before, rotation } of bones) {
          j.position.lerp(before, 1 - pose.weight);
          j.quaternion.slerp(rotation, 1 - pose.weight);
        }
        return;
      }
      const pose = targets(frame);
      const rotation = owner.getWorldQuaternion(new T.Quaternion());
      const axis = v(1, 0, 0).applyQuaternion(rotation),
        up = v(0, 1, 0).applyQuaternion(rotation);
      const shift = pose.hip.applyQuaternion(rotation);
      for (const joint of [waist, pelvis]) worldPosition(joint, pos(joint).add(shift));
      turnJoint(waist, axis, pose.pitch);
      turnJoint(waist, up, pose.twist);
      turnJoint(pelvis, up, -0.5 * pose.twist);
      turnJoint(neck, axis, frame.kind === 'fall' ? frame.tuck : -pose.pitch * 0.8);
      turnJoint(neck, up, -pose.twist * 0.78);
      if (frame.kind === 'driver') turnJoint(neck, up, frame.steer * 0.5);
      if (frame.kind === 'balloon') turnJoint(neck, up, frame.motion.look * 0.62);
      for (const chain of chains) {
        const { arm, sign } = chain;
        if (frame.kind === 'vault' && frame.running && !arm) continue;
        const { hand, foot, tilt } = pose.goal(sign);
        const point = owner.localToWorld(arm ? hand : foot);
        const pole = arm
          ? v(0.46 * sign, -0.73, -0.51)
          : frame.kind === 'takeBike' || frame.kind === 'car'
            ? frame.knee(sign)
            : v(0.095 * sign, 0, 1);
        pole.applyQuaternion(rotation);
        const seated = frame.kind === 'passenger';
        if (chain.palm && (frame.kind === 'fall' || frame.kind === 'vault' || frame.kind === 'takeBike' || frame.kind === 'car' || frame.kind === 'scull'))
          chain.palm(point, pole);
        else if (chain.grip && frame.kind !== 'strike' && frame.kind !== 'keeper') chain.grip(point, pole);
        else fitLimb(chain, point, pole);
        if (arm && (frame.kind === 'balloon' || frame.kind === 'driver' || seated)) {
          // Keep the palms on the rim as the elbows flex. For the driver
          // rotate around the slanted column as well as turning the wrist.
          worldPosition(chain.control, point);
          turnJoint(chain.control, axis, -Math.PI / 2);
          turnJoint(chain.control, v(0, 0, 1).applyQuaternion(rotation), (sign * Math.PI) / 2);
          turnJoint(chain.control, axis, frame.kind === 'driver' ? -0.085 : -0.17);
          if (frame.kind === 'driver') {
            // Wrap the fingers around the outside of the wheel with the
            // thumbs at the spokes. The two hands are sculpted differently.
            turnJoint(chain.control, v(0, 0, 1).applyQuaternion(rotation), sign > 0 ? -0.0915 : 0.0972);
            turnJoint(chain.control, up, sign > 0 ? 0.756 : -0.8643);
            turnJoint(chain.control, axis, (sign > 0 ? 0.07915 : -0.10077) - columnAngle(frame.helm));
            turnJoint(chain.control, columnAxis(frame.helm).applyQuaternion(rotation), frame.steer);
          }
        }
        if (!arm) {
          if (frame.kind === 'keeper') {
            const roll = v(0, 0, 1).applyQuaternion(rotation);
            turnJoint(chain.control, roll, frame.lean);
            turnJoint(chain.control, axis.clone().applyAxisAngle(roll, frame.lean), tilt);
          } else {
            turnJoint(chain.control, axis, tilt);
            if (frame.kind === 'car') {
              const roll = frame.goal(sign).roll;
              if (roll) turnJoint(chain.control, v(0, 0, 1).applyQuaternion(rotation), roll);
            }
            if (frame.kind === 'takeBike') turnJoint(chain.control, up, frame.footTurn(sign));
          }
        }
      }
      const weight = 'weight' in frame ? frame.weight ?? 1 : 1;
      if (weight < 1) {
        for (const { j, before, rotation } of bones) {
          j.position.lerp(before, 1 - weight);
          j.quaternion.slerp(rotation, 1 - weight);
        }
      }
    },
  };
}
