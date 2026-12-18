import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hubs, motorPart } from './motorcycles.ts';
import type { Motor } from './powertrain.ts';
import { commuter } from './riderSkin.ts';
import { bicycle } from './livingCycles.ts';
import { propModel } from './livingFinish.ts';
import { receiveStreetSun } from './streetLighting.ts';

const sides = [-1, 1];
const down = new T.Vector3(0, -1, 0);
const spin = new T.Vector3(0, 1, 0);
const rollAxis = new T.Vector3(0, 0, 1);
const radius = 0.343,
  axle = -0.02,
  stroke = 0.161,
  stem = 0.42;

// A single draw per cyclist. Rigid frame parts and the Blender skin
// share one geometry per style and one animated skeleton per rider.
export function cyclistShape(style: number) {
  return frameShape(style, false, false);
}
export function frameShape(style: number, parked: boolean, cargo: boolean, motor?: Motor) {
  const parts: T.BufferGeometry[] = [],
    names: string[] = [];
  function part(name: string, model: Pick<ReturnType<typeof propModel>, 'finish'>, x = 0, y = 0, z = 0) {
    const geometry = model.finish().translate(-x, -y, -z);
    const n = geometry.attributes.position.count;
    const ids = new Uint16Array(n * 4),
      weights = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      ids[4 * i] = parts.length;
      weights[4 * i] = 1;
    }
    geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(ids, 4));
    geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4));
    parts.push(geometry);
    names.push(name);
  }
  const bike = propModel();
  const moving = { lights: !parked, rear: propModel(), front: propModel(), cranks: propModel(), fork: propModel() };
  const offset = cargo ? -0.29 : 0;
  if (motor) {
    const { front, rear } = hubs(motor);
    const piece = (id: string) => ({ finish: () => motorPart(motor, id) });
    part('Rear wheel', piece('Rear'), -0.68, rear);
    part('Front wheel', piece('Front'), 0.7, front);
    part('Fork', piece('Fork'), 0.46, 0);
    part('Fork slider', piece('Slider'), 0.7, front);
    part('Frame', piece('Body'));
    // Retain independent foot contacts without rendering pedal arms.
    moving.cranks.box(0, 0, 0, 0.01, 0.01, 0.01, '#282934');
    part('Cranks', moving.cranks);
  } else {
    bicycle(bike, 0, parked ? style : style % 3, cargo, true, moving);
    part('Rear wheel', moving.rear, -0.55 + offset, radius);
    part('Front wheel', moving.front, cargo ? 0.9 : 0.56, cargo ? 0.248 : radius);
    part('Fork', moving.fork, stem + offset, 0);
    part('Cranks', moving.cranks, axle + offset, 0.318);
    part('Frame', bike);
  }
  for (const sign of sides) {
    const pedal = propModel();
    pedal.box(0, 0, 0, 0.096, 0.019, 0.102, '#1b2020');
    pedal.box(0.049, 0, 0, 0.005, 0.012, 0.062, '#d39832');
    part('Pedal ' + sign, pedal);
  }
  const fitted = commuter(style, parts.length, parked);
  if (fitted) {
    // The local or remote player supplies their own body on a parked bike.
    // Retain the joint controls but skip the invisible NPC geometry.
    if (!parked) parts.push(fitted.geometry);
    names.push(...fitted.names);
  } else {
    // Preserve the lightweight stand-in when playing without the model.
    const head = propModel(),
      torso = propModel();
    const coat = ['#e05732', '#3c6380', '#e8af38', '#498774'][style % 4];
    const skin = ['#bd7f5e', '#f2be96', '#75422f', '#e3b697'][style % 4];
    const denim = '#233449';
    let section = torso;
    const oval = (x: number, y: number, z: number, w: number, h: number, d: number, c: string, angle = 0) =>
      section.paint(new T.SphereGeometry(1, 16, 12).scale(w, h, d).rotateZ(angle).translate(x, y, z), c);
    oval(-0.14, 1.012, 0, 0.151, 0.117, 0.166, denim);
    oval(-0.046, 1.259, 0, 0.144, 0.33, 0.198, coat, -0.35);
    oval(-0.189, 1.308, 0, 0.085, 0.234, 0.163, '#432d27', -0.31);
    oval(-0.244, 1.299, 0, 0.059, 0.179, 0.137, '#ad7557', -0.31);
    torso.rod([0.04, 1.456, 0], [0.098, 1.607, 0], 0.068, skin);
    section = head;
    oval(0.132, 1.644, 0, 0.124, 0.139, 0.108, skin);
    oval(0.104, 1.717, 0, 0.141, 0.092, 0.121, '#422a21');
    oval(0.111, 1.766, 0, 0.168, 0.088, 0.135, style % 2 ? '#e7e5df' : '#374951', -0.12);
    for (const z of [-0.055, 0, 0.055]) oval(0.123, 1.838, z, 0.086, 0.011, 0.014, '#253034', -0.09);
    oval(0.247, 1.625, 0, 0.019, 0.027, 0.02, skin);
    for (const sign of [-1, 1]) {
      oval(0.114, 1.645, 0.105 * sign, 0.023, 0.033, 0.016, skin);
      oval(0.237, 1.664, 0.045 * sign, 0.009, 0.009, 0.011, '#3b2b26');
    }
    part('Torso', torso, -0.139, 1.019);
    part('Head', head, 0.098, 1.607);
    for (const sign of sides) {
      const arm = propModel(),
        forearm = propModel(),
        shin = propModel(),
        thigh = propModel(),
        shoe = propModel();
      arm.paint(new T.SphereGeometry(1, 12, 10).scale(0.065, 0.181, 0.07).translate(0, -0.129, 0), coat);
      forearm.rod([0, 0, 0], [0, -0.255, 0], 0.044, skin, 14);
      forearm.paint(new T.SphereGeometry(0.044, 10, 8), skin);
      forearm.paint(new T.SphereGeometry(0.051, 10, 8).translate(0, -0.255, 0), skin);
      part('Arm ' + sign, arm);
      part('Forearm ' + sign, forearm);
      thigh.paint(new T.SphereGeometry(1, 12, 10).scale(0.093, 0.261, 0.079).translate(0, -0.196, 0), denim);
      shin.rod([0, 0, 0], [0, -0.423, 0], 0.055, denim, 14);
      shin.paint(new T.SphereGeometry(0.067, 10, 8), denim);
      shoe.paint(new T.SphereGeometry(1, 12, 8).scale(0.134, 0.054, 0.054).translate(0.046, -0.036, 0), '#ede4d3');
      part('Thigh ' + sign, thigh);
      part('Shin ' + sign, shin);
      part('Shoe ' + sign, shoe);
    }
  }
  const geometry = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());
  let distant: T.BufferGeometry | undefined;
  if (!parked && fitted?.streetTriangles) {
    // Blender places the fine detail last. Share both GPU buffers and the
    // skeleton, with a separate draw range for riders across the street.
    const detail = fitted.geometry.index!.count - 3 * fitted.streetTriangles;
    distant = new T.BufferGeometry();
    distant.attributes = geometry.attributes;
    distant.setIndex(geometry.index);
    distant.setDrawRange(0, geometry.index!.count - detail);
    geometry.addEventListener('dispose', () => distant?.dispose());
  }
  return { geometry, distant, names, style, cargo, motor, inverses: fitted?.inverses };
}

