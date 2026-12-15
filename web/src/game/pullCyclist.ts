import { MathUtils as M, Quaternion, Vector3 } from 'three';
import type { cyclist } from './cyclist.ts';

export type StreetBike = ReturnType<typeof cyclist>;
export type Plant = (forward: number, across: number, height: number) => Vector3;
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const down = v(0, -1, 0),
  xAxis = v(1, 0, 0),
  up = v(0, 1, 0),
  lateral = v(0, 0, 1);

// Keep the segment lengths constant as the skin bends around the joint.
// Solve towards an actual grip or foothold, keeping the knee outside
// the top tube as the trailing shoe comes across.
export function bend(origin: Vector3, end: Vector3, pole: Vector3, a: number, b: number) {
  const axis = end.clone().sub(origin);
  const d = M.clamp(axis.length(), Math.abs(a - b) + 0.001, a + b - 0.0001);
  axis.normalize();
  const along = (a * a + d * d - b * b) / (2 * d);
  pole.addScaledVector(axis, -pole.dot(axis)).normalize();
  const hinge = origin
    .clone()
    .addScaledVector(axis, along)
    .addScaledVector(pole, Math.sqrt(a * a - along * along));
  const tip = end.clone().sub(hinge).setLength(b).add(hinge);
  return {
    hinge,
    tip,
    upper: new Quaternion().setFromUnitVectors(down, hinge.clone().sub(origin).normalize()),
    lower: new Quaternion().setFromUnitVectors(down, tip.clone().sub(hinge).normalize()),
  };
}

