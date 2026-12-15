import { MathUtils as M, Vector3 } from 'three';
import { carPose, seated } from './carPose.ts';

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const up = v(0, 1, 0);
const open = 1.42;
export const transfer = 3.21;
type Ground = (x: number, z: number) => number;
type Frame = ReturnType<typeof carPose>;

// Keep targets in the sprung car frame until each actor has turned.
// The actor's own animation rig then solves each chain in local space.
export function targets(frame: Frame) {
  const { place, turn, pose } = frame;
  const point = (p: Vector3) => p.clone().applyQuaternion(turn).add(place);
  const feet = [1, -1].map((s) => point(pose.goal(s).foot));
  const hands = [1, -1].map((s) => point(pose.goal(s).hand));
  const centre = point(pose.hip.clone().add(v(0, 0.789, -0.014)));
  function solve() {
    const inverse = turn.clone().invert();
    const local = (p: Vector3) => p.clone().sub(place).applyQuaternion(inverse);
    for (const [i, sign] of [1, -1].entries()) {
      const goal = pose.goal(sign);
      goal.hand.copy(local(hands[i]));
      goal.foot.copy(local(feet[i]));
      const leg = feet[i].clone().sub(centre).applyQuaternion(inverse);
      const reach = Math.sqrt(Math.max(0, 0.752 ** 2 - (leg.x - 0.118 * sign) ** 2 - leg.z ** 2));
      centre.y = Math.min(centre.y, feet[i].y + reach);
    }
    pose.hip.copy(local(centre)).add(v(0, -0.789, 0.014));
  }
  return { feet, hands, centre, solve };
}

// Hold the door at its stop while both figures share a single pull.
// Resume the normal step over the sill once the original driver is clear.
export function takeCarPose(elapsed: number, steer: number, ground: Ground, drop: number) {
  const h = elapsed - open;
  const step = (a: number, b: number) => M.smoothstep(h, a, b);
  const time = elapsed - M.clamp(h, 0, transfer);
  const player = carPose(time, steer, ground, drop);
  const reach = step(-0.33, 0.42);
  const lift = step(0.42, 1.54);
  const driver = carPose(seated - 1.4 * step(-0.55, 0.42) - 1.14 * lift, steer, ground, drop);
  const recover = step(3.018, transfer);
  if (h < -0.33) return { time, player, driver, recover };
  function shoe(x: number, z: number) {
    return v(x, ground(x, z) + 0.038, z);
  }
  const pull = step(0.36, 1.52);
  const release = step(1.48, 1.91);
  const grip = v(-0.154, 1.103, -1.091).lerp(v(-0.436, 1.152, -1.685), pull);
  const a = targets(player);
  if (h > 0 && h < transfer) {
    // Rock back on the left shoe, then make room for the second
    // foot coming out of the cabin. Return with two separate steps.
    const back = step(0.18, 1.19) - step(2.14, 3.21);
    const lean = step(0, 0.39) - step(0.44, 1.15);
    const stretch = step(0, 0.62) - step(2.46, 3.21);
    player.place.add(v(-0.329 * back + 0.072 * lean, 0, -0.371 * back + 0.052 * lean));
    a.centre.x = player.place.x;
    a.centre.z = player.place.z;
    a.centre.y += 0.083 * stretch + 0.047 * back;
    player.pose.twist -= 0.68 * stretch;
    player.pose.pitch += 0.293 * lean - 0.105 * back;
    stride(a.feet[1], shoe(-0.718, -1.566), step(0.055, 0.614) - step(2.54, 3.21));
    stride(a.feet[0], shoe(-1.126, -2.047), step(0.65, 1.24) - step(1.965, 2.528));
    a.hands[0].lerp(
      a.centre.clone().add(v(0.221 - 0.263 * (step(1.34, 1.92) - step(2.42, 3.04)), 0.322, -0.412)),
      stretch,
    );
    a.hands[1].lerp(a.centre.clone().add(v(0.262, 0.212, 0.251)), stretch);
    a.hands[1].lerp(grip, step(0, 0.42) - release);
    a.solve();
  }
  const b = targets(driver);
  balance(driver, b, ground, h, recover);
  b.hands[0].lerp(grip.clone().add(v(0.044, -0.009, 0.061)), reach - release);
  b.solve();
  return { time, player, driver, recover };
}

// Once both shoes reach the ground the two drivers share a recovery
// stride, measured from the outer edge of their respective footwells.
export function balance(
  driver: Frame,
  b: ReturnType<typeof targets>,
  ground: Ground,
  h: number,
  recover: number,
  dx = 0,
  dz = 0,
) {
  const step = (a: number, b: number) => M.smoothstep(h, a, b);
  const at = (x: number, z: number) => v(x + dx, 0, z + dz);
  const shoe = (x: number, z: number) => v(x + dx, ground(x + dx, z + dz) + 0.038, z + dz);
  const turn = step(1.54, 2.28);
  if (h > 1.54) {
    // The leading foot takes the weight while the other pivots.
    // Two quicker steps catch the momentum, then both arms settle.
    const lunge = step(1.54, 2.19),
      catchUp = step(2.08, 2.68),
      settle = step(2.51, 3.04);
    driver.turn.setFromAxisAngle(up, Math.PI * 0.5 * (1 + turn));
    driver.place.lerp(at(-0.388, -1.854), lunge).lerp(at(-0.419, -2.466), catchUp).lerp(at(-0.419, -2.834), settle);
    driver.place.y = ground(driver.place.x, driver.place.z) * recover;
    const brace = lunge - settle;
    driver.pose.pitch = M.lerp(driver.pose.pitch, 0.49, lunge) * (1 - settle);
    driver.pose.twist += 0.17 * brace;
    const stance = driver.place.clone();
    stance.y = ground(stance.x, stance.z) + 0.766 - 0.136 * brace;
    b.centre.lerp(stance, step(1.54, 1.93));
    b.centre.x = driver.place.x;
    b.centre.z = driver.place.z;
    stride(b.feet[0], shoe(-0.513, -2.041), step(1.54, 2.019));
    stride(b.feet[1], shoe(-0.286, -2.794), step(2.018, 2.544));
    stride(b.feet[0], shoe(-0.552, -2.794), step(2.544, 3.02));
    b.hands[0].lerp(
      b.centre.clone().add(v(-0.32, 0.135 + 0.28 * (1 - settle), -0.095 - 0.351 * (1 - settle))),
      step(1.54, 1.71),
    );
    b.hands[1].lerp(
      b.centre.clone().add(v(0.223 + 0.032 * brace, 0.137 + 0.289 * brace, -0.056 - 0.275 * brace)),
      step(1.54, 2.096),
    );
    driver.pose.weight = 1 - recover;
  }
}

export function stride(foot: Vector3, end: Vector3, phase: number) {
  foot.lerp(end, phase);
  foot.y += 0.103 * Math.sin(Math.PI * phase);
}