// +X faces forward and +Z is the rider's right. Moving forward therefore
// spins the wheels and cranks clockwise, with a negative rotation around Z.
export function cyclist(shape: ReturnType<typeof cyclistShape>, material: T.Material, seed: number) {
  const root = new T.SkinnedMesh(shape.geometry, material);
  // Keep the frame and the person in the same draw. The rider's group
  // can move relative to the frame without changing the bind pose.
  const rider = new T.Group();
  rider.name = 'Cyclist ' + shape.style;
  root.add(rider);
  const bones = shape.names.map((name) => {
    const b = new T.Bone();
    b.name = name;
    (/^(Rear|Front|Fork|Cranks|Frame|Pedal)/.test(name) ? root : rider).add(b);
    return b;
  });
  const skeleton = new T.Skeleton(bones);
  if (shape.inverses) {
    const { inverses } = shape;
    skeleton.boneInverses.splice(bones.length - inverses.length, inverses.length, ...inverses);
  }
  root.bind(skeleton, new T.Matrix4());
  root.boundingSphere = new T.Sphere(new T.Vector3(0, 0.92, 0), 1.42);
  receiveStreetSun(root, true);
  const bone = (name: string) => bones[shape.names.indexOf(name)];
  const rear = bone('Rear wheel'),
    front = bone('Front wheel'),
    frame = bone('Frame'),
    slider = bone('Fork slider'),
    fork = bone('Fork'),
    cranks = bone('Cranks'),
    head = bone('Head'),
    torso = bone('Torso');
  torso.position.set(-0.139, 1.019, 0);
  const offset = shape.cargo ? -0.29 : 0;
  const hub = shape.motor && hubs(shape.motor);
  rear.position.set(hub ? -0.68 : -0.55 + offset, hub?.rear ?? radius, 0);
  fork.position.set(hub ? 0.46 : stem + offset, 0, 0);
  head.position.set(0.098, 1.607, 0);
  cranks.position.set(axle + offset, 0.318, 0);
  const limbs = sides.map((sign) => ({
    sign,
    arm: bone('Arm ' + sign),
    forearm: bone('Forearm ' + sign),
    palm: bone('Palm ' + sign),
    upper: bone('Thigh ' + sign),
    lower: bone('Shin ' + sign),
    shoe: bone('Shoe ' + sign),
    pedal: bone('Pedal ' + sign),
  }));
  const span = new T.Vector3(),
    hinge = new T.Vector3(),
    hand = new T.Vector3();
  const interval = 18 + 7 * seed;
  const glancePeriod = 6.4 + (seed % 1) * 2.8;
  let gaze = seed * glancePeriod;
  let travel = seed * interval;
  let stopped = 0,
    support = 0,
    phase = (seed * 6) % (2 * Math.PI),
    roll = 0,
    steer = 0,
    bank = 0;
  let speed = 0;
  function drive(wheel: number, angle: number, steering: number, dive = 0, bump = 0) {
    phase = angle;
    fork.rotation.y = steering;
    rear.rotation.z = wheel;
    if (hub) {
      // Rotate the sprung assembly about the rear axle, independently
      // of the camera and wheel spin. Pegs and grips travel with it.
      frame.rotation.z = -Math.atan2(dive, 1.38);
      frame.position.copy(rear.position).applyQuaternion(frame.quaternion).negate().add(rear.position);
      fork.position.set(0.46, 0, 0).applyQuaternion(frame.quaternion).add(frame.position);
      fork.rotation.set(0, steering, frame.rotation.z, 'ZYX');
      front.position
        .set(0.24, hub.front, 0)
        .applyQuaternion(fork.quaternion)
        .add(fork.position);
      // Slide parallel to the baked tubes until the tyre meets the
      // surface sampled ahead of the chassis. The calliper never spins.
      span.set(-0.141, 0.746 - hub.front, 0).applyQuaternion(fork.quaternion);
      front.position.addScaledVector(span, (hub.front + bump - front.position.y) / span.y);
      slider.position.copy(front.position);
      slider.quaternion.copy(fork.quaternion);
      front.rotation.set(0, steering, (wheel * hub.rear) / hub.front, 'YXZ');
      for (const { sign, pedal } of limbs)
        pedal.position.set(0.062, 0.295, sign * 0.204).applyQuaternion(frame.quaternion).add(frame.position);
      return;
    }
    front.position
      .set((shape.cargo ? 0.9 : 0.56) - fork.position.x, shape.cargo ? 0.248 : radius, 0)
      .applyAxisAngle(spin, steering)
      .add(fork.position);
    front.rotation.set(0, steering, shape.cargo ? (wheel * radius) / 0.248 : wheel, 'YXZ');
    cranks.rotation.z = -angle;
    for (const { sign, pedal } of limbs)
      pedal.position.set(
        axle + offset + sign * stroke * Math.cos(angle),
        0.318 - sign * stroke * Math.sin(angle),
        sign * 0.118,
      );
  }
  function update(dt: number, distance: number, rate: number, braking = false, range = 0) {
    if (shape.distant && (range > 26 || range < 22)) root.geometry = range > 26 ? shape.distant : shape.geometry;
    speed = dt ? distance / dt : 0;
    stopped = speed < 0.05 ? stopped + dt : 0;
    support = T.MathUtils.damp(support, stopped > 0.24 ? 1 : 0, speed > 0.1 ? 18 : 9, dt);
    const target = Math.atan2(1.11 * rate, Math.max(3, speed));
    steer = T.MathUtils.damp(steer, T.MathUtils.clamp(target, -0.56, 0.56), 13, dt);
    bank = T.MathUtils.damp(bank, T.MathUtils.clamp(-Math.atan((rate * speed) / 9.81), -0.29, 0.29), 7, dt);
    root.rotation.x = bank;
    // Keep the eyes level on bends. On straights, briefly look to either
    // side, easing back to the road before the next pedal effort.
    gaze = (gaze + dt) % (2 * glancePeriod);
    const t = gaze % glancePeriod;
    const glance = T.MathUtils.smoothstep(t, 0, 0.32) - T.MathUtils.smoothstep(t, 0.59, 1.12);
    const look = glance * (gaze < glancePeriod ? 0.27 : -0.27) * (1 - T.MathUtils.smoothstep(Math.abs(steer), 0.03, 0.22));
    head.rotation.set(-0.65 * bank, steer * 0.87 + look, -0.055 + 0.018 * Math.sin(gaze * Math.PI * 4 / glancePeriod));
    roll = (roll - distance / radius) % (2 * Math.PI);
    // Rest the cranks on a bend or while braking, and occasionally
    // coast on a straight. Each rider has a different cruising rhythm.
    travel = (travel + distance) % interval;
    const coasting = speed > 0.05 && (braking || Math.abs(rate) > 0.86 || (speed > 3.1 && travel < 4.2));
    if (!coasting) phase = (phase + distance * 1.39) % (2 * Math.PI);
    drive(roll, phase, steer);
    seat(steer, support);
    return coasting;
  }
  function seat(steer: number, support: number) {
    const effort = (1 - support) * Math.min(speed / 3, 1);
    torso.rotation.set(effort * Math.sin(phase) * 0.016, steer * 0.14 + effort * Math.cos(phase) * 0.026, 0);
    head.position.set(0.237, 0.588, 0).applyQuaternion(torso.quaternion).add(torso.position);
    for (const { sign, arm, forearm, palm, upper, lower, shoe, pedal } of limbs) {
      // Keep the grip anchored to the rotating bars, solving the hinge
      // backwards and out from the shoulder to clear the rider's ribs.
      hand
        .set(0.31 - stem, 1.067, sign * 0.204)
        .applyAxisAngle(spin, steer)
        .add(fork.position);
      if (palm) {
        palm.position.copy(hand);
        palm.rotation.y = steer;
      }
      arm.position.set(0.197, 0.424, sign * 0.181).applyQuaternion(torso.quaternion).add(torso.position);
      span.subVectors(hand, arm.position);
      const d = span.length(),
        a = (0.263 ** 2 - 0.255 ** 2 + d * d) / (2 * d);
      span.normalize();
      hinge.set(-0.75, -0.24, 0.55 * sign);
      hinge
        .addScaledVector(span, -span.dot(hinge))
        .normalize()
        .multiplyScalar(Math.sqrt(Math.max(0, 0.263 ** 2 - a * a)))
        .addScaledVector(span, a);
      arm.quaternion.setFromUnitVectors(down, span.copy(hinge).normalize());
      forearm.position.addVectors(arm.position, hinge);
      forearm.quaternion.setFromUnitVectors(down, span.subVectors(hand, forearm.position).normalize());
      const foot = sign > 0 ? support : 0;
      // Roll about the foot's pressure point, never the ankle. At rest
      // lower the right toe to the road and let the knee open outwards.
      const pitch = -0.066 - sign * (0.096 * Math.sin(phase) + 0.046 * Math.cos(phase));
      const ball = span.set(0.046, -0.1, 0).applyAxisAngle(rollAxis, pitch);
      shoe.position.set(
        T.MathUtils.lerp(pedal.position.x - ball.x, -0.175, foot),
        T.MathUtils.lerp(pedal.position.y - ball.y, 0.197, foot),
        sign * (0.118 + 0.099 * foot),
      );
      shoe.rotation.z = T.MathUtils.lerp(pitch, -0.96, foot);
      upper.position.set(-0.139, 1.019 - 0.02 * foot, sign * 0.118);
      span.subVectors(shoe.position, upper.position);
      const length = span.length();
      span.normalize();
      hinge.set(1, 0, sign * 0.08);
      hinge.addScaledVector(span, -span.dot(hinge)).normalize()
        .multiplyScalar(Math.sqrt(Math.max(0, 0.423 ** 2 - (length / 2) ** 2)))
        .addScaledVector(span, length / 2);
      upper.quaternion.setFromUnitVectors(down, span.copy(hinge).normalize());
      lower.position.addVectors(upper.position, hinge);
      lower.quaternion.setFromUnitVectors(down, span.subVectors(shoe.position, lower.position).normalize());
    }
  }
  update(0, 0, 0);
  return {
    root,
    update,
    drive,
    seat,
    get support() {
      return support;
    },
    rider,
    torso,
    head,
    limbs,
    frame,
    front,
    fork,
    rear,
    cranks,
    style: shape.style,
    cargo: shape.cargo,
    motor: shape.motor,
    get speed() {
      return speed;
    },
  };
}