export function pullCyclist(bike: StreetBike, side: number, ground: Plant) {
  const { rider, torso, head, limbs } = bike;
  // At the instant of contact a stopped rider may already have the
  // right toe down. Start from those exact controls, including the head.
  const initial = limbs.map(({ shoe, upper, lower }) => ({
    ankle: shoe.position.clone(),
    pitch: shoe.rotation.z,
    thigh: upper.position.clone(),
    knee: lower.position.clone(),
    upper: upper.quaternion.clone(),
    lower: lower.quaternion.clone(),
  }));
  const feet = [ground(-0.26, 0.68 * side, 0.09), ground(-0.76, 0.97 * side, 0.09)];
  const step = ground(-0.48, 1.31 * side, 0.09);
  return (time: number) => {
    const ease = (a: number, b: number) => M.smoothstep(time, a, b);
    const lift = ease(0.23, 0.52),
      pull = ease(0.31, 0.94),
      catchStep = ease(0.83, 1.36);
    const recover = ease(1.25, 2.13),
      look = ease(0.15, 0.42) - ease(0.55, 1.11);
    const unseat = ease(0.22, 0.88);
    // The frame banks towards the player. The upper body follows the
    // shoulder pull first, then the feet catch the rider's weight.
    rider.rotation.x = -bike.root.rotation.x;
    const hip = torso.position;
    hip.set(
      -0.139 - 0.15 * pull - 0.36 * catchStep + 0.07 * recover,
      1.019 + 0.092 * lift - 0.284 * ease(0.52, 0.92) - 0.055 * catchStep + 0.142 * recover,
      side * (0.61 * pull + 0.5 * catchStep + 0.035 * recover),
    );
    const first = feet[0].clone().lerp(step, ease(1.19, 1.63));
    first.y += 0.145 * Math.sin(Math.PI * ease(1.19, 1.63));
    const turn = side * (-0.33 * unseat + 1.08 * recover);
    const body = torso.quaternion
      .setFromAxisAngle(up, turn)
      .multiply(new Quaternion().setFromAxisAngle(xAxis, side * (0.34 * lift - 0.48 * catchStep + 0.14 * recover)))
      .multiply(new Quaternion().setFromAxisAngle(lateral, -0.29 * pull + 0.62 * recover));
    const ankles = limbs.map(({ sign }, i) => {
      const near = side === sign;
      const start = initial[i].ankle;
      if (near) {
        const t = ease(0.23, 0.86);
        const point = start.clone().lerp(first, t);
        point.z += side * 0.115 * Math.sin(t * Math.PI);
        point.y += 0.202 * Math.sin(t * Math.PI);
        return point;
      }
      // Bring the far shoe over the top tube in front of the saddle.
      // The child's seat on the ochre frame rules out a rearward sweep.
      const rise = ease(0.26, 0.66),
        pass = ease(0.49, 0.89),
        down = ease(0.78, 1.23);
      const point = start.clone().lerp(v(0.056, bike.style === 1 ? 0.852 : 0.922, -0.192 * side), rise);
      point.z += side * 0.55 * pass;
      return point.lerp(feet[1], down);
    });
    const thighs = limbs.map(({ sign }, i) =>
      initial[i].thigh
        .clone()
        .sub(v(-0.139, 1.019, 0))
        .lerp(v(0, 0, 0.112 * sign), unseat)
        .applyAxisAngle(up, turn),
    );
    // Keep a planted foot down as the other steps over an uneven kerb.
    for (const [i, offset] of thighs.entries()) {
      const delta = hip.clone().add(offset).sub(ankles[i]);
      const reach = Math.sqrt(Math.max(0, 0.845 ** 2 - delta.x ** 2 - delta.z ** 2));
      hip.y -= Math.max(0, delta.y - reach) * ease(0.3, 0.81);
    }
    const onCoat = (x: number, y: number, z: number) => v(x, y, z).applyQuaternion(body).add(hip);
    head.position.copy(onCoat(0.237, 0.588, 0));
    head.quaternion
      .copy(body)
      .multiply(new Quaternion().setFromAxisAngle(up, side * (-0.55 * look + 0.48 * recover)))
      .multiply(new Quaternion().setFromAxisAngle(lateral, 0.14 * pull - 0.42 * recover));
    for (const [i, { sign, shoe, upper, lower, arm, forearm, palm }] of limbs.entries()) {
      const near = sign === side;
      upper.position.copy(hip).add(thighs[i]);
      const sweep = near ? 0 : ease(0.24, 0.54) - ease(0.74, 1.1);
      const pole = v(1, 0.56 * sweep, sign * (0.15 + 0.58 * sweep)).applyAxisAngle(up, turn);
      const leg = bend(upper.position, ankles[i], pole, 0.423, 0.423);
      const release = ease(0.21, 0.39);
      upper.quaternion.copy(initial[i].upper).slerp(leg.upper, release);
      lower.position.copy(initial[i].knee).lerp(leg.hinge, release);
      lower.quaternion.copy(initial[i].lower).slerp(leg.lower, release);
      shoe.position.copy(initial[i].ankle).lerp(leg.tip, release);
      shoe.rotation.set(0, turn, initial[i].pitch * (1 - ease(0.23, 0.52)), 'YXZ');
      arm.position.copy(onCoat(0.197, 0.424, sign * 0.181));
      const free = ease(near ? 0.23 : 0.28, near ? 0.53 : 0.59);
      const bar = v(-0.11, 1.067, sign * 0.204)
        .applyQuaternion(bike.fork.quaternion)
        .add(bike.fork.position)
        .applyAxisAngle(xAxis, bike.root.rotation.x);
      const reach = v(near ? -0.24 : 0.28, near ? -0.12 : 0.04, sign * 0.39)
        .lerp(v(0.074, -0.487, sign * 0.078), recover)
        .applyAxisAngle(up, turn);
      const hand = bar.lerp(reach.add(arm.position), free);
      const elbow = bend(arm.position, hand, v(-0.75, -0.24, 0.55 * sign).applyAxisAngle(up, turn), 0.263, 0.255);
      arm.quaternion.copy(elbow.upper);
      forearm.position.copy(elbow.hinge);
      forearm.quaternion.copy(elbow.lower);
      if (palm) {
        palm.position.copy(elbow.tip);
        palm.quaternion.copy(bike.fork.quaternion).slerp(elbow.lower, free);
      }
    }
    return onCoat(0.161, 0.405, 0.235 * side);
  };
}
