import * as T from 'three';
import { clearPath, type Point, type Explorer, type WalkGrid, type GameInput } from '../../../shared/game.ts';
import { carPose, seated, stance } from './carPose.ts';
import { estate } from './estate.ts';
import { axleOffset } from './livingVehicles.ts';
import type { pedestrian } from './pedestrian.ts';

const { smoothstep, damp, lerp } = T.MathUtils;
const half = Math.PI / 2,
  axle = axleOffset('car', 1);
const square = { x: 967.821, z: -151.85, yaw: 0.42 };
const south = { x: 1044, z: -66, yaw: 0.249 };
type Floor = (x: number, z: number) => number;
type Traffic = { kind: string; root: T.Object3D };
type Road = { traffic: () => Iterable<Traffic>; service: { covers(p: Point): boolean } };

function world(p: Point, yaw: number, x: number, z: number) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  return { x: p.x + x * c + z * s, z: p.z - x * s + z * c };
}
function local(p: Point, yaw: number, other: Point) {
  return world({ x: 0, z: 0 }, -yaw, other.x - p.x, other.z - p.z);
}
// Oriented bounds for the car and, during entry, the doorway and
// recovery step. Use the same test for oncoming traffic and the driver.
function overlaps(p: Point, yaw: number, target: Point, kind: string, door: boolean) {
  if (Math.abs(p.x - target.x) > 6 || Math.abs(p.z - target.z) > 6) return false;
  const { x, z } = local(p, yaw, target);
  const pad = kind === 'driving' ? 2.22 : kind === 'cycling' ? 0.96 : 0.285;
  return (
    (Math.abs(x) < 2.24 + pad && Math.abs(z) < 0.936 + pad) ||
    (door && Math.abs(x) < 1.02 + pad && z < 0 && z > -2.04 - pad)
  );
}
export function parkedCar(scene: T.Scene, floor: Floor, start: Point = square) {
  const car = estate(floor);
  const { root, body } = car;
  scene.add(root);
  let speed = 0,
    steer = 0,
    braking = false,
    active = false,
    leaving = false;
  let time = 0,
    duration = 0,
    terrainRevision = -1;
  let from: Explorer;
  let frame: ReturnType<typeof carPose> | undefined;
  // Choose the initial station bay once. Driving and later travel never
  // reposition the estate, even after the player leaves the district.
  const state = { ...(Math.hypot(start.x - south.x, start.z - south.z) < 29 ? south : square) };
  function update(dt: number) {
    const reverse =
      (state.x - root.position.x) * Math.cos(state.yaw) - (state.z - root.position.z) * Math.sin(state.yaw) < 0;
    car.update(state.x, state.z, dt, { yaw: state.yaw, steer, reverse });
  }
  update(0);
  const at = (x: number, z: number) => world(state, state.yaw, x, z);
  function ground(x: number, z: number) {
    const p = body.localToWorld(new T.Vector3(x, 0, z));
    p.y = floor(p.x, p.z);
    return body.worldToLocal(p).y;
  }
  function blocks(p: Point, kind: string) {
    return overlaps(state, state.yaw, p, kind, active && time < seated);
  }
  function blockedByTraffic(road: Road, p: Point, yaw: number, door: boolean) {
    for (const a of road.traffic()) if (overlaps(p, yaw, a.root.position, a.kind, door)) return true;
    return false;
  }
  function clear(nav: WalkGrid, road: Road) {
    if (blockedByTraffic(road, state, state.yaw, true)) return false;
    for (let i = -5; i <= 5; i++)
      for (let j = 4; j <= 10; j++) {
        const p = at(i * 0.21, -j * 0.21);
        if (!nav.positionOpen(p) || road.service.covers(p) || Math.abs(ground(i * 0.21, -j * 0.21)) > 0.145)
          return false;
      }
    return true;
  }
  function prompt(person: Explorer, nav: WalkGrid, road: Road) {
    if (active) {
      if (time < seated || speed !== 0) return;
      return clear(nav, road) ? { label: 'Park and exit (E)' } : { label: 'Move for door clearance', blocked: true };
    }
    if (Math.hypot(person.x - state.x, person.z - state.z) > 2.6) return;
    const { x, z } = local(state, state.yaw, person);
    if (
      x < -1.32 ||
      x > 0.53 ||
      z > -1.16 ||
      z < -2.04 ||
      !clearPath(nav, person, at(stance.x, stance.z)) ||
      !clear(nav, road)
    )
      return;
    return { label: 'Drive car (E)' };
  }
  function action(person: Explorer) {
    if (active) {
      if (time === seated && !speed) leaving = true;
      return;
    }
    from = { ...person };
    const reach = at(stance.x, stance.z);
    duration = Math.max(0.26, Math.hypot(person.x - reach.x, person.z - reach.z) / 1.62);
    time = -duration;
    active = true;
    leaving = braking = false;
  }
  function park() {
    active = leaving = braking = false;
    time = speed = steer = 0;
    frame = undefined;
    car.controls(0, 0);
    update(0);
  }
  // Sweep the body in small increments. The rear axle follows an arc,
  // so a reversing car backs out on the same line it drove in on.
  function roll(nav: WalkGrid, road: Road, dt: number) {
    const d = speed * dt,
      da = (d * Math.tan(steer)) / (2 * axle);
    const mid = state.yaw + da / 2,
      yaw = state.yaw + da;
    const p = world(state, mid, d, -2 * axle * Math.sin(da / 2));
    if (blockedByTraffic(road, p, yaw, false)) return false;
    for (let i = -6; i <= 6; i++)
      for (let j = -3; j <= 3; j++) {
        if (Math.abs(i) < 6 && Math.abs(j) < 3) continue;
        const test = world(p, yaw, i * 0.37, j * 0.31);
        if (!nav.positionOpen(test) || road.service.covers(test)) return false;
        if (Math.abs(i) === 6 && Math.abs(j) === 3 && Math.abs(floor(test.x, test.z) - root.position.y) > 0.58)
          return false;
      }
    Object.assign(state, p, { yaw });
    return true;
  }
  function step(person: Explorer, input: GameInput, nav: WalkGrid, road: Road, dt: number) {
    if (!active) return;
    const driving = time === seated && !leaving;
    if (driving) {
      const steps = Math.max(1, Math.ceil(dt * 120)),
        tick = dt / steps;
      for (let i = 0; i < steps; i++) {
        steer = damp(steer, -input.strafe * 0.557, 5, tick);
        const target = braking ? 0 : input.forward * (input.forward >= 0 ? 11.8 : 4.6);
        const rate = braking ? 9.8 : target * speed < 0 ? 7.1 : !target ? 2.45 : 4.1;
        speed += T.MathUtils.clamp(target - speed, -rate * tick, rate * tick);
        if (speed && !roll(nav, road, tick)) {
          speed = 0;
          break;
        }
      }
      if (!speed) braking = false;
    } else {
      time = Math.min(seated, time + (leaving ? -dt : dt));
      if (leaving) steer = damp(steer, 0, 9, dt);
    }
    update(dt);
    const approach = smoothstep(time, -duration, 0),
      yaw = state.yaw - half;
    person.yaw =
      approach === 1 ? yaw : from.yaw + approach * Math.atan2(Math.sin(yaw - from.yaw), Math.cos(yaw - from.yaw));
    person.pitch = lerp(from.pitch, -0.146, approach);
    person.velocity = speed;
    if (time <= 0) {
      const p = at(stance.x, stance.z);
      person.x = lerp(from.x, p.x, approach);
      person.z = lerp(from.z, p.z, approach);
      if (leaving) {
        Object.assign(person, p);
        person.yaw = yaw;
        park();
      }
      return;
    }
    frame = carPose(time, steer * 1.41, ground);
    car.controls(frame.angle, steer * 1.41);
    const point = body.localToWorld(frame.place.clone());
    person.x = point.x;
    person.z = point.z;
  }
  function camera(
    cam: T.PerspectiveCamera,
    model: ReturnType<typeof pedestrian>,
    third: boolean,
    dt: number,
    nav: WalkGrid,
  ) {
    if (!frame) return;
    const blend = smoothstep(time, 0, third ? 0.82 : 0.28),
      follow = smoothstep(time, 3.06, seated);
    model.root.visible = third || blend === 1;
    model.root.position.copy(body.localToWorld(frame.place.clone()));
    model.root.quaternion.copy(body.getWorldQuaternion(new T.Quaternion())).multiply(frame.turn);
    model.update(dt, 0, false, frame.pose);
    const target = new T.Vector3();
    const view = new T.Vector3();
    const rotation = new T.Quaternion();
    const position = (p: T.Vector3) => body.localToWorld(p);
    if (third) {
      // Stay outside the swept door during contact. Check the boom on
      // the way back from the car, raising it in a confined street.
      target.set(lerp(-0.19, 0.64, follow), 1.01, lerp(-0.93, -0.26, follow));
      view.set(lerp(-3.71, -6.59, follow), lerp(2.42, 3.32, follow), lerp(-4.36, -0.48, follow));
      for (let i = 1; i <= 16; i++) {
        const point = position(target.clone().lerp(view, i / 16));
        if (nav.wallClear(point) && floor(point.x, point.z) < point.y - 0.18) continue;
        view.lerp(target, 1 - Math.max(0.4, (i - 1) / 16));
        view.y = 4.18;
        break;
      }
      rotation.setFromRotationMatrix(new T.Matrix4().lookAt(position(view), position(target), cam.up));
    } else {
      // Sit just ahead of the face so the hands remain on screen,
      // including as the driver leans towards each moving handle.
      const head = model.root.getObjectByName('head');
      const latch = 1 - smoothstep(time, 0.78, 1.66);
      const pull = smoothstep(time, 2.25, 3.18) - smoothstep(time, 3.24, 4.14);
      const yaw = state.yaw - half - 0.76 * latch + 0.69 * pull;
      if (head) {
        head.getWorldPosition(view);
        view.add(new T.Vector3(-0.105 * Math.sin(yaw), 0.073, -0.105 * Math.cos(yaw)));
      } else position(view.copy(frame.place).add(new T.Vector3(0.21, 1.42, 0)));
      rotation.setFromEuler(new T.Euler(-0.36 - 0.29 * latch - 0.13 * pull, yaw, 0, 'YXZ'));
    }
    cam.position.lerp(view, blend);
    cam.quaternion.slerp(rotation, blend);
  }
  return {
    root,
    step,
    camera,
    action,
    prompt,
    park,
    blocks,
    dispose: car.dispose,
    get active() {
      return active;
    },
    get posed() {
      return !!frame;
    },
    get driving() {
      return active && time === seated && !leaving;
    },
    get status() {
      return !active
        ? undefined
        : time < seated
          ? leaving
            ? 'Stepping out'
            : 'Getting in'
          : (speed < 0 ? 'Reverse' : 'Driving') + ' · ' + Math.round(Math.abs(speed) * 3.6) + ' km/h';
    },
    brake() {
      braking = true;
    },
    refresh(revision: number) {
      if (active || revision === terrainRevision) return;
      update(0);
      terrainRevision = revision;
    },
    get backwards() {
      return time < 0 && local(state, state.yaw, from).x > stance.x;
    },
  };
}
