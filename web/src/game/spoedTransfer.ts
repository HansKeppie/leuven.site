import { MathUtils, Vector3, Vector4, type Object3D } from 'three';
import { emergencyRoom, spoedPlan } from '../../../shared/spoed.ts';
import { hingeLimit, transferHeight, transferTrip, type Pose, type Local } from './spoedTrip.ts';
import type { StreetView } from './roomVisibility.ts';

const { clamp, lerp, damp } = MathUtils;
const { sin, cos, atan2, acos, hypot, PI } = Math;
const hidden = () => ({ value: new Vector4(0, -100, 1, 0) });
export function transferContacts() {
  // Light state holds lamp intensity, chassis height, signed speed and presence.
  return {
    fleetReady: { value: 0 },
    transferLights: { value: new Vector4(0, 0, 0, 0) },
    transferVan: hidden(),
    transferCot: hidden(),
    transferCrew: { value: new Vector4(0, -100, 0, -100) },
  };
}
type Contacts = ReturnType<typeof transferContacts>;
type Part = (name: string) => Object3D;

function attendant(part: Part, name: string) {
  const torso = part(name),
    head = part(name + 'Head');
  const limbs = ['L', 'R'].map((side, i) => {
    const get = (joint: string) => part(name + side + joint);
    return {
      arm: get('Arm'),
      hand: get('Hand'),
      hip: get('Hip'),
      knee: get('Knee'),
      boot: get('Boot'),
      side: i ? 1 : -1,
    };
  });
  let phase = 0,
    travel = 0,
    direction = 0;
  let previous: Pose | undefined;
  return (pose: Pose, grip: number, handle: number, dt: number, extra = 0) => {
    const du = pose.u - (previous?.u ?? pose.u),
      dd = pose.d - (previous?.d ?? pose.d);
    const step = hypot(du, dd);
    if (step > 1e-5) {
      const angle = atan2(du, dd) - pose.yaw;
      direction = atan2(sin(angle), cos(angle));
      phase += (step * 2 * PI) / 0.92;
    }
    previous = pose;
    travel = damp(travel, Math.min(1, step / Math.max(0.001, dt)), 15, dt);
    const bob = travel * (0.041 + 0.015 * cos(phase * 2));
    torso.position.set(pose.u, spoedPlan.floor - bob, pose.d);
    torso.rotation.y = pose.yaw;
    head.rotation.x = 0.114 + 0.2 * grip - 0.04 * travel * cos(phase * 2);
    for (const { arm, hand, hip, knee, boot, side } of limbs) {
      // Two-link solves keep both gloves on the rail through the lift.
      const down = 1.392 - bob - handle,
        reach = 0.306 + extra;
      const r = hypot(down, reach),
        upper = 0.289,
        lower = 0.303;
      const swing = side * cos(phase) * travel;
      const shoulder =
        acos(clamp((r * r + upper * upper - lower * lower) / (2 * r * upper), -1, 1)) - atan2(reach, down);
      const elbow = -acos(clamp((r * r - upper * upper - lower * lower) / (2 * upper * lower), -1, 1));
      arm.rotation.x = lerp(0.13 + 0.29 * swing, shoulder, grip);
      hand.rotation.x = lerp(-0.36, elbow, grip);
      // Stride along the actual path, including the sideways pivot.
      const lift = 0.085 * Math.max(0, -side * sin(phase)) * travel;
      const height = 0.755 - bob - lift,
        stride = 0.203 * swing,
        x = 0.44 * stride * sin(direction),
        z = stride * cos(direction);
      const vertical = hypot(height, x);
      const lateral = atan2(x, height);
      const bend = acos(clamp((vertical * vertical + z * z - 0.392 ** 2 - 0.363 ** 2) / (2 * 0.392 * 0.363), -1, 1));
      const thigh = -atan2(z, vertical) - atan2(0.363 * sin(bend), 0.392 + 0.363 * cos(bend));
      hip.rotation.set(thigh, 0, lateral, 'ZXY');
      knee.rotation.x = bend;
      boot.rotation.set(-thigh - bend, 0, -lateral, 'XYZ');
    }
  };
}

