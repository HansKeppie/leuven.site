import { MathUtils, Vector3, type Object3D, type Vector4 } from 'three';
import { emergencyRoom, spoedPlan } from '../../../shared/spoed.ts';
import type { StreetView } from './roomVisibility.ts';

const lane = -0.91,
  checkIn = -17.964,
  bay = -4.55;
const radius = 0.313,
  axle = 0.278,
  pushrim = 0.263;
const { damp, clamp, smoothstep } = MathUtils;
type View = Pick<StreetView, 'visitor' | 'eye' | 'others' | 'motionStep'>;

// Roll to the lowered counter, wait, turn on the axle, then return to
// the sheltered entrance. This visitor never changes the walk grid.
export function chairTrip() {
  let phase: 'wait' | 'travel' | 'turn' = 'wait';
  let inbound = true,
    wait = 1.5,
    turn = 0,
    pace = 0;
  let d = bay,
    yaw = Math.PI;
  return (dt: number, blocked: (u: number, d: number, turning: boolean) => boolean) => {
    const dest = inbound ? checkIn : bay;
    const sign = inbound ? -1 : 1;
    const dist = Math.abs(dest - d);
    let advance = 0,
      angle = 0;
    if (phase === 'wait') {
      wait -= dt;
      if (wait <= 0) phase = dist < 0.001 ? 'turn' : 'travel';
    } else if (phase === 'turn') {
      if (!blocked(lane, d, true)) {
        const before = turn;
        turn = Math.min(1, turn + dt / 2.6);
        angle = sign * Math.PI * (smoothstep(turn, 0, 1) - smoothstep(before, 0, 1));
        yaw += angle;
        if (turn >= 1) {
          turn = 0;
          inbound = !inbound;
          yaw = inbound ? Math.PI : 0;
          phase = 'travel';
        }
      }
    } else {
      const stop = blocked(lane, d + sign * 0.81, false);
      const target = stop ? 0 : Math.min(1.02, Math.sqrt(1.45 * dist));
      pace += clamp(target - pace, -dt * (stop ? 2.1 : 1.04), dt * 0.86);
      advance = Math.min(dist, pace * dt);
      d += advance * sign;
      if (advance >= dist) {
        d = dest;
        phase = 'wait';
        pace = 0;
        wait = inbound ? 6.4 : 10;
      }
    }
    return { d, yaw, angle, advance, phase, atDesk: d === checkIn && phase === 'wait' };
  };
}

const up = new Vector3(0, 1, 0);
function arm(model: Object3D, side: number) {
  const part = (name: string) => model.getObjectByName('Spoed_' + (side > 0 ? 'Right' : 'Left') + name + '_Visitor')!;
  const wheel = part('Wheel'),
    caster = part('Caster'),
    upper = part('Upper'),
    lower = part('Lower');
  const shoulder = upper.position.clone(),
    wrist = new Vector3(),
    bend = new Vector3(),
    delta = new Vector3();
  function bone(mesh: Object3D, from: Vector3, to: Vector3) {
    mesh.position.copy(from);
    delta.subVectors(to, from);
    mesh.scale.y = delta.length();
    mesh.quaternion.setFromUnitVectors(up, delta.normalize());
  }
  let spin = 0;
  return (advance: number, angle: number) => {
    const step = advance - side * axle * angle;
    spin += step / radius;
    wheel.rotation.x = spin;
    // The small front wheels swivel as the rider pivots around the
    // rear axle. Keep the tread speed on each side of the turn.
    const forward = advance - side * 0.222 * angle;
    if (advance || angle) caster.rotation.y = angle ? Math.atan((0.304 * angle) / forward) : 0;
    caster.rotation.order = 'YXZ';
    caster.rotation.x += (Math.sign(forward) * Math.hypot(forward, 0.304 * angle)) / 0.078;
    // The palm moves with the handrim for the push. Recover outside
    // the rim on a separate arc. Each side can reverse independently.
    const phase = MathUtils.euclideanModulo(spin + 0.75, 3.3);
    const returnT = clamp((phase - 1.5) / 1.8, 0, 1);
    const reach = phase < 1.5 ? phase - 0.75 : 0.75 - 1.5 * smoothstep(returnT, 0, 1);
    const lift = Math.sin(Math.PI * returnT);
    wrist.set(
      side * (0.318 + 0.064 * lift),
      radius + pushrim * Math.cos(reach) + 0.047 * lift,
      pushrim * Math.sin(reach),
    );
    // Two-link arm. Project the elbow behind and outside the wheel.
    delta.subVectors(wrist, shoulder);
    const length = delta.length();
    delta.normalize();
    const along = (length * length + 0.293 ** 2 - 0.273 ** 2) / (2 * length);
    bend.set(side * 0.32, -0.17, -1);
    bend.addScaledVector(delta, -bend.dot(delta)).setLength(Math.sqrt(Math.max(0, 0.293 ** 2 - along ** 2)));
    bend.add(shoulder).addScaledVector(delta, along);
    bone(upper, shoulder, bend);
    bone(lower, bend, wrist);
  };
}

