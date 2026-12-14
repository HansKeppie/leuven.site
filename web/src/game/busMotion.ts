import { Euler, MathUtils, Vector3, type Object3D } from 'three';
import type { BusTrip } from './busTrip.ts';
import { turnLimit, wheelAxis } from './driverPose.ts';

type Elevation = (x: number, z: number) => number;
const { damp, clamp, smoothstep } = MathUtils;
// Stadsbus.glb faces -Z. The front axle is slightly further from
// the centre of the vehicle than the rear axle.
const front = 3.1,
  rear = 3.04,
  track = 1.078,
  radius = 0.49;
const base = front + rear;

export function busPose({ x, z, heading }: BusTrip['position'], floor: Elevation, incline: Euler) {
  const f = Math.sin(heading),
    g = Math.cos(heading);
  const road = (along: number, across: number) => floor(x + along * f - across * g, z + along * g + across * f);
  const fl = road(front, -track),
    fr = road(front, track),
    rl = road(-rear, -track),
    rr = road(-rear, track);
  const pitch = Math.atan2(fl + fr - rl - rr, 2 * base);
  const bank = Math.atan2(fr + rr - fl - rl, 4 * track);
  incline.set(pitch, heading + Math.PI, bank, 'YXZ');
  return ((fl + fr) * rear + (rl + rr) * front) / (2 * base);
}

export function busChassis(model: Object3D, floor: Elevation) {
  const wheels = ['FrontLeft', 'FrontRight', 'RearLeft', 'RearRight'].map((suffix) => {
    const mesh = model.getObjectByName('Tyre' + suffix)!;
    return { mesh, previous: new Vector3() };
  });
  const point = new Vector3(),
    up = new Vector3();
  const steering = model.getObjectByName('Stuur')!;
  const doors = [model.getObjectByName('DoorFront')!, model.getObjectByName('DoorBack')!];
  let curvature = 0,
    opening = 0,
    last: number | undefined;
  return (trip: BusTrip, dt: number) => {
    const { x, z, heading } = trip.position;
    const y = busPose(trip.position, floor, model.rotation);
    model.position.set(x, y, z);
    up.set(0, 1, 0).applyQuaternion(model.quaternion);
    // A skip, a fresh clone or a service wrapping to the first stop
    // starts a new track. Never spin through the intervening kilometres.
    const continuous = last !== undefined && trip.s >= last && trip.s - last < 2;
    const moving = continuous && trip.s !== last;
    last = trip.s;
    const delta = trip.path.at(trip.s + 4.8, 1.42).heading - heading;
    const bend = trip.wait ? 0 : clamp(Math.atan2(Math.sin(delta), Math.cos(delta)) / 4.8, -0.109, 0.109);
    // Limit the steering rate even at a tight bend between map segments.
    const change = damp(curvature, bend, 6, dt) - curvature;
    curvature = continuous ? curvature + clamp(change, -0.27 * dt, 0.27 * dt) : bend;
    const steer = clamp(Math.atan(base * curvature) * 1.25, -turnLimit, turnLimit);
    steering.quaternion.setFromAxisAngle(wheelAxis, steer);
    for (const { mesh, previous } of wheels) {
      const p = mesh.position;
      p.y = radius;
      point.copy(p).applyQuaternion(model.quaternion).add(model.position);
      // Suspension travel relative to the tilted chassis. Sample directly
      // under each hub, including when a single tyre crosses a crown.
      const rise = (floor(point.x, point.z) + radius - point.y) / up.y;
      p.y += rise;
      point.addScaledVector(up, rise);
      const turn = p.z < 0 ? Math.atan2(base * curvature, 1 + p.x * curvature) : 0;
      const travel = moving && dt && point.distanceToSquared(previous) < 4 ? point.distanceTo(previous) : 0;
      mesh.rotation.set(mesh.rotation.x - travel / radius, turn, 0, 'YXZ');
      previous.copy(point);
    }
    const target = trip.wait > 0.84 ? 1 : 0;
    if (!continuous) opening = 0;
    opening += clamp(target - opening, -1.37 * dt, 1.37 * dt);
    const shift = smoothstep(opening, 0.12, 1) * 0.605;
    const out = smoothstep(opening, 0, 0.24) * 0.153;
    doors[0].position.set(out, 0, -shift);
    doors[1].position.set(out, 0, shift);
    return steer;
  };
}
