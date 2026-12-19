import { MathUtils as M, Quaternion, Vector3 } from 'three';
import { column, hinge, hub, outside, pull, radius } from './estate.ts';

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const up = v(0, 1, 0);
export const seated = 4.42;
export const stance = v(-0.54, 0, -1.36);

type Ground = (x: number, z: number) => number;
type Contact = { foot: Vector3; tilt: number; roll?: number };

// Four corners of the runner's sole, in the car frame (+X forward).
// A shallow plane tilts the shoe. A kerb supports it on the upper edge
// without asking the ankle to match a near-vertical slope.
function plantShoe(ground: Ground, x: number, z: number): Contact {
  const heel = x - 0.052,
    toe = x + 0.252,
    radius = 0.072;
  const a = ground(heel, z - radius),
    b = ground(heel, z + radius);
  const c = ground(toe, z - radius),
    d = ground(toe, z + radius);
  const rise = (c + d - a - b) / (2 * (toe - heel));
  const cross = (b + d - a - c) / (4 * radius);
  if (Math.max(Math.abs(rise), Math.abs(cross)) > 0.28 || Math.abs(a + d - b - c) > 0.025)
    return { foot: v(x, Math.max(a, b, c, d) + 0.038, z), tilt: 0 };
  const floor = Math.max(
    a + rise * 0.052 + cross * radius,
    b + rise * 0.052 - cross * radius,
    c - rise * 0.252 + cross * radius,
    d - rise * 0.252 - cross * radius,
  );
  return {
    foot: v(x, floor + 0.038 * Math.hypot(1, rise, cross), z),
    tilt: -Math.atan(rise),
    roll: -Math.atan(cross),
  };
}

function stepShoe(ground: Ground, x: number, z: number, endX: number, endZ: number, t: number): Contact {
  if (t === 0) return plantShoe(ground, x, z);
  if (t === 1) return plantShoe(ground, endX, endZ);
  const a = plantShoe(ground, x, z),
    b = plantShoe(ground, endX, endZ);
  const height = Math.abs(a.foot.y - b.foot.y);
  const foot = a.foot.lerp(b.foot, t);
  foot.y += (0.087 + height * 0.52) * Math.sin(t * Math.PI);
  return { foot, tilt: M.lerp(a.tilt, b.tilt, t), roll: M.lerp(a.roll ?? 0, b.roll ?? 0, t) };
}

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
  const feet = [1, -1].map((sign): Contact => {
    const left = sign > 0;
    const lift = left ? step(2.61, 2.99) : step(1.89, 2.28);
    const across = left ? step(2.86, 3.28) : step(2.2, 2.81);
    const sill = v(left ? 0.223 : 0.131, 0.398, left ? -1.018 : -0.927);
    // Seated drivers and passing cars need no pavement samples.
    const contact: Contact =
      lift === 1
        ? { foot: sill, tilt: 0 }
        : !left
          ? stepShoe(ground, -0.541, -1.278, -0.235, -1.164, step(0.86, 1.44))
          : time < 1.43
            ? stepShoe(ground, -0.63, -1.493, -0.965, -1.72, step(0.49, 0.96))
            : stepShoe(ground, -0.965, -1.72, -0.112, -1.25, step(1.43, 1.88));
    const { foot } = contact;
    contact.tilt *= 1 - lift;
    if (contact.roll) contact.roll *= 1 - lift;
    foot.lerp(sill, lift);
    foot.lerp(v(0.483, 0.249, hub.z - 0.134 * sign), across);
    // Keep the loaded knee flexed, including with one shoe outside
    // on a grade and the other already planted in the footwell.
    const delta = centre.clone().sub(foot);
    delta.z -= 0.118 * sign;
    const leg = Math.sqrt(Math.max(0, 0.753 ** 2 - delta.x ** 2 - delta.z ** 2));
    centre.y = Math.min(centre.y, foot.y + leg);
    return contact;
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
    const { foot, tilt, roll } = feet[i];
    return { hand: local(hand), foot: local(foot), tilt, roll };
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
    goal(sign: number): Contact & { hand: Vector3 } {
      return targets[sign > 0 ? 0 : 1];
    },
  };
  return { place, turn, angle, pose };
}

export type CarPose = ReturnType<typeof carPose>['pose'];
