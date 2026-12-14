import * as T from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

// Distance travelled between landings of the same shoe. At full speed each
// stance lasts 110 ms and the two feet together make 4.18 landings per second.
export const survivorRunStride = 3.35;
const xAxis = new T.Vector3(1, 0, 0);
const sides = ['L', 'R'] as const;
const joints = [
  'waist',
  'pelvis',
  ...sides.flatMap((side) => ['legup', 'leglo', 'ikfoot', 'armup', 'armlo', 'ikhand'].map((joint) => joint + side)),
];
type Knot = readonly [phase: number, value: number, tangent: number];

// The exported arm take holds its last pose for the second half of Walk.
// Return along the original swing together with the independent wrist tracks.
export function completeWalkSwing(walk: T.AnimationClip) {
  for (const track of walk.tracks) {
    if (!/^(armup|armlo|ikhand)[LR]\./.test(track.name)) continue;
    const size = track.getValueSize();
    const frames = track.times.length;
    for (let i = 0; i < Math.floor(frames / 2); i++) {
      track.values.copyWithin((frames - 1 - i) * size, i * size, (i + 1) * size);
    }
  }
}

function curve(phase: number, keys: readonly Knot[]) {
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
const reach: Knot[] = [
  [0, 0.32, -survivorRunStride],
  [0.23, 0.32 - 0.23 * survivorRunStride, -survivorRunStride],
  [0.34, -0.59, 0],
  [0.59, -0.23, 2.9],
  [0.84, 0.385, 0.85],
  [0.91, 0.415, 0],
  [1, 0.32, -survivorRunStride],
];
const clearance: Knot[] = [
  [0, 0, 0],
  [0.23, 0, 0],
  [0.43, 0.29, 0.8],
  [0.54, 0.33, 0],
  [0.82, 0.095, -0.78],
  [1, 0, 0],
];
const roll: Knot[] = [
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

function rotateTowards(bone: T.Object3D, from: T.Vector3, to: T.Vector3) {
  const parent = bone.parent!.getWorldQuaternion(new T.Quaternion());
  const turn = new T.Quaternion().setFromUnitVectors(from.normalize(), to.normalize());
  bone.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent));
}

function worldPosition(bone: T.Object3D, target: T.Vector3) {
  bone.position.copy(bone.parent!.worldToLocal(target.clone()));
}

function twist(bone: T.Object3D, yaw: number) {
  const parent = bone.parent!.getWorldQuaternion(new T.Quaternion());
  const turn = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw);
  bone.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent));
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

