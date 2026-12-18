import type { TurnSteps } from './greetingFeet.ts';
import { landingWeight } from './jump.ts';
import type { ChairStep } from './chairMotion.ts';
import type { StairFrame } from './churchStairs.ts';
import * as T from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { ridingWrist, maxSteer, pedalFoot } from './cycleFit.ts';
import { stances, type BoardWeights } from './boardStance.ts';

// Distance travelled between landings of the same shoe. At full speed each
// stance lasts 110 ms and the two feet together make 4.18 landings per second.
export const survivorRunStride = 3.35,
  survivorWalkStride = 1.53;
const xAxis = new T.Vector3(1, 0, 0);
const sides = ['L', 'R'] as const;
const joints = [
  'waist',
  'pelvis',
  ...sides.flatMap((side) => ['legup', 'leglo', 'ikfoot', 'armup', 'armlo', 'ikhand'].map((joint) => joint + side)),
];
type Knot = readonly [phase: number, value: number, tangent: number];

export function curve(phase: number, keys: readonly Knot[]) {
  const end = keys.findIndex(([time]) => time > phase);
  if (end < 1) return keys[keys.length - 1][1];
  const [start, a, slopeA] = keys[end - 1];
  const [stop, b, slopeB] = keys[end];
  const width = stop - start,
    t = (phase - start) / width;
  const u = 1 - t;
  return u * u * ((1 + 2 * t) * a + t * width * slopeA) + t * t * ((3 - 2 * t) * b - u * width * slopeB);
}

// The flat stance segment moves backwards by exactly the actor's travel.
// Beyond toe-off the heel folds up before the knee brings the foot through.
const runReach: Knot[] = [
  [0, 0.32, -survivorRunStride],
  [0.23, 0.32 - 0.23 * survivorRunStride, -survivorRunStride],
  [0.34, -0.59, 0],
  [0.59, -0.23, 2.9],
  [0.84, 0.385, 0.85],
  [0.91, 0.415, 0],
  [1, 0.32, -survivorRunStride],
];
const runClearance: Knot[] = [
  [0, 0, 0],
  [0.23, 0, 0],
  [0.43, 0.29, 0.8],
  [0.54, 0.33, 0],
  [0.82, 0.095, -0.78],
  [1, 0, 0],
];
const runRoll: Knot[] = [
  [0, -0.13, 1.1],
  [0.075, 0, 0.4],
  [0.15, 0.12, 3.5],
  [0.29, 0.98, 3.1],
  [0.4, 1.15, 0],
  [0.61, 0.52, -4.5],
  [0.82, -0.19, -0.5],
  [0.9, -0.2, 0],
  [1, -0.13, 1.1],
];

// A brisk walk has a brief double-support period. The heel rolls onto a
// flat sole, then the toe stays down until the other foot has taken over.
const walkReach: Knot[] = [
  [0, 0.336, -survivorWalkStride],
  [0.54, 0.336 - 0.54 * survivorWalkStride, -survivorWalkStride],
  [0.61, -0.542, 0],
  [0.79, -0.054, 3.92],
  [0.95, 0.37, 0],
  [1, 0.336, -survivorWalkStride],
];
const walkClearance: Knot[] = [
  [0, 0, 0],
  [0.54, 0, 0],
  [0.67, 0.067, 0],
  [0.81, 0.058, -0.12],
  [1, 0, 0],
];
const walkRoll: Knot[] = [
  [0, -0.19, 1.15],
  [0.11, 0, 0],
  [0.33, 0, 0],
  [0.54, 0.59, 3.1],
  [0.63, 0.73, 0],
  [0.83, -0.045, -2.35],
  [0.94, -0.232, 0],
  [1, -0.19, 1.15],
];

function rotateTowards(bone: T.Object3D, from: T.Vector3, to: T.Vector3) {
  const parent = bone.parent!.getWorldQuaternion(new T.Quaternion());
  const turn = new T.Quaternion().setFromUnitVectors(from.normalize(), to.normalize());
  bone.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent));
}

export function worldPosition(bone: T.Object3D, target: T.Vector3) {
  bone.position.copy(bone.parent!.worldToLocal(target.clone()));
}

export function turnJoint(bone: T.Object3D, axis: T.Vector3, angle: number) {
  const parent = bone.parent!.getWorldQuaternion(new T.Quaternion());
  const turn = new T.Quaternion().setFromAxisAngle(axis, angle);
  bone.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent));
}

function twist(bone: T.Object3D, yaw: number) {
  turnJoint(bone, new T.Vector3(0, 1, 0), yaw);
}

