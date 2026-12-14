import * as T from 'three';
import { type Football, kickDuration, windup } from './football.ts';

export type MatchPose = { kind: 'strike'; time: number } | ({ kind: 'keeper' } & Football['keeper']);
const { smoothstep, clamp, lerp } = T.MathUtils;
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

// Values at the instants of maximum backswing, ball contact and follow-through.
// Keep a non-zero toe velocity through contact, even at low render rates.
function strike(t: number) {
  const back = smoothstep(t, 0, 0.164);
  const through = smoothstep(t, 0.164, 0.39);
  const release = smoothstep(t, 0.395, kickDuration);
  const load = smoothstep(t, 0, 0.235) * (1 - release);
  const drive = smoothstep(t, 0.16, 0.34) * (1 - release);
  const swing = smoothstep(t, 0.164, windup);
  const rise = smoothstep(t, windup, 0.39);
  const contact = 0.317;
  const follow = clamp((t - windup) / 0.089, 0, 1);
  const z =
    t < 0.164
      ? lerp(-0.036, -0.562, back)
      : t < windup
        ? -0.562 + ((contact + 0.562) * through) / smoothstep(windup, 0.164, 0.39)
        : lerp(contact + 0.45 * follow * (2 - follow), -0.036, release);
  const boot = v(
    -0.144 - 0.026 * (back - swing),
    0.038 + (0.385 * back - 0.298 * swing + 0.379 * rise) * (1 - release),
    z,
  );
  return {
    hip: v(0.01 + 0.051 * load, -0.09 - 0.039 * load, 0.077 + 0.093 * drive),
    pitch: 0.11 - 0.107 * back * (1 - release) + 0.31 * drive,
    twist: (-0.31 * back + 0.61 * through) * (1 - release),
    goal(side: number) {
      return {
        hand: v(
          side * (0.316 + 0.24 * load),
          0.856 + 0.234 * load + 0.11 * side * drive,
          0.186 + side * (0.42 * back - 0.767 * through) * (1 - release),
        ),
        foot: side > 0 ? v(0.169, 0.038, 0.284) : boot,
        tilt: side > 0 ? 0 : (1.07 * back - 0.96 * swing - 0.396 * rise) * (1 - release),
      };
    },
  };
}

function save(k: Football['keeper']) {
  const { dive, prepare, side, recover, lean, lift, spread, step, tuck } = k;
  const reach = dive * (1 - 0.83 * recover);
  const x = k.ballD - k.d,
    y = k.ballY - 0.94 - lift;
  // Convert the intercept in pitch coordinates to the leaning keeper's frame.
  const across = Math.cos(lean) * x - Math.sin(lean) * y;
  const up = 0.94 + Math.sin(lean) * x + Math.cos(lean) * y;
  const low = clamp(1.05 - k.ballY, 0, 0.65);
  return {
    hip: v(
      -side * 0.045 * prepare,
      -0.137 -
        0.113 * prepare -
        0.139 * recover -
        0.29 * low * reach -
        0.38 * spread +
        0.093 * reach * smoothstep(k.ballY, 1.47, 2),
      0.058 + 0.036 * prepare,
    ),
    pitch: 0.245 + 0.155 * prepare + 0.25 * recover - 0.088 * reach,
    twist: -0.098 * side * reach,
    goal(sign: number) {
      const leading = sign === side;
      const foot = v(
        sign * (0.299 - 0.152 * tuck + spread),
        0.038 + (leading ? 0.235 : 0.128) * tuck + 0.081 * Math.max(0, sign * side * step),
        0.058 - (leading ? 0.159 : 0.307) * tuck,
      );
      const tilt = tuck * (leading ? 0.37 : 0.56) * (1 - recover);
      // The dive rotates around the waist. Level each sole against that
      // roll before the leading foot takes the keeper's weight again.
      const support = 0.038 * Math.cos(tilt) + 0.249 * Math.sin(tilt);
      const floor = 0.94 + (support - 0.94 - lift + Math.sin(lean) * foot.x) / Math.cos(lean);
      foot.y = Math.max(foot.y, floor);
      const hand = v(
        sign * (0.461 + 0.05 * prepare),
        0.954 - 0.139 * prepare - 0.39 * recover,
        0.344 + 0.116 * prepare,
      );
      hand.lerp(v(across + 0.135 * sign, up + 0.028, 0.296 + 0.051 * Math.abs(lean)), reach);
      return { hand, foot, tilt };
    },
  };
}

export const matchTargets = (frame: MatchPose) => (frame.kind === 'keeper' ? save(frame) : strike(frame.time));
