import * as T from 'three';
import { axleOffset, tyreRadius, halfTrack } from './livingVehicles.ts';

type RoadHeight = (x: number, z: number) => number;
const { clamp, damp } = T.MathUtils;

// Exact critically damped response over a frame. Bound the travel so
// that the body stays in the wheel arches even on a steep approach.
// A zero-time placement samples the new street without carrying motion.
function spring(rate: number, travel: number, movingBase = false) {
  let value = 0,
    speed = 0,
    last = 0,
    placed = false;
  return (goal: number, dt: number) => {
    if (!placed || dt <= 0) {
      placed = true;
      speed = 0;
      return (last = value = goal);
    }
    // When the damper rides on the axle, solve relative to its movement
    // over this step. Both ends then travel together on a constant grade.
    const base = movingBase ? (goal - last) / dt : 0;
    const error = value - (movingBase ? last : goal);
    const relative = speed - base;
    const response = relative + rate * error;
    last = goal;
    const decay = Math.exp(-rate * dt);
    const offset = (error + response * dt) * decay;
    speed = Math.abs(offset) > travel ? 0 : base + (relative - rate * response * dt) * decay;
    return (value = goal + clamp(offset, -travel, travel));
  };
}

// View effects can reuse the four terrain samples without querying the
// street again. Register the live contacts for the lifetime of the car.
type WheelContact = { mesh: T.Mesh; z: number; ground: number; px: number; pz: number };
const contacts = new WeakMap<T.Object3D, readonly WheelContact[]>();
export const wheelContacts = (root: T.Object3D) => contacts.get(root);

// +X points along the bonnet, +Z to the right of the driver. Each wheel
// follows its own contact point. Only the body rocks on the suspension.
export function roadVehicle(
  slot: number,
  shell: T.BufferGeometry,
  tyre: T.BufferGeometry,
  material: T.Material,
  floor: RoadHeight,
) {
  const root = new T.Group();
  const body = new T.Mesh(shell, material);
  const a = axleOffset(slot === 3 ? 'van' : 'car', slot);
  body.name = slot === 3 ? 'Van' : 'Car ' + (slot + 1);
  body.rotation.order = 'ZXY';
  root.add(body);
  const wheels = [a, -a].flatMap((x) =>
    [-halfTrack, halfTrack].map((z) => {
      const mesh = new T.Mesh(tyre, material);
      mesh.name = (x > 0 ? 'Front' : 'Rear') + (z > 0 ? ' right' : ' left');
      mesh.scale.z = Math.sign(z);
      mesh.rotation.order = 'YXZ';
      root.add(mesh);
      return { mesh, x, z, ground: 0, px: 0, pz: 0 };
    }),
  );
  contacts.set(root, wheels);
  const van = slot === 3;
  const roll = spring(van ? 19 : 23, 0.05);
  const suspension = van
    ? { lift: spring(23, 0.052), pitch: spring(18, 0.052) }
    : { front: spring(15, 0.046, true), rear: spring(17, 0.046, true) };
  let roadPitch = 0;
  let speed = 0,
    lean = 0,
    pitch = 0;
  function update(
    x: number,
    z: number,
    dt: number,
    driver?: { yaw: number; steer: number; reverse: boolean; floor?: RoadHeight },
  ) {
    const dx = x - root.position.x,
      dz = z - root.position.z;
    const distance = Math.hypot(dx, dz);
    const previous = speed;
    if (dt > 0) speed = (driver?.reverse ? -distance : distance) / dt;
    let turn = 0;
    if (driver) {
      turn = driver.yaw - root.rotation.y;
      root.rotation.y = driver.yaw;
    } else if (distance > 1e-6 && dt > 0) {
      // A bicycle model with the route going through the midpoint
      // between axles. Solve for the rear tyre's no-slip heading at
      // the midpoint of the step, then turn the two front wheels about
      // the same instantaneous centre, each on a different radius.
      const error = Math.atan2(-dz, dx) - root.rotation.y;
      const limit = Math.min((distance * 0.315) / a, 1.14 * dt);
      turn = clamp(2 * Math.atan2(distance * Math.sin(error), 2 * a + distance * Math.cos(error)), -limit, limit);
      root.rotation.y += turn;
    }
    const c = Math.cos(root.rotation.y),
      s = Math.sin(root.rotation.y);
    for (const w of wheels) {
      const wx = x + c * w.x + s * w.z,
        wz = z - s * w.x + c * w.z;
      const ground = (driver?.floor ?? floor)(wx, wz);
      if (distance > 1e-6 && dt > 0) {
        const rise = clamp(ground - w.ground, -0.25 * distance, 0.25 * distance);
        w.mesh.rotation.z -= ((driver?.reverse ? -1 : 1) * Math.hypot(wx - w.px, wz - w.pz, rise)) / tyreRadius;
        if (!driver && w.x > 0) {
          const forward = Math.sqrt(Math.max(0, distance ** 2 - (a * turn) ** 2));
          w.mesh.rotation.y = Math.atan2(2 * a * turn, forward + w.z * turn);
        }
      }
      if (driver && w.x > 0) {
        const tangent = Math.tan(driver.steer);
        w.mesh.rotation.y = Math.atan2(tangent, 1 + (w.z * tangent) / (2 * a));
      }
      w.ground = ground;
      w.px = wx;
      w.pz = wz;
    }
    const [fl, fr, rl, rr] = wheels;
    const height = (fl.ground + fr.ground + rl.ground + rr.ground) * 0.25;
    const slope = Math.atan((fl.ground + fr.ground - rl.ground - rr.ground) / (4 * a));
    const bank = Math.atan((fl.ground + rl.ground - fr.ground - rr.ground) / (4 * halfTrack));
    if (dt > 0) {
      const load = clamp((speed - previous) / dt, -7, 4);
      pitch = damp(pitch, load * 0.0024, load ? 11 : 7, dt);
      lean = damp(lean, clamp((speed * turn) / dt, -6, 6) * 0.003, 7, dt);
    }
    roadPitch = slope;
    root.position.set(x, height, z);
    const elapsed = distance > Math.max(2, 55 * dt) ? 0 : dt;
    if (!elapsed) lean = pitch = speed = 0;
    const camber = roll(bank + lean, elapsed);
    if (suspension.lift) {
      body.position.y = suspension.lift(height, elapsed) - height;
      body.rotation.set(camber, 0, suspension.pitch(slope + pitch, elapsed));
    } else {
      // The front and rear reach a ridge at different times. Dampen each
      // axle separately and apply load transfer only to the sprung frame.
      const front = suspension.front((fl.ground + fr.ground) / 2, elapsed);
      const rear = suspension.rear((rl.ground + rr.ground) / 2, elapsed);
      body.position.y = (front + rear) / 2 - height;
      body.rotation.set(camber, 0, Math.atan((front - rear) / (2 * a)) + pitch);
    }
    for (const w of wheels) {
      w.mesh.position.set(w.x, tyreRadius + w.ground - height, w.z);
      w.mesh.rotation.x = bank;
    }
    return speed;
  }
  return {
    root,
    body,
    update,
    grade: () => roadPitch,
    wheelAngle: () => wheels[2].mesh.rotation.z,
    motion() {
      const t = Math.tan(wheels[0].mesh.rotation.y);
      return { speed, steer: Math.atan2(t, 1 + (halfTrack * t) / (2 * a)) };
    },
  };
}