// The hand controllers sit under the rig master. Capture the fitted pose
// before moving a shoulder, then restore it relative to the moving cuff.
function wristPose(forearm: T.Object3D, hand: T.Object3D) {
  const offset = forearm.worldToLocal(hand.getWorldPosition(new T.Vector3()));
  const grip = forearm
    .getWorldQuaternion(new T.Quaternion())
    .invert()
    .multiply(hand.getWorldQuaternion(new T.Quaternion()));
  return () => {
    worldPosition(hand, forearm.localToWorld(offset.clone()));
    hand.quaternion
      .copy(hand.parent!.getWorldQuaternion(new T.Quaternion()).invert())
      .multiply(forearm.getWorldQuaternion(new T.Quaternion()))
      .multiply(grip);
  };
}

// Blending the independent controllers moves hands in a straight line
// while sleeves follow an arc. Fit the grip after mixing during a fade.
export function fitWrists(figure: T.Object3D) {
  const fits = sides.map((side) =>
    wristPose(figure.getObjectByName('armlo' + side)!, figure.getObjectByName('ikhand' + side)!),
  );
  return () => {
    for (const fit of fits) fit();
  };
}

// Over a heel-to-toe roll the lowest tread point has zero road velocity
// when the ankle moves forward by its height times the change in angle.
function shoeSupport(shoe: T.SkinnedMesh, ankle: T.Vector3) {
  const offsets: T.Vector3[] = [];
  for (let i = 0; i < shoe.geometry.attributes.position.count; i++) {
    const v = shoe.localToWorld(shoe.getVertexPosition(i, new T.Vector3()));
    if (v.x > 0 === ankle.x > 0) offsets.push(v.sub(ankle));
  }
  const increment = 0.025,
    minAngle = -0.25;
  const heights: number[] = [],
    travel: number[] = [];
  for (let i = 0; i <= 60; i++) {
    const angle = minAngle + i * increment;
    const sin = Math.sin(angle),
      cos = Math.cos(angle);
    let height = -Infinity;
    for (const v of offsets) height = Math.max(height, sin * v.z - cos * v.y);
    heights.push(height);
    travel.push(i === 0 ? 0 : travel[i - 1] + (increment * (heights[i - 1] + height)) / 2);
  }
  return (angle: number) => {
    const index = (angle - minAngle) / increment,
      i = Math.floor(index);
    return {
      height: T.MathUtils.lerp(heights[i], heights[i + 1], index - i),
      advance: T.MathUtils.lerp(travel[i], travel[i + 1], index - i) - travel[10],
    };
  };
}

// Measure the two links in the neutral pose. Preserve the joint's
// original local axis when it points toward the hand or shoe control.
export function limb(base: T.Object3D, hinge: T.Object3D, control: T.Object3D) {
  const pos = (j: T.Object3D) => j.getWorldPosition(new T.Vector3());
  const mid = pos(hinge),
    end = pos(control);
  return {
    base,
    hinge,
    control,
    upper: pos(base).distanceTo(mid),
    lower: mid.distanceTo(end),
    tip: end.sub(mid).applyQuaternion(hinge.getWorldQuaternion(new T.Quaternion()).invert()),
  };
}

export function fitLimb(chain: ReturnType<typeof limb>, target: T.Vector3, pole: T.Vector3) {
  const { base, hinge, control, upper, lower, tip } = chain;
  const root = base.getWorldPosition(new T.Vector3()),
    mid = hinge.getWorldPosition(new T.Vector3());
  const forward = target.clone().sub(root);
  const distance = T.MathUtils.clamp(forward.length(), Math.abs(upper - lower) + 0.0001, upper + lower - 0.0001);
  forward.normalize();
  pole.addScaledVector(forward, -pole.dot(forward)).normalize();
  const along = (upper ** 2 - lower ** 2 + distance ** 2) / (2 * distance);
  const bent = forward.multiplyScalar(along).addScaledVector(pole, Math.sqrt(Math.max(0, upper ** 2 - along ** 2)));
  rotateTowards(base, mid.sub(root), bent);
  rotateTowards(
    hinge,
    tip.clone().applyQuaternion(hinge.getWorldQuaternion(new T.Quaternion())),
    target.clone().sub(hinge.getWorldPosition(mid)),
  );
  worldPosition(control, target);
}

