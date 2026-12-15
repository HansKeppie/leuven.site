import { MathUtils as M, Quaternion, Vector3 } from 'three';
import { column, hinge, hub, outside, pull, radius } from './estate.ts';

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const up = v(0, 1, 0);
export const seated = 4.42;
export const stance = v(-0.54, 0, -1.36);

// Use one reversible action, including the hand-off from the exterior
// latch to the inner loop. Contacts are in metres in the sprung cabin.
export function carPose(time: number, steer: number, ground: (x: number, z: number) => number, drop = 0) {
  const step = (a: number, b: number) => M.smoothstep(time, a, b);
  const reach = step(0.06, 0.55),
    swing = step(0.54, 1.42),
    release = step(0.765, 0.935);
  const back = step(0.525, 0.889),
    through = step(1.02, 1.83),
    duck = step(1.68, 2.38);
  const slide = step(1.94, 2.74),
    sit = step(2.42, 3.21),
    shut = step(3.21, 4.01),
    rest = step(4, 4.37);
  const angle = -1.02 * (swing - shut);
  const latch = (point: Vector3) => point.clone().sub(hinge).applyAxisAngle(up, angle).add(hinge);
  const place = v(
    stance.x - 0.326 * back + 0.641 * through + 0.112 * slide - 0.027 * sit,
    0,
    stance.z - 0.21 * back + 0.297 * through + 0.448 * slide + 0.293 * sit + 0.1 * shut,
  );
  const centre = place.clone();
  centre.y = 0.768 - 0.055 * reach + 0.016 * through - 0.08 * duck - 0.074 * sit - 0.045 * shut - drop * slide;
  const pitch = 0.28 * reach - 0.13 * release + 0.487 * duck - 0.175 * sit - 0.339 * shut;
  const twist = -0.26 * reach + 0.701 * back - 0.547 * through + 0.57 * slide - 0.464 * shut + steer * 0.08;
  const turn = new Quaternion().setFromAxisAngle(up, Math.PI / 2);
  const local = (point: Vector3) => point.sub(place).applyQuaternion(turn.clone().invert());
  function shoe(x: number, z: number) {
    return v(x, ground(x, z) + 0.038, z);
  }
  const feet = [1, -1].map((sign) => {
    const left = sign > 0;
    const shuffle = left ? step(0.49, 0.96) : step(0.86, 1.44);
    const plant = left ? step(1.43, 1.88) : 0;
    const foot = left
      ? shoe(-0.63, -1.493).lerp(shoe(-0.965, -1.72), shuffle).lerp(shoe(-0.112, -1.25), plant)
      : shoe(-0.541, -1.278).lerp(shoe(-0.235, -1.164), shuffle);
    foot.y += 0.087 * (Math.sin(shuffle * Math.PI) + Math.sin(plant * Math.PI));
    const lift = left ? step(2.61, 2.99) : step(1.89, 2.28);
    const across = left ? step(2.86, 3.28) : step(2.2, 2.81);
    foot.lerp(v(left ? 0.223 : 0.131, 0.398, left ? -1.018 : -0.927), lift);
    foot.lerp(v(0.483, 0.249, hub.z - 0.134 * sign), across);
    // Keep the loaded knee flexed, including with one shoe outside
    // on a grade and the other already planted in the footwell.
    const delta = centre.clone().sub(foot);
    delta.z -= 0.118 * sign;
    const leg = Math.sqrt(Math.max(0, 0.753 ** 2 - delta.x ** 2 - delta.z ** 2));
    centre.y = Math.min(centre.y, foot.y + leg);
    return foot;
  });
  const targets = [1, -1].map((sign, i) => {
    const left = sign > 0;
    const hand = centre.clone().add(v(0.108, 0.115, -0.288 * sign));
    if (left) {
      hand.lerp(v(-0.036, 1.003, -1.472), slide);
      hand.lerp(latch(pull), step(2.51, 3.16));
    } else {
      hand.lerp(latch(outside), reach);
      hand.lerp(v(-0.692, 1.11, -1.605), release);
      hand.lerp(v(0.115, 1.155, -0.889), step(1.44, 2.04));
    }
    const grip = v(0, 0, -radius * sign)
      .applyAxisAngle(column, steer)
      .add(hub);
    hand.lerp(grip, left ? rest : step(1.99, 2.67));
    return { hand: local(hand), foot: local(feet[i]), tilt: 0 };
  });
  const pose = {
    kind: 'car' as const,
    weight: step(0, 0.284),
    pitch,
    twist,
    hip: local(centre).add(v(0, -0.789, 0.014)),
    knee(sign: number) {
      const lift = sign > 0 ? step(2.62, 3.14) : step(2.23, 2.63);
      return v(sign * 0.09, 0.96 * lift, 1 - 0.73 * lift);
    },
    goal(sign: number) {
      return targets[sign > 0 ? 0 : 1];
    },
  };
  return { place, turn, angle, pose };
}

export type CarPose = ReturnType<typeof carPose>['pose'];
