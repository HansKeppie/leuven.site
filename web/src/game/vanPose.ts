import { MathUtils as M, Quaternion, Vector3 } from 'three';
import { seated, type carPose } from './carPose.ts';
import { column } from './estate.ts';
import { van } from './van.ts';
import { balance, stride, targets, transfer } from './takeCar.ts';

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const up = v(0, 1, 0);
type Ground = (x: number, z: number) => number;

// The high cab has two distinct footholds. The right boot takes the
// weight on the tread before either foot crosses the raised sill.
export function vanPose(time: number, steer: number, ground: Ground): ReturnType<typeof carPose> {
  const step = (a: number, b: number) => M.smoothstep(time, a, b);
  const reach = step(0.058, 0.54),
    back = step(0.516, 0.906),
    release = step(0.714, 0.936);
  const approach = step(1.01, 1.866),
    lean = step(1.54, 2.184);
  const load = step(2.134, 2.57),
    rise = step(2.328, 2.842);
  const slide = step(2.62, 3.349),
    shut = step(3.35, 4.024);
  const angle = -1.075 * (step(0.525, 1.42) - shut);
  const latch = (p: Vector3) => p.clone().sub(van.hinge).applyAxisAngle(up, angle).add(van.hinge);
  const place = v(
    van.stance.x - 0.359 * back + 0.748 * approach + 0.077 * load + 0.066 * rise - 0.059 * shut,
    0,
    van.stance.z - 0.253 * back + 0.346 * approach + 0.273 * load + 0.191 * rise + 0.321 * slide + 0.172 * shut,
  );
  const turn = new Quaternion().setFromAxisAngle(up, Math.PI / 2);
  const local = (point: Vector3) => point.sub(place).applyQuaternion(turn.clone().invert());
  const centre = place.clone();
  centre.y =
    0.772 -
    0.042 * reach +
    0.013 * approach -
    0.053 * lean +
    0.134 * load +
    0.164 * rise -
    0.148 * slide -
    0.077 * shut;
  const pitch = 0.221 * reach - 0.109 * release + 0.382 * lean + 0.102 * load - 0.062 * slide - 0.395 * shut;
  const twist =
    -0.317 * reach +
    0.705 * back -
    0.557 * approach -
    0.174 * lean +
    0.661 * rise +
    0.164 * slide -
    0.482 * shut +
    steer * 0.08;
  const shoe = (x: number, z: number) => v(x, ground(x, z) + 0.038, z);
  const feet = [1, -1].map((sign) => {
    const left = sign > 0;
    const foot = left ? shoe(-0.368, -1.647) : shoe(-0.285, -1.373);
    if (left) {
      stride(foot, shoe(-0.731, -1.849), step(0.463, 0.956));
      stride(foot, shoe(0.234, -1.386), step(1.438, 1.884));
      const lift = step(2.306, 2.91);
      foot.lerp(v(0.484, 0.597, -1.199), lift);
      foot.y += 0.078 * Math.sin(lift * Math.PI);
    } else {
      stride(foot, shoe(0.086, -1.302), step(0.862, 1.42));
      const up = step(1.899, 2.243);
      foot.lerp(v(0.348, van.step + 0.043, -1.039), up);
      foot.y += 0.135 * Math.sin(up * Math.PI);
      foot.lerp(v(0.483, 0.586, -0.976), step(2.556, 2.869));
    }
    const across = left ? step(2.932, 3.376) : step(2.819, 3.147);
    foot.lerp(v(0.807, van.deck + 0.046, van.hub.z - 0.134 * sign), across);
    const d = centre.clone().sub(foot);
    d.z -= 0.118 * sign;
    centre.y = Math.min(centre.y, foot.y + Math.sqrt(Math.max(0, 0.751 ** 2 - d.x ** 2 - d.z ** 2)));
    return foot;
  });
  const grips = [1, -1].map((sign, i) => {
    const left = sign > 0;
    const hand = centre.clone().add(v(0.133, 0.138, -0.278 * sign));
    if (left) {
      hand.lerp(v(0.209, 1.162, -1.623), load);
      hand.lerp(latch(van.pull), step(2.65, 3.28));
    } else {
      hand.lerp(latch(van.latch), reach);
      hand.lerp(v(-0.456, 1.108, -1.752), release);
      hand.lerp(v(0.519, 1.266, -1.203), step(1.433, 1.924));
      hand.lerp(van.rail, step(1.879, 2.236));
    }
    const rim = v(0, 0, -van.rim * sign)
      .applyAxisAngle(column, steer)
      .add(van.hub);
    hand.lerp(rim, left ? step(4, 4.381) : step(2.61, 3.11));
    return { hand: local(hand), foot: local(feet[i]), tilt: 0 };
  });
  return {
    place,
    turn,
    angle,
    pose: {
      kind: 'car',
      pitch,
      twist,
      weight: step(0, 0.288),
      hip: local(centre).add(v(0, -0.789, 0.014)),
      knee(sign) {
        const high = sign > 0 ? step(2.61, 3.19) : step(2.668, 3.01);
        return v(sign * 0.111, 0.96 * high, 1 - 0.73 * high);
      },
      goal(sign) {
        return grips[sign > 0 ? 0 : 1];
      },
    },
  };
}