/** Solve at game scale once, then share the sampled tracks across walkers. */
export function survivorGait(source: T.Object3D, idle: T.AnimationClip, gait: 'Walk' | 'Run') {
  const run = gait === 'Run';
  const reach = run ? runReach : walkReach,
    clearance = run ? runClearance : walkClearance,
    roll = run ? runRoll : walkRoll;
  if (
    !(source.getObjectByName('CanvasCourtShoes') instanceof T.SkinnedMesh) ||
    !joints.every((name) => source.getObjectByName(name) instanceof T.Bone)
  )
    return;
  const rig = clone(source);
  rig.scale.setScalar(0.54);
  const mixer = new T.AnimationMixer(rig);
  mixer.clipAction(idle).play();
  mixer.update(0);
  rig.updateMatrixWorld(true);
  const joint = (name: string) => rig.getObjectByName(name)!;
  const pos = (bone: T.Object3D) => bone.getWorldPosition(new T.Vector3());
  const waist = joint('waist'),
    pelvis = joint('pelvis');
  const legs = sides.map((side) => {
    const thigh = joint('legup' + side),
      shin = joint('leglo' + side),
      control = joint('ikfoot' + side);
    const ankle = pos(control);
    const shoe = joint('CanvasCourtShoes') as T.SkinnedMesh;
    return { ...limb(thigh, shin, control), ankle, support: shoeSupport(shoe, ankle) };
  });
  const arms = sides.map((side) => {
    const shoulder = joint('armup' + side),
      elbow = joint('armlo' + side),
      hand = joint('ikhand' + side);
    return { shoulder, elbow, hand, fit: wristPose(elbow, hand) };
  });
  const driven = [
    waist,
    pelvis,
    joint('neck'),
    ...legs.flatMap((leg) => [leg.base, leg.hinge, leg.control]),
    ...arms.flatMap(({ shoulder, elbow, hand }) => [shoulder, elbow, hand]),
  ];
  const states = driven.map((bone) => ({
    bone,
    position: bone.position.clone(),
    rotation: bone.quaternion.clone(),
    origin: pos(bone),
    positions: [] as number[],
    rotations: [] as number[],
  }));
  const times = [];
  for (let frame = 0; frame <= 48; frame++) {
    const phase = (frame % 48) / 48;
    times.push(frame / 48);
    for (const { bone, position, rotation } of states) {
      bone.position.copy(position);
      bone.quaternion.copy(rotation);
    }
    const wave = Math.PI * 2 * phase;
    const transfer = Math.sin(wave + (run ? 0.65 : 0));
    const offset = run
      ? new T.Vector3(0.013 * transfer, -0.12 - 0.035 * Math.cos(2 * wave - 1.4), 0.032)
      : new T.Vector3(0.028 * transfer, -0.061 - 0.033 * Math.cos(2 * wave - 0.48), 0.004);
    for (const state of states.slice(0, 2)) worldPosition(state.bone, state.origin.clone().add(offset));
    // The advancing hip rotates opposite the shoulders. Counter-rotate
    // the neck so the eyes stay on the path through the weight transfer.
    const lead = Math.cos(wave + (run ? 0.47 : -0.12));
    const yaw = (run ? 0.15 : 0.096) * lead;
    const pitch = run ? 0.214 + 0.025 * Math.cos(2 * wave) : 0.064 + 0.011 * Math.cos(2 * wave);
    twist(pelvis, -(run ? 0.104 : 0.115) * lead);
    twist(waist, yaw);
    turnJoint(waist, xAxis, pitch);
    turnJoint(waist, new T.Vector3(0, 0, 1), -0.022 * transfer);
    twist(joint('neck'), -0.82 * yaw);
    turnJoint(joint('neck'), xAxis, -0.74 * pitch);
    for (const [i, { shoulder, elbow, fit }] of arms.entries()) {
      const swing = (i ? -1 : 1) * Math.cos(wave + (run ? 0.36 : -0.26));
      turnJoint(shoulder, xAxis, run ? 0.09 + 0.656 * swing : 0.056 + 0.335 * swing);
      turnJoint(elbow, xAxis, run ? -1.21 + 0.18 * swing : -0.157 + 0.112 * swing);
      fit();
    }
    for (const [index, leg] of legs.entries()) {
      const p = (phase + index * 0.5) % 1;
      const angle = curve(p, roll);
      const { height, advance } = leg.support(angle);
      const ankle = new T.Vector3(
        leg.ankle.x * (run ? 0.66 : 0.75),
        curve(p, clearance) + height,
        curve(p, reach) + advance,
      );
      fitLimb(leg, ankle, new T.Vector3(0, 0, 1));
      const parent = leg.control.parent!.getWorldQuaternion(new T.Quaternion());
      leg.control.quaternion.premultiply(
        parent.clone().invert().multiply(new T.Quaternion().setFromAxisAngle(xAxis, angle)).multiply(parent),
      );
    }
    for (const state of states) {
      state.positions.push(...state.bone.position.toArray());
      state.rotations.push(...state.bone.quaternion.toArray());
    }
  }
  const tracks: T.KeyframeTrack[] = [];
  for (const { bone, positions, rotations } of states) {
    tracks.push(new T.VectorKeyframeTrack(bone.name + '.position', times, positions));
    tracks.push(new T.QuaternionKeyframeTrack(bone.name + '.quaternion', times, rotations));
  }
  // Keep the idle take's bind offsets on the rest of the independently
  // exported controls. The runtime still poses the grip and gaze after mixing.
  const animated = new Set(tracks.map((track) => track.name));
  for (const track of idle.tracks) {
    if (animated.has(track.name)) continue;
    const rest = track.clone();
    rest.times = new Float32Array([0]);
    rest.values = track.values.slice(0, track.getValueSize());
    tracks.push(rest);
  }
  mixer.stopAllAction();
  mixer.uncacheRoot(rig);
  return new T.AnimationClip(gait, 1, tracks);
}