export function waitingRoom(model: Object3D, contact?: Vector4) {
  const part = (name: string) => model.getObjectByName('Spoed_' + name + '_Visitor')!;
  const rider = part('Rider'),
    face = part('RiderHead'),
    reader = part('ReaderHead'),
    guest = part('GuestHead'),
    staff = part('StaffHead');
  const left = arm(model, -1),
    right = arm(model, 1);
  const trip = chairTrip();
  let time = 0,
    greet = 0,
    wasNear = false;
  return ({ visitor, eye, others, motionStep = 0 }: View) => {
    const person = visitor ?? eye;
    if (!emergencyRoom.nearby(person)) return Infinity;
    const local = emergencyRoom.local(person);
    const dt = Math.min(0.1, motionStep);
    function blocked(u: number, d: number, turning: boolean) {
      const inWay = (p: typeof local) =>
        turning ? Math.hypot(p.u - u, p.d - d) < 1.02 : Math.abs(p.u - u) < 0.73 && Math.abs(p.d - d) < 0.77;
      if (inWay(local)) return true;
      if (others?.size)
        for (const p of others.values()) {
          if (p.mode === 'walk' && emergencyRoom.nearby(p) && inWay(emergencyRoom.local(p))) return true;
        }
      return false;
    }
    const pose = trip(dt, blocked);
    rider.position.set(lane, spoedPlan.floor, pose.d);
    rider.rotation.set(0, pose.yaw, 0);
    contact?.set(lane, pose.d, Math.cos(pose.yaw), Math.sin(pose.yaw));
    left(pose.advance, pose.angle);
    right(pose.advance, pose.angle);
    time += dt;
    const near = local.d < -16.45 && Math.abs(local.u + 0.86) < 2;
    if ((near || pose.atDesk) && !wasNear) greet = 1.25;
    wasNear = near || pose.atDesk;
    greet = Math.max(0, greet - dt);
    const nod = Math.sin(Math.PI * smoothstep(greet, 0, 1.25)) ** 2;
    const look = near ? clamp(Math.atan2(local.u + 0.859, Math.max(0.4, local.d + 20.061)), -0.8, 0.8) : 0;
    staff.rotation.y = damp(staff.rotation.y, wasNear ? look : -0.56, 5, dt);
    staff.rotation.x = damp(staff.rotation.x, (near ? -0.178 : pose.atDesk ? 0 : 0.32) + nod * 0.29, 8, dt);
    face.rotation.x = 0.025 * Math.sin(time * 1.52) + (pose.atDesk ? 0.18 * nod : 0);
    face.rotation.y = 0.126 * Math.sin(time * 0.874);
    reader.rotation.x = 0.51 + 0.049 * Math.cos(time * 1.424);
    reader.rotation.y = 0.09 * Math.sin(time * 1.36);
    guest.rotation.y = damp(guest.rotation.y, pose.atDesk ? -0.78 : -0.18 + 0.16 * Math.cos(0.82 * time), 2.6, dt);
    guest.rotation.x = 0.13 + 0.072 * Math.sin(time * 0.74);
    return Math.abs(pose.d - spoedPlan.door);
  };
}