function vehicle(part: Part) {
  const body = part('Transfer');
  const step = new Vector3();
  const wheels = [-1, 1].flatMap((side) =>
    [1.887, -1.857].map((z) => ({
      x: 0.848 * side,
      z,
      mesh: part('Road' + (side < 0 ? 'L' : 'R') + (z > 0 ? 'Front' : 'Rear')),
      h: 0,
    })),
  );
  return (van: ReturnType<ReturnType<typeof transferTrip>>['van']) => {
    const c = cos(van.yaw),
      s = sin(van.yaw);
    for (const w of wheels) w.h = transferHeight(van.u + c * w.x + s * w.z, van.d - s * w.x + c * w.z);
    const [lf, lr, rf, rr] = wheels;
    const pitch = -atan2(lf.h + rf.h - lr.h - rr.h, 2 * 3.744);
    const roll = atan2(rf.h + rr.h - lf.h - lr.h, 2 * 1.696);
    let h = (lf.h + rf.h + lr.h + rr.h) / 4 + 0.015 * sin(pitch);
    body.rotation.set(pitch, van.yaw, roll, 'YXZ');
    // The rear step projects 1.26 m beyond the axle. Allow the body
    // to lift on the springs as that step crosses the break in grade.
    if (van.d > -4 && van.d < 5) {
      for (let side = -1; side <= 1; side += 2) {
        step.set(side * 0.784, 0.265, -3.12).applyQuaternion(body.quaternion);
        h = Math.max(h, 0.032 + transferHeight(van.u + step.x, van.d + step.z) - step.y);
      }
    }
    body.position.set(van.u, spoedPlan.floor + h, van.d);
    for (const w of wheels) {
      // Retain suspension travel as the axles cross the ramp separately.
      const delta = w.h - h + w.z * sin(pitch) - w.x * sin(roll) * cos(pitch);
      w.mesh.position.y = 0.36 + delta;
      w.mesh.rotation.set(van.distance / 0.36, w.z > 0 ? van.steer : 0, 0, 'YXZ');
    }
    return h;
  };
}

export function ambulanceTransfer(model: Object3D, contacts: Contacts) {
  const part: Part = (name) => model.getObjectByName('Spoed_' + name + '_Visitor')!;
  const trip = transferTrip(),
    drive = vehicle(part);
  const lead = attendant(part, 'Lead'),
    guide = attendant(part, 'Guide');
  const signal = model.getObjectByName('Spoed_Signal_Led')!;
  const hinges = [part('HingeL'), part('HingeR')];
  const bed = part('Cot'),
    rail = part('Lift');
  const legs = ['A', 'B'].map((side, i) => ({
    scissor: part('Scissor' + side),
    wheels: part('Roller' + side),
    sign: i ? 1 : -1,
  }));
  const people: Local[] = [];
  let clock = 0,
    previous: number | undefined;
  model.visible = false;
  return ({
    visitor,
    eye,
    others,
    motionStep = 0,
    reduced,
  }: Pick<StreetView, 'visitor' | 'eye' | 'others' | 'motionStep' | 'reduced'>) => {
    const person = visitor ?? eye;
    if (!emergencyRoom.nearby(person) || reduced) {
      model.visible = false;
      contacts.transferVan.value.set(0, -100, 1, 0);
      contacts.transferCot.value.set(0, -100, 1, 0);
      contacts.transferCrew.value.set(0, -100, 0, -100);
      contacts.transferLights.value.set(0, 0, 0, 0);
      previous = undefined;
      return Infinity;
    }
    model.visible = true;
    const dt = Math.min(0.1, motionStep);
    clock += dt;
    const local = emergencyRoom.local(person);
    people.length = 0;
    people.push(local);
    if (others?.size)
      for (const p of others.values()) if (emergencyRoom.nearby(p)) people.push(emergencyRoom.local(p));
    const pose = trip(dt, people);
    const { van, cot, doors, legs: unfold } = pose;
    const height = drive(van);
    signal.visible = pose.signal && clock % 0.87 < 0.43;
    const velocity = dt > 0 && previous !== undefined ? (van.distance - previous) / dt : 0;
    previous = van.distance;
    contacts.transferLights.value.set(signal.visible ? 1 : 0, height, velocity, 1);
    hinges[0].rotation.y = doors * hingeLimit;
    hinges[1].rotation.y = -doors * hingeLimit;
    rail.position.z = -1.72 * pose.rail;
    const raise = 0.23 * (1 - unfold);
    // Reveal the bed only as the first leaf opens. It is fully enclosed
    // on the hill, before the ambulance has settled onto the level slab.
    bed.visible = doors > 0;
    bed.position.set(cot.u, spoedPlan.floor + raise, cot.d);
    bed.rotation.y = cot.yaw;
    const bottom = lerp(0.713, 0.079, unfold);
    const angle = Math.asin((0.895 - bottom - 0.088) / 1.452);
    for (const { scissor, wheels, sign } of legs) {
      scissor.position.y = (0.895 + bottom + 0.088) * 0.5;
      scissor.rotation.x = sign * angle;
      wheels.position.set(0, bottom, sign * 0.726 * cos(angle));
    }
    lead(pose.lead, pose.leadGrip, 0.935 + raise, dt, pose.reach);
    guide(pose.guide, pose.guideGrip, 0.935 + raise, dt);
    contacts.transferVan.value.set(van.u, van.d, cos(van.yaw), sin(van.yaw));
    contacts.transferCot.value.set(cot.u, unfold > 0 ? cot.d : -100, cos(cot.yaw), sin(cot.yaw));
    contacts.transferCrew.value.set(pose.lead.u, pose.lead.d, pose.guide.u, pose.guide.d);
    return pose.door;
  };
}