function seatTarget(
  seat: number,
  size: number,
  reading: boolean,
  bench: boolean,
  arm: boolean,
  side: number,
  b: number,
  t: number,
) {
  // Rest the ball of the foot on the floor when a shorter lower leg
  // cannot reach with a flat sole. Measure the support from the toe arc.
  const ratio = size / 1.019;
  const heel = !arm ? Math.max(0, (seat + 0.053 * size - b - 0.037 * ratio) / (0.214 * ratio)) : 0;
  // Alternate a small gesture over the table with resting on the lap.
  const gesture = arm ? Math.sin(Math.PI * T.MathUtils.clamp((t - (side > 0 ? 0.14 : 0.61)) / 0.27, 0, 1)) ** 2 : 0;
  const sole = Math.max(
    0.037 * Math.cos(heel) + 0.214 * Math.sin(heel),
    0.031 * Math.cos(heel) + 0.245 * Math.sin(heel),
  );
  const target = arm
    ? new T.Vector3(
        ((bench ? 0.15 : 0.172) - gesture * 0.036) * side,
        (reading ? 0.973 : bench ? 0.78 : 0.9) + gesture * (reading ? 0.04 : 0.075),
        (bench ? 0.155 : reading ? 0.282 : 0.341) - gesture * 0.041,
      )
    : new T.Vector3(0.107 * side, sole * ratio, 0.313 + side * 0.009);
  return { target, heel };
}

/** Pose the two-link arm and leg chains in the harness, pedalling or on a terrace chair, in player-local metres.
 * The hands and shoes use independent IK controllers on the exported rig. */
