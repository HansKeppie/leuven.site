import { Group, MathUtils as M, Quaternion, Vector3 } from 'three';
import { bend, type StreetBike } from './pullCyclist.ts';

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const up = v(0, 1, 0),
  roll = v(0, 0, 1);

// The frame and rider share one skinned mesh. Keep its original bones
// and use an independent pavement transform for route and foot contacts.
export function cyclistWalk(bike: StreetBike, side: number, floor: (x: number, z: number) => number) {
  const { root, rider, torso, head, limbs } = bike;
  const walker = new Group();
  torso.getWorldPosition(walker.position);
  walker.position.y = floor(walker.position.x, walker.position.z);
  walker.rotation.y = Math.PI / 2 + root.rotation.y + side * 0.75;
  const feet = limbs.map(({ shoe }) => ({
    plant: shoe.getWorldPosition(new Vector3()),
    turn: shoe.getWorldQuaternion(new Quaternion()),
  }));
  let age = 0,
    swing = -1,
    phase = 0;
  const facing = new Quaternion().setFromAxisAngle(up, walker.rotation.y - Math.PI / 2);
  // A sloping bicycle can leave the torso angled across the kerb.
  // Unwind from those exact controls as the rider regains balance.
  const neutral = facing.clone().invert();
  const landing = rider.children.map((bone) => ({
    bone,
    offset: bone.getWorldPosition(new Vector3()).sub(walker.position).applyQuaternion(neutral),
    turn: neutral.clone().multiply(bone.getWorldQuaternion(new Quaternion())),
  }));
  const world = (x: number, y: number, z: number) => v(x, y, z).applyQuaternion(facing).add(walker.position);
  function update(dt: number, speed: number) {
    age += dt;
    const ease = (a: number, b: number) => M.smoothstep(age, a, b);
    const look = ease(0.13, 0.49) - ease(1.02, 1.38);
    const gesture = ease(0.08, 0.53) - ease(0.93, 1.46);
    const check = ease(0.84, 1.14) - ease(1.29, 1.75);
    facing.setFromAxisAngle(up, walker.rotation.y - Math.PI / 2);
    const inverse = root.quaternion.clone().invert();
    rider.position.copy(walker.position).sub(root.position).applyQuaternion(inverse);
    rider.quaternion.copy(inverse).multiply(facing);
    root.boundingSphere!.radius = rider.position.length() + 3.2;
    const local = (p: Vector3) => p.clone().sub(walker.position).applyQuaternion(facing.clone().invert());

    // Hold each shoe at its last actual world contact through a step,
    // a change of heading, or a pause to let another pedestrian pass.
    const stride = M.clamp(speed * 0.172, 0, 0.247);
    const goals = limbs.map(({ sign }) => {
      const p = world(stride, 0, sign * 0.117);
      p.y = floor(p.x, p.z) + 0.09;
      return p;
    });
    if (swing < 0 && age > 1.43) {
      const gap = feet.map((foot, i) => foot.plant.distanceTo(goals[i]));
      if (Math.max(...gap) > (stride ? 0.19 : 0.11)) {
        swing = gap[0] > gap[1] ? 0 : 1;
        phase = 0;
      }
    }
    const ankles = feet.map((foot, i) => {
      const shoe = limbs[i].shoe;
      const p = foot.plant.clone();
      const rot = foot.turn.clone();
      if (swing === i) {
        phase = Math.min(1, phase + dt / (speed > 0.2 ? 0.34 : 0.26));
        const weight = M.smoothstep(phase, 0, 1);
        p.lerp(goals[i], weight);
        const lift = 0.085 * Math.sin(phase * Math.PI);
        p.y += lift;
        rot.slerp(facing, weight);
        if (phase === 1) {
          foot.plant.copy(p);
          foot.turn.copy(rot);
          swing = -1;
        }
      }
      shoe.quaternion.copy(facing).invert().multiply(rot);
      return local(p);
    });
    const hip = torso.position;
    hip.set(0, 0.918 + 0.013 * Math.sin(age * 3.5) - 0.035 * look, 0.021 * side * check);
    for (const [i, foot] of ankles.entries()) {
      const across = foot.z - hip.z - limbs[i].sign * 0.112;
      const reach = Math.sqrt(Math.max(0, 0.845 ** 2 - foot.x ** 2 - across ** 2));
      hip.y = Math.min(hip.y, foot.y + reach);
    }
    const body = torso.quaternion
      .setFromAxisAngle(up, side * (0.25 * look - 0.13 * check))
      .multiply(new Quaternion().setFromAxisAngle(roll, 0.33 - 0.11 * look));
    const onCoat = (x: number, y: number, z: number) => v(x, y, z).applyQuaternion(body).add(hip);
    head.position.copy(onCoat(0.237, 0.588, 0));
    head.quaternion
      .copy(body)
      .multiply(
        new Quaternion().setFromAxisAngle(up, side * (0.48 * (1 - ease(0.85, 1.29)) + 0.26 * look - 0.47 * check)),
      )
      .multiply(new Quaternion().setFromAxisAngle(roll, -0.28 + 0.14 * look - 0.19 * check));

    for (const [i, { sign, shoe, upper, lower, arm, forearm, palm }] of limbs.entries()) {
      upper.position.copy(hip).add(v(0, 0, sign * 0.112));
      const leg = bend(upper.position, ankles[i], v(1, 0, sign * 0.15), 0.423, 0.423);
      upper.quaternion.copy(leg.upper);
      lower.position.copy(leg.hinge);
      lower.quaternion.copy(leg.lower);
      shoe.position.copy(leg.tip);
      arm.position.copy(onCoat(0.197, 0.424, sign * 0.181));
      const wave = sign === side ? v(0.283, 0.126, 0.278 * sign) : v(0.322, -0.243, sign * 0.252);
      const hand = v(
        0.074 + 0.42 * M.clamp(ankles[1 - i].x - ankles[i].x, -0.51, 0.51) * ease(1.38, 1.85),
        -0.487,
        sign * 0.078,
      )
        .lerp(wave, gesture)
        .add(arm.position);
      const elbow = bend(arm.position, hand, v(-0.75, -0.24, 0.55 * sign), 0.263, 0.255);
      arm.quaternion.copy(elbow.upper);
      forearm.position.copy(elbow.hinge);
      forearm.quaternion.copy(elbow.lower);
      palm?.quaternion.copy(elbow.lower);
    }
    if (age < 0.39) {
      const remaining = 1 - ease(0, 0.39);
      for (const { bone, offset, turn } of landing) {
        bone.position.lerp(offset, remaining);
        bone.quaternion.slerp(turn, remaining);
      }
    }
    // During the handover from the pull, the elbow position blends
    // linearly but the arm rotates in an arc. Follow its actual endpoint.
    for (const { forearm, palm } of limbs)
      palm?.position.set(0, -0.255, 0).applyQuaternion(forearm.quaternion).add(forearm.position);
  }
  return { root: walker, update };
}