/** Sample the original running cycle once for this asset, in metres at game scale. */
export function survivorRunClip(source: T.Object3D, idle: T.AnimationClip) {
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
    const hip = pos(thigh),
      knee = pos(shin),
      ankle = pos(control);
    const shoe = joint('CanvasCourtShoes') as T.SkinnedMesh;
    const support = shoeSupport(shoe, ankle);
    const shinLocal = ankle.clone().sub(knee).applyQuaternion(shin.getWorldQuaternion(new T.Quaternion()).invert());
    return {
      thigh,
      shin,
      control,
      ankle,
      support,
      shinLocal,
      upper: hip.distanceTo(knee),
      lower: knee.distanceTo(ankle),
    };
  });
  const arms = sides.map((side) => {
    const shoulder = joint('armup' + side),
      hand = joint('ikhand' + side);
    return { shoulder, hand, fit: wristPose(joint('armlo' + side), hand) };
  });
  const driven = [
    waist,
    pelvis,
    ...legs.flatMap((leg) => [leg.thigh, leg.shin, leg.control]),
    ...arms.flatMap(({ shoulder, hand }) => [shoulder, hand]),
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
    const offset = new T.Vector3(0.016 * Math.cos(wave), -0.12 - 0.035 * Math.cos(2 * wave - 1.4), 0.032);
    for (const state of states.slice(0, 2)) worldPosition(state.bone, state.origin.clone().add(offset));
    const tilt = new T.Quaternion().setFromEuler(
      new T.Euler(0.2 + 0.03 * Math.cos(2 * wave), 0.08 * Math.sin(wave), -0.025 * Math.cos(wave)),
    );
    const parent = waist.parent!.getWorldQuaternion(new T.Quaternion());
    waist.quaternion.premultiply(parent.clone().invert().multiply(tilt).multiply(parent));
    for (const [i, { shoulder, fit }] of arms.entries()) {
      const swing = new T.Quaternion().setFromAxisAngle(xAxis, (i ? -1 : 1) * 0.17 * Math.cos(wave + 0.65));
      const basis = shoulder.parent!.getWorldQuaternion(new T.Quaternion());
      shoulder.quaternion.premultiply(basis.clone().invert().multiply(swing).multiply(basis));
      fit();
    }
    for (const [index, leg] of legs.entries()) {
      const p = (phase + index * 0.5) % 1;
      const angle = curve(p, roll);
      const { height, advance } = leg.support(angle);
      const ankle = new T.Vector3(leg.ankle.x * 0.82, curve(p, clearance) + height, curve(p, reach) + advance);
      const hip = pos(leg.thigh),
        knee = pos(leg.shin);
      const forward = ankle.clone().sub(hip);
      const distance = Math.min(forward.length(), leg.upper + leg.lower - 0.0001);
      forward.normalize();
      const pole = new T.Vector3(0, 0, 1);
      pole.addScaledVector(forward, -pole.dot(forward)).normalize();
      const along = (leg.upper ** 2 - leg.lower ** 2 + distance ** 2) / (2 * distance);
      const bent = hip
        .clone()
        .addScaledVector(forward, along)
        .addScaledVector(pole, Math.sqrt(Math.max(0, leg.upper ** 2 - along ** 2)));
      rotateTowards(leg.thigh, knee.sub(hip), bent.clone().sub(hip));
      rotateTowards(
        leg.shin,
        leg.shinLocal.clone().applyQuaternion(leg.shin.getWorldQuaternion(new T.Quaternion())),
        ankle.clone().sub(pos(leg.shin)),
      );
      worldPosition(leg.control, ankle);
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
  return new T.AnimationClip('Run', 1, tracks);
}

/** Pose the two-link arm and leg chains in the harness, pedalling or on a terrace chair, in player-local metres.
 * The hands and shoes use independent IK controllers on the exported rig. */
export function activityClip(source: T.Object3D, idle: T.AnimationClip, activity: string) {
  const rig = clone(source);
  rig.scale.setScalar(0.54 * 1.019);
  const mixer = new T.AnimationMixer(rig);
  mixer.clipAction(idle).play();
  mixer.update(0);
  const zip = activity === 'zip',
    driver = activity === 'driver',
    seated = driver || activity === 'seated',
    cycling = activity === 'cycle',
    skating = activity === 'board',
    kicking = activity === 'kick',
    keeper = activity === 'keeper',
    football = keeper || kicking || activity === 'ready';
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
      const fit = skating && arm ? wristPose(lower, control) : undefined;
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
  if (skating) {
    // Turn the hips across the deck but keep the gaze down the street.
    for (const name of ['waist', 'pelvis']) {
      const bone = rig.getObjectByName(name)!;
      worldPosition(bone, position(bone).add(new T.Vector3(-0.035, -0.084, 0.041)));
      twist(bone, name === 'waist' ? 0.93 : 1.24);
    }
    twist(rig.getObjectByName('neck')!, -0.35);
    twist(rig.getObjectByName('head')!, -0.54);
  } else if (seated || cycling) {
    const hip = position(rig.getObjectByName('legupL')!);
    for (const name of ['waist', 'pelvis']) {
      const bone = rig.getObjectByName(name)!;
      worldPosition(
        bone,
        position(bone).add(new T.Vector3(0, (cycling ? 0.951 : 0.493) - hip.y, (cycling ? -0.16 : -0.035) - hip.z)),
      );
      if (name === 'waist') {
        const parent = bone.parent!.getWorldQuaternion(new T.Quaternion());
        const lean = new T.Quaternion().setFromAxisAngle(xAxis, cycling ? 0.384 : 0.135);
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
    const frames = kicking ? 24 : cycling && !arm ? 24 : 0;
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
      times.push(t);
      for (const { bone, p, q } of bones) {
        bone.position.copy(p);
        bone.quaternion.copy(q);
      }
      const phase = t * Math.PI * 2;
      const base = position(upper),
        bend = position(lower),
        end = position(control);
      // Accelerate the kicking foot from backswing through contact at
      // 0.288 s, then decelerate through the follow-through.
      const sweep = kicking ? Math.sin(Math.PI * Math.min(1, t / 0.451)) : 0;
      const swing = kicking ? Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.256) / 0.65))) : 0;
      const followThrough = kicking ? Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.413) / 0.537))) : 0;
      // Stagger the feet over the two wider sections of grip tape. The
      // front foot toes forward and the trailing shoe sits across the deck.
      const footAngle = side > 0 ? 1.52 : 0.92;
      const target = skating
        ? arm
          ? new T.Vector3(0.13 + side * 0.228, 0.925 - side * 0.034, 0.088 - side * 0.438)
          : new T.Vector3(-0.097 * Math.sin(footAngle), 0.038, -0.226 * side - 0.097 * Math.cos(footAngle))
        : football
          ? arm
            ? new T.Vector3(
                side * (keeper ? 0.582 : 0.278 + 0.336 * swing),
                keeper ? 1.093 : 0.801 + 0.285 * swing,
                keeper ? 0.355 : 0.156 + side * 0.363 * swing,
              )
            : keeper
              ? new T.Vector3(0.364 * side, 0.107, 0.173)
              : side < 0
                ? new T.Vector3(
                    -0.156,
                    0.098 + 0.47 * sweep + 0.591 * followThrough * followThrough,
                    0.083 - 0.772 * sweep + 0.791 * swing,
                  )
                : new T.Vector3(0.156, 0.097, 0.171)
          : cycling
            ? arm
              ? new T.Vector3(0.244 * side, 1.215, 0.315)
              : new T.Vector3(
                  0.144 * side,
                  0.369 + 0.153 * side * Math.cos(phase),
                  -0.084 + 0.153 * side * Math.sin(phase),
                )
            : seated
              ? arm
                ? driver
                  ? new T.Vector3(0.222 * side, 0.61, 0.44)
                  : new T.Vector3(0.13 * side, 0.851, 0.46)
                : new T.Vector3(0.135 * side, 0.089, 0.315)
              : arm
                ? new T.Vector3(side * (zip ? 0.306 : 0.371), zip ? 1.904 : 1.59, zip ? 0.088 : 0.05)
                : new T.Vector3(0.13 * side, zip ? 0.26 : 0.48, zip ? 0.16 : 0.41);
      const forward = target.clone().sub(base);
      const distance = T.MathUtils.clamp(forward.length(), Math.abs(a - b) + 0.0001, a + b - 0.0001);
      forward.normalize();
      target.copy(base).addScaledVector(forward, distance);
      const pole = skating
        ? arm
          ? new T.Vector3(-0.46, -0.5, -0.54 * side)
          : new T.Vector3(1, 0, side > 0 ? -0.1 : 0.62)
        : (seated || football) && arm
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
      const tip = skating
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