export function activityClip(source: T.Object3D, idle: T.AnimationClip, activity: string, size = 1.019) {
  const rig = clone(source);
  rig.scale.setScalar(0.54 * size);
  const mixer = new T.AnimationMixer(rig);
  mixer.clipAction(idle).play();
  mixer.update(0);
  const dining = activity === 'diner',
    reading = activity === 'reader',
    bench = activity === 'bench',
    furniture = dining || reading || bench,
    seated = activity === 'seated' || furniture,
    cycling = activity === 'cycle',
    skating = Object.hasOwn(stances, activity);
  const position = (o: T.Object3D) => o.getWorldPosition(new T.Vector3());
  // The hand and foot controllers stay in world space. Capture the segment
  // lengths before lowering the body so the IK solver preserves the limbs.
  const chains = sides.flatMap((s) =>
    [true, false].map((arm) => {
      const joint = (name: string) => rig.getObjectByName(name + s)!;
      const upper = joint(arm ? 'armup' : 'legup'),
        lower = joint(arm ? 'armlo' : 'leglo'),
        control = joint(arm ? 'ikhand' : 'ikfoot');
      const bend = position(lower);
      const tip = position(control).sub(bend).applyQuaternion(lower.getWorldQuaternion(new T.Quaternion()).invert());
      const fit = (skating || furniture || cycling) && arm ? wristPose(lower, control) : undefined;
      return {
        arm,
        upper,
        lower,
        control,
        tip,
        fit,
        side: Math.sign(position(upper).x),
        a: position(upper).distanceTo(bend),
        b: bend.distanceTo(position(control)),
      };
    }),
  );
  const seat = reading ? 0.495 : bench ? 0.485 : 0.466;
  const { flex, drive, carve } = stances[activity as keyof BoardWeights] ?? stances.board;
  if (skating) {
    // Turn the hips across the deck but keep the gaze down the street.
    for (const name of ['waist', 'pelvis']) {
      const bone = rig.getObjectByName(name)!;
      worldPosition(
        bone,
        position(bone).add(
          new T.Vector3(-0.035 - 0.042 * flex + 0.048 * carve, -0.084 - 0.114 * flex, 0.041 + 0.078 * drive),
        ),
      );
      twist(bone, name === 'waist' ? 0.93 - 0.19 * flex + 0.1 * carve : 1.24);
      if (name === 'waist') {
        turnJoint(bone, xAxis, 0.14 * flex + 0.19 * drive);
        turnJoint(bone, new T.Vector3(0, 0, 1), -0.06 * carve - 0.067 * flex);
      }
    }
    const neck = rig.getObjectByName('neck')!;
    twist(neck, -0.35 + 0.11 * flex);
    turnJoint(neck, xAxis, -0.1 * flex - 0.14 * drive);
    twist(rig.getObjectByName('head')!, -0.54 + 0.08 * flex + 0.18 * carve);
  } else if (seated || cycling) {
    const hip = position(rig.getObjectByName('legupL')!);
    const hipY = cycling ? 0.951 : furniture ? seat + 0.066 * size : 0.493;
    const hipZ = cycling ? -0.16 : -0.035;
    for (const name of ['waist', 'pelvis']) {
      const bone = rig.getObjectByName(name)!;
      worldPosition(bone, position(bone).add(new T.Vector3(0, hipY - hip.y, hipZ - hip.z)));
      if (name === 'waist') {
        const parent = bone.parent!.getWorldQuaternion(new T.Quaternion());
        const lean = new T.Quaternion().setFromAxisAngle(
          xAxis,
          cycling ? 0.384 : reading ? 0.24 : bench ? 0.045 : 0.135,
        );
        bone.quaternion.premultiply(parent.clone().invert().multiply(lean).multiply(parent));
      }
    }
  }
  const tracks: T.KeyframeTrack[] = [];
  if (seated || cycling || skating)
    for (const name of skating ? ['waist', 'pelvis', 'neck', 'head'] : ['waist', 'pelvis']) {
      const bone = rig.getObjectByName(name)!;
      tracks.push(new T.VectorKeyframeTrack(name + '.position', [0], bone.position.toArray()));
      tracks.push(new T.QuaternionKeyframeTrack(name + '.quaternion', [0], bone.quaternion.toArray()));
    }
  for (const { arm, upper, lower, control, side, a, b, tip: restTip, fit } of chains) {
    // Hands stay at the grips. Sample the knee pose around the same 153 mm
    // cranks as the bicycle. The shoe's ball sits ahead of the ankle.
    const frames = cycling ? (arm ? 16 : 60) : furniture && arm ? 36 : 0;
    const times = [];
    const bones = [upper, lower, control].map((bone) => ({
      bone,
      p: bone.position.clone(),
      q: bone.quaternion.clone(),
      position: [] as number[],
      rotation: [] as number[],
    }));
    for (let i = 0; i <= frames; i++) {
      const t = frames ? i / frames : 0;
      times.push(furniture ? t * 6 : t);
      for (const { bone, p, q } of bones) {
        bone.position.copy(p);
        bone.quaternion.copy(q);
      }
      const phase = t * Math.PI * 2;
      const steer = (2 * t - 1) * maxSteer;
      const shoe = cycling && !arm ? pedalFoot(side, phase) : undefined;
      const base = position(upper),
        bend = position(lower),
        end = position(control);
      // Stagger the feet over the two wider sections of grip tape. The
      // front foot toes forward and the trailing shoe sits across the deck.
      const footAngle = side > 0 ? 1.52 : 0.92;
      const sitter = furniture ? seatTarget(seat, size, reading, bench, arm, side, b, t) : undefined;
      const target = skating
        ? arm
          ? new T.Vector3(
              0.174 + side * (0.19 + 0.038 * flex) - 0.175 * carve,
              0.89 - side * 0.017 + side * (0.175 * carve - 0.062 * drive) + 0.092 * flex,
              0.086 - side * (0.382 + 0.146 * flex) + 0.049 * drive,
            )
          : new T.Vector3(-0.097 * Math.sin(footAngle), 0.038, -0.226 * side - 0.097 * Math.cos(footAngle))
        : cycling
          ? arm
            ? ridingWrist(side, steer)
            : shoe!.target
          : seated
            ? (sitter?.target ??
              (arm
                ? new T.Vector3(0.13 * side, 0.851, 0.46)
                : new T.Vector3(0.135 * side, 0.089, 0.315)))
            : arm
              ? new T.Vector3(side * 0.371, 1.59, 0.05)
              : new T.Vector3(0.13 * side, 0.48, 0.41);
      const forward = target.clone().sub(base);
      const distance = T.MathUtils.clamp(forward.length(), Math.abs(a - b) + 0.0001, a + b - 0.0001);
      forward.normalize();
      target.copy(base).addScaledVector(forward, distance);
      const pole = skating
        ? arm
          ? new T.Vector3(-0.57, -0.65, -0.19)
          : new T.Vector3(1, 0, side > 0 ? -0.1 : 0.62)
        : seated && arm
          ? new T.Vector3(0.26 * side, -0.66, -0.46)
          : arm
            ? new T.Vector3(0.53 * side, -0.52, -0.65)
            : new T.Vector3(0, 0, 1);
      pole.addScaledVector(forward, -pole.dot(forward)).normalize();
      const along = (a * a - b * b + distance ** 2) / (2 * distance);
      const hinge = base
        .clone()
        .addScaledVector(forward, along)
        .addScaledVector(pole, Math.sqrt(Math.max(0, a * a - along * along)));
      const tip =
        skating || furniture || cycling
          ? restTip.clone()
          : end.sub(bend).applyQuaternion(lower.getWorldQuaternion(new T.Quaternion()).invert());
      rotateTowards(upper, bend.sub(base), hinge.clone().sub(base));
      rotateTowards(
        lower,
        tip.applyQuaternion(lower.getWorldQuaternion(new T.Quaternion())),
        target.clone().sub(position(lower)),
      );
      if (fit) fit();
      else {
        worldPosition(control, target);
        if (skating) twist(control, footAngle);
        if (shoe) turnJoint(control, xAxis, shoe.pitch);
        if (sitter?.heel) turnJoint(control, xAxis, sitter.heel);
      }
      for (const { bone, position, rotation } of bones) {
        position.push(...bone.position.toArray());
        rotation.push(...bone.quaternion.toArray());
      }
    }
    for (const { bone, position, rotation } of bones) {
      tracks.push(new T.VectorKeyframeTrack(bone.name + '.position', times, position));
      tracks.push(new T.QuaternionKeyframeTrack(bone.name + '.quaternion', times, rotation));
    }
  }
  if (cycling) {
    // Lift the rider's gaze out of the forward lean, looking through turns.
    const neck = rig.getObjectByName('neck')!,
      base = neck.quaternion.clone();
    const values: number[] = [];
    for (const steer of [-maxSteer, 0, maxSteer]) {
      neck.quaternion.copy(base);
      turnJoint(neck, xAxis, -0.305);
      twist(neck, steer * 0.82);
      values.push(...neck.quaternion.toArray());
    }
    tracks.push(new T.QuaternionKeyframeTrack('neck.quaternion', [0, 0.5, 1], values));
  }
  if (furniture) {
    const neck = rig.getObjectByName('neck')!,
      base = neck.quaternion.clone();
    const values: number[] = [];
    for (const [pitch, yaw] of [
      [0, 0],
      [0.025, -0.09],
      [0.025, -0.09],
      [0.091, 0.028],
      [0.015, 0.15],
      [0, 0],
    ]) {
      neck.quaternion.copy(base);
      turnJoint(neck, xAxis, (reading ? 0.26 : bench ? -0.065 : -0.04) + pitch);
      twist(neck, yaw * (reading ? 0.55 : 1));
      values.push(...neck.quaternion.toArray());
    }
    tracks.push(new T.QuaternionKeyframeTrack('neck.quaternion', [0, 1.35, 2.4, 3.15, 4.7, 6], values));
  }
  for (const track of idle.tracks) {
    if (tracks.some((t) => t.name === track.name)) continue;
    if (seated && track.name === 'head.quaternion') {
      const head = rig.getObjectByName('head')!;
      const values: number[] = [];
      for (const [pitch, turn] of [
        [0, 0],
        [0.09, 0.18],
        [0.13, 0.18],
        [-0.03, -0.05],
        [0.02, -0.18],
        [0, 0],
      ]) {
        const q = head.quaternion.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(pitch, turn, 0)));
        values.push(...q.toArray());
      }
      tracks.push(new T.QuaternionKeyframeTrack(track.name, [0, 1.3, 1.9, 2.7, 4.6, 6], values));
      continue;
    }
    const rest = track.clone();
    rest.times = new Float32Array([0]);
    rest.values = track.values.slice(0, track.getValueSize());
    tracks.push(rest);
  }
  mixer.stopAllAction();
  mixer.uncacheRoot(rig);
  return new T.AnimationClip(activity, seated ? 6 : 1, tracks);
}