// Brace against the ground below the rail. The driver supports their
// weight with the right hand until the outside foot is on the road.
export function takeVanPose(elapsed: number, steer: number, ground: Ground) {
  const h = elapsed - 1.42;
  const step = (a: number, b: number) => M.smoothstep(h, a, b);
  const time = elapsed - M.clamp(h, 0, transfer);
  const player = vanPose(time, steer, ground);
  const driver = vanPose(
    seated - 1.136 * step(-0.44, 0.32) - 0.712 * step(0.32, 0.954) - 0.684 * step(0.946, 1.54),
    steer,
    ground,
  );
  const recover = step(3.018, transfer);
  if (h < -0.33) return { time, player, driver, recover };
  const reach = step(-0.33, 0.368);
  const release = step(1.46, 1.911);
  const grip = v(0.144, 1.329, -1.158)
    .lerp(v(-0.022, 1.43, -1.564), step(0.34, 0.906))
    .lerp(v(-0.128, 1.172, -1.838), step(0.889, 1.503));
  const shoe = (x: number, z: number) => v(x, ground(x, z) + 0.038, z);
  if (h > 0 && h < transfer) {
    const a = targets(player);
    const back = step(0.21, 1.249) - step(2.146, 3.21);
    const lean = step(0, 0.38) - step(0.422, 1.174);
    const brace = step(0, 0.654) - step(2.506, 3.21);
    player.place.add(v(-0.346 * back + 0.079 * lean, 0, -0.388 * back + 0.075 * lean));
    a.centre.x = player.place.x;
    a.centre.z = player.place.z;
    a.centre.y += 0.133 * brace + 0.045 * back;
    player.pose.twist -= 0.677 * brace;
    player.pose.pitch += 0.177 * lean - 0.081 * back;
    stride(a.feet[1], shoe(-0.423, -1.702), step(0.039, 0.556) - step(2.583, 3.21));
    stride(a.feet[0], shoe(-0.852, -2.181), step(0.592, 1.204) - step(1.916, 2.514));
    const sweep = step(1.236, 1.817) - step(2.447, 3.18);
    a.hands[0].lerp(a.centre.clone().add(v(0.214 - 0.27 * sweep, 0.282, -0.441)), brace);
    a.hands[1].lerp(a.centre.clone().add(v(0.246, 0.248, 0.273)), brace);
    a.hands[1].lerp(grip, step(0.013, 0.368) - release);
    a.solve();
  }
  const b = targets(driver);
  balance(driver, b, ground, h, recover, 0.319, -0.139);
  b.hands[0].lerp(grip.clone().add(v(0.044, -0.009, 0.061)), reach - release);
  b.solve();
  return { time, player, driver, recover };
}
