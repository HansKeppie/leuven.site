import { MathUtils } from 'three';
import { spoedPlan } from '../../../shared/spoed.ts';

const { smoothstep, lerp } = MathUtils;
export type Pose = { u: number; d: number; yaw: number };
export type Local = Pick<Pose, 'u' | 'd'>;
const parked: Pose = { u: 2.13, d: -5.31, yaw: -0.31 };
const wheelbase = 3.744;
const curveRadius = 6.4;
const axle = 1.857;
const straight = 7.6;

function offset(p: Pose, distance: number, turn = 0): Pose {
  return { u: p.u + Math.sin(p.yaw) * distance, d: p.d + Math.cos(p.yaw) * distance, yaw: p.yaw + turn };
}
function blend(a: Pose, b: Pose, t: number): Pose {
  return { u: lerp(a.u, b.u, t), d: lerp(a.d, b.d, t), yaw: lerp(a.yaw, b.yaw, t) };
}

// Arc length along the rear axle. Straighten before the front mirrors
// pass the green pier. The idle driver retraces the curve when leaving.
export function transferDrive(distance: number) {
  const turn = Math.max(0, distance - straight) / curveRadius;
  const rear = offset(parked, Math.min(distance, straight) - axle);
  const yaw = parked.yaw - turn;
  rear.u += curveRadius * (Math.cos(yaw) - Math.cos(parked.yaw));
  rear.d += curveRadius * (Math.sin(parked.yaw) - Math.sin(yaw));
  rear.yaw = yaw;
  return { ...offset(rear, axle), distance, steer: -Math.atan(wheelbase / curveRadius) * smoothstep(turn, 0, 0.12) };
}

// The local Herestraat terrain triangle rises by 21.8 cm per metre
// across the road. Meet the fitted right-hand apron at its outer end.
export function transferHeight(u: number, d: number) {
  if (d < 0.49) return 0;
  if (d < 1.85) return ((0.055 - 0.16 * u) * (d - 0.49)) / 1.36;
  return 0.055 - 0.16 * u + 0.218 * (d - 1.85);
}

const waitLead = { u: 3.85, d: -11.36, yaw: -0.31 };
const waitGuide = { u: 1.31, d: -9.58, yaw: 1.6 };
export const hingeLimit = 2.46;
const across = { u: 2.86, d: -10.63, yaw: Math.PI / 2 };
const align = { u: 0.71, d: -10.85, yaw: 0 };
const hall = { ...align, d: -15.25 };
export const transferDuration = 66;

// Transfer an empty cot to the hall, pause, then bring it back. The
// loaded frame stays attached to the vehicle during the reversing turn.
export function transferPose(seconds: number) {
  const t = Math.min(seconds, 56 - seconds);
  const van = transferDrive(13.45 * (1 - smoothstep(t, 0, 8.5)));
  const doors = smoothstep(t, 8.74, 10.06);
  const pull = smoothstep(t, 11.65, 15.88);
  const legs = smoothstep(pull, 0.895, 1);
  let cot = offset(van, -1.837 - 3.023 * pull);
  if (t > 16.5) cot = blend(cot, across, smoothstep(t, 16.5, 19.5));
  if (t > 19.5) cot = blend(cot, align, smoothstep(t, 19.5, 22.7));
  if (t > 22.7) cot = blend(cot, hall, smoothstep(t, 22.7, 27.8));
  const leadGrip = smoothstep(t, 10.06, 11.65);
  const guideGrip = smoothstep(t, 14.55, 16.5);
  const reach = 0.13 * (1 - pull);
  const lead = blend(waitLead, offset(cot, -1.355 - reach), leadGrip);
  const guide = blend(waitGuide, offset(cot, 1.355, Math.PI), guideGrip);
  // Walk around the end of the left leaf before turning to take the bar.
  guide.d -= 0.36 * Math.sin(Math.PI * guideGrip);
  const rail = smoothstep(pull, 0.03, 0.88) * (1 - smoothstep(pull, 0.902, 0.996));
  return { van, doors, rail, legs, cot, lead, guide, leadGrip, guideGrip, reach };
}

function within(p: Local, body: Pose, w: number, l: number) {
  const u = p.u - body.u,
    d = p.d - body.d;
  const s = Math.sin(body.yaw),
    c = Math.cos(body.yaw);
  return Math.abs(c * u - s * d) < w && Math.abs(s * u + c * d) < l;
}

function sensor(p: Pose) {
  return Math.hypot(Math.max(0, Math.abs(p.u) - 1.24) * 1.9, p.d - spoedPlan.door);
}

export function transferTrip() {
  let seconds = 0;
  return (dt: number, people: Local[]) => {
    const step = Math.min(0.1, Math.max(0, dt));
    const next = transferPose(seconds + step);
    const driving = seconds < 8.5 || (seconds > 47.4 && seconds < 56);
    const gate = driving ? transferPose(seconds + 0.44).van : next.van;
    const blocked = people.some((p) => {
      if (driving && (within(p, gate, 1.54, 3.55) || within(p, parked, 1.45, 3.44))) return true;
      if (next.doors > 0 && within(p, offset(parked, -3.46), 1.52, 0.83)) return true;
      if (
        next.doors > 0 &&
        (within(p, next.cot, 0.64, 1.2) || within(p, next.lead, 0.54, 0.56) || within(p, next.guide, 0.54, 0.56))
      )
        return true;
      return false;
    });
    if (!blocked) seconds = (seconds + step) % transferDuration;
    const pose = blocked ? transferPose(seconds) : next;
    const signal = seconds < 9.5 || (seconds > 46.5 && seconds < 56.6);
    // The attendant waiting against the wall is outside the traffic
    // stream. Only ask for a crossing once both hands are on the cot.
    const door = pose.guideGrip === 1 ? Math.min(sensor(pose.cot), sensor(pose.lead), sensor(pose.guide)) : Infinity;
    return { ...pose, seconds, blocked, signal, door };
  };
}