// Sample pedal phase and fork angle independently. A rider can still
// steer while coasting or braking with the pedals at rest.
export function cycleClips(source: T.Object3D, idle: T.AnimationClip) {
  const legs = activityClip(source, idle, 'cycle');
  const bars = legs.tracks.filter((t) => /^(armup|armlo|ikhand|neck)/.test(t.name));
  legs.tracks = legs.tracks.filter((t) => !bars.includes(t));
  return [legs, new T.AnimationClip('steer', 1, bars)] as const;
}

/** Add a tuck and a landing on top of the current stride. The ankle
 * controllers keep their world contacts while the knees take the load. */
export function jumpPose(figure: T.Object3D, owner: T.Object3D) {
  const bone = (name: string) => figure.getObjectByName(name)!;
  const pos = (joint: T.Object3D) => joint.getWorldPosition(new T.Vector3());
  const waist = bone('waist'),
    pelvis = bone('pelvis'),
    neck = bone('neck');
  const shoe = bone('CanvasCourtShoes') as T.SkinnedMesh;
  const tread = [Infinity, Infinity];
  const vertex = new T.Vector3();
  for (let i = 0; i < shoe.geometry.attributes.position.count; i++) {
    shoe.getVertexPosition(i, vertex).applyMatrix4(shoe.matrixWorld);
    const side = vertex.x > 0 ? 0 : 1;
    tread[side] = Math.min(tread[side], vertex.y);
  }
  const legs = sides.map((side) => {
    const thigh = bone('legup' + side),
      shin = bone('leglo' + side),
      foot = bone('ikfoot' + side);
    const sole = pos(foot).y - tread[side === 'L' ? 0 : 1];
    return { ...limb(thigh, shin, foot), rest: foot.quaternion.clone(), home: pos(foot), sole };
  });
  const restHip = pos(legs[0].base).lerp(pos(legs[1].base), 0.5);
  const arms = sides.map((side) => ({ arm: bone('armup' + side), elbow: bone('armlo' + side) }));
  const saved = [...joints.map(bone), neck].map((joint) => ({ joint, p: new T.Vector3(), q: new T.Quaternion() }));
  let applied = false;
  return {
    restore() {
      if (!applied) return;
      for (const { joint, p, q } of saved) {
        joint.position.copy(p);
        joint.quaternion.copy(q);
      }
      applied = false;
    },
    plant(frame: StairFrame | ChairStep | TurnSteps) {
      for (const { joint, p, q } of saved) {
        p.copy(joint.position);
        q.copy(joint.quaternion);
      }
      applied = true;
      const forward = new T.Vector3(0, 0, 1).applyQuaternion(owner.quaternion);
      if ('sink' in frame) {
        // Set the hip from the cushion height, independently of the blend
        // between the standing and seated arm clips. Move both torso roots.
        const hips = pos(legs[0].base).lerp(pos(legs[1].base), 0.5);
        // The seat top is 0.4855 m above the boards. Allow 66 mm from
        // the clothing contact patch to the centre of the hip joint.
        const target = restHip.clone().lerp(new T.Vector3(0, 0.552, -0.035), frame.sink);
        const shift = owner.localToWorld(target).sub(hips);
        for (const joint of [waist, pelvis]) worldPosition(joint, pos(joint).add(shift));
        const right = xAxis.clone().applyQuaternion(owner.quaternion);
        turnJoint(waist, right, frame.lean);
        turnJoint(neck, right, -0.78 * frame.lean);
      }
      let lower = 0;
      const goals = legs.map((leg, i) => {
        let ankle;
        if ('aisle' in frame) {
          const { x, y, z, yaw, step, lift } = frame.feet[i], a = frame.aisle;
          ankle = leg.home.clone().applyAxisAngle(T.Object3D.DEFAULT_UP, a.yaw + Math.PI);
          ankle.add(new T.Vector3(a.x, a.y, a.z)).lerp(new T.Vector3(x, y + leg.sole + 0.002, z), step);
          ankle.y += lift;
          leg.control.quaternion.copy(leg.rest);
          const turn = yaw - a.yaw;
          const footYaw = a.yaw + step * Math.atan2(Math.sin(turn), Math.cos(turn));
          turnJoint(leg.control, T.Object3D.DEFAULT_UP, footYaw - frame.root.yaw);
        } else {
          const { x, y, z } = frame.feet[i];
          ankle = pos(leg.control).lerp(new T.Vector3(x, y + leg.sole + 0.002, z), frame.weight);
          leg.control.quaternion.slerp(leg.rest, frame.weight);
          if ('yaw' in frame) turnJoint(leg.control, T.Object3D.DEFAULT_UP, frame.feet[i].yaw - frame.yaw);
        }
        const span = pos(leg.base).sub(ankle);
        const reach = Math.sqrt(Math.max(0, (leg.upper + leg.lower - 0.001) ** 2 - span.x ** 2 - span.z ** 2));
        lower = Math.max(lower, span.y - reach);
        return ankle;
      });
      if (lower > 0) {
        for (const joint of [waist, pelvis]) worldPosition(joint, pos(joint).add(new T.Vector3(0, -lower, 0)));
      }
      legs.forEach((leg, i) => fitLimb(leg, goals[i], forward.clone()));
    },
    apply(phase: number, ground: (x: number, z: number) => number) {
      const { smoothstep, clamp } = T.MathUtils;
      const flight = smoothstep(phase, 0, 0.33) * (1 - smoothstep(phase, 0.64, 1));
      const tuck = Math.sin(Math.PI * clamp(phase, 0, 1)) ** 2;
      const load = landingWeight(phase);
      for (const { joint, p, q } of saved) {
        p.copy(joint.position);
        q.copy(joint.quaternion);
      }
      applied = true;
      const right = xAxis.clone().applyQuaternion(owner.quaternion);
      const forward = new T.Vector3(0, 0, 1).applyQuaternion(owner.quaternion);
      const shift = new T.Vector3(0, -0.045 * tuck - 0.16 * load, -0.067 * load).applyQuaternion(owner.quaternion);
      for (const joint of [waist, pelvis]) worldPosition(joint, pos(joint).add(shift));
      const pitch = 0.115 * tuck + 0.315 * load;
      turnJoint(waist, right, pitch);
      turnJoint(neck, right, -0.77 * pitch);
      for (const [i, { arm, elbow }] of arms.entries()) {
        turnJoint(arm, forward, (i ? -1 : 1) * (0.46 * flight + 0.29 * load));
        turnJoint(arm, right, (i ? -0.59 : 0.37) * flight + 0.52 * load);
        turnJoint(elbow, right, -0.45 * tuck - 0.21 * load);
      }
      const groundWeight = smoothstep(phase, 0.75, 0.995) * (1 - smoothstep(phase, 1.23, 1.48));
      const origin = groundWeight ? ground(owner.position.x, owner.position.z) : 0;
      let lower = 0;
      const ankles = legs.map((leg, i) => {
        const { control: foot, rest } = leg;
        const ankle = pos(foot);
        if (flight > 0) {
          const goal = owner.localToWorld(new T.Vector3(i ? -0.118 : 0.118, i ? 0.36 : 0.267, i ? -0.371 : 0.227));
          ankle.lerp(goal, flight);
          foot.quaternion.slerp(rest, flight);
          turnJoint(foot, right, (i ? 0.85 : 0.22) * flight);
        }
        if (groundWeight) {
          // Tilt the tread to the grade below the ankle, preserving its
          // heel-to-toe roll. Limit the tilt across abrupt changes of level.
          const h = ground(ankle.x, ankle.z);
          const ahead = ankle.clone().addScaledVector(forward, 0.15);
          const back = ankle.clone().addScaledVector(forward, -0.15);
          const grade = Math.atan2(ground(ahead.x, ahead.z) - ground(back.x, back.z), 0.3);
          turnJoint(foot, right, -clamp(grade, -0.22, 0.22) * groundWeight);
          ankle.y += clamp(h - origin, -0.12, 0.15) * groundWeight;
          // Lower the hips as a downhill step comes into reach. The shin
          // should never need to stretch to reach a foot on the lower side.
          const span = pos(leg.base).sub(ankle);
          const reach = Math.sqrt(Math.max(0, (leg.upper + leg.lower - 0.0002) ** 2 - span.x ** 2 - span.z ** 2));
          lower = Math.max(lower, span.y - reach);
        }
        return ankle;
      });
      if (lower > 0)
        for (const joint of [waist, pelvis]) worldPosition(joint, pos(joint).add(new T.Vector3(0, -lower, 0)));
      for (const [i, leg] of legs.entries()) fitLimb(leg, ankles[i], forward.clone());
    },
  };
}
