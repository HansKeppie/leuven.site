import * as T from 'three';
import { clearPath, type Point, type Explorer, type WalkGrid, type GameInput } from '../../../shared/game.ts';
import { carPose, seated, stance } from './carPose.ts';
import { estate } from './estate.ts';
import { axleOffset } from './livingVehicles.ts';
import type { Occupied } from './trafficCar.ts';
import { takeCarPose, transfer } from './takeCar.ts';
import type { pedestrian } from './pedestrian.ts';

const { smoothstep, damp, lerp } = T.MathUtils;
const half = Math.PI / 2;
const square = { x: 967.821, z: -151.85, yaw: 0.42 };
const south = { x: 1044, z: -66, yaw: 0.249 };
type Floor = (x: number, z: number) => number;
type Car = ReturnType<typeof estate>;
type Traffic = { kind: string; root: T.Object3D; occupied?: Occupied };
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
function overlaps(
  p: Point,
  yaw: number,
  target: Point,
  kind: string,
  door: boolean,
  recovery = false,
  facing = yaw,
  room = 0,
) {
  if (Math.abs(p.x - target.x) > 6 || Math.abs(p.z - target.z) > 6) return false;
  const { x, z } = local(p, yaw, target);
  // Project the other vehicle onto each axis separately. In the
  // opposite lane its length should not count against lateral room.
  const length = kind === 'driving' ? 2.36 : kind === 'cycling' ? 0.96 : 0.285;
  const width = kind === 'driving' ? 0.984 : kind === 'cycling' ? 0.335 : 0.285;
  const angle = kind === 'walking' ? 0 : facing - yaw;
  const c = Math.abs(Math.cos(angle)),
    s = Math.abs(Math.sin(angle));
  const along = length * c + width * s,
    across = width * c + length * s;
  return (
    (Math.abs(x) < 2.24 + along + room && Math.abs(z) < 0.936 + across + room) ||
    (door && Math.abs(x) < (recovery ? 1.31 : 1.02) + along && z < 0 && z > (recovery ? -3.18 : -2.04) - across)
  );
}
export function parkedCar(scene: T.Scene, floor: Floor, start: Point = square) {
  let car = estate(floor);
  let { root, body } = car;
  let axle = axleOffset('car', car.slot);
  const parked = new Set([car]);
  const drivers = new Set<Occupied['driver']>();
  let motorist: Occupied['driver'] | undefined,
    elapsed = 0;
  let selected: { target: Car; occupied?: Occupied } | undefined;
  scene.add(root);
  let boom = 1;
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
    car.update(state.x, state.z, dt, { yaw: state.yaw, steer, reverse, floor });
  }
  update(0);
  const at = (x: number, z: number) => world(state, state.yaw, x, z);
  function ground(x: number, z: number, cabin = body) {
    const p = cabin.localToWorld(new T.Vector3(x, 0, z));
    p.y = floor(p.x, p.z);
    return cabin.worldToLocal(p).y;
  }
  function blocks(p: Point, kind: string, facing?: number) {
    for (const c of parked)
      if (
        overlaps(
          c.root.position,
          c.root.rotation.y,
          p,
          kind,
          c === car && active && time < seated,
          c === car && !!motorist,
          facing,
          // Leave enough room to steer away as either heading changes.
          kind === 'driving' || kind === 'cycling' ? 0.18 : 0,
        )
      )
        return true;
    for (const d of drivers)
      if (
        d !== motorist &&
        Math.hypot(d.root.position.x - p.x, d.root.position.z - p.z) <
          (kind === 'driving' ? 2.51 : kind === 'cycling' ? 1.23 : 0.45)
      )
        return true;
    return false;
  }
  function blockedByTraffic(road: Road, p: Point, yaw: number, door: boolean, target = car, recovery = false) {
    for (const a of road.traffic())
      if (a.root !== target.root && overlaps(p, yaw, a.root.position, a.kind, door, recovery, a.root.rotation.y))
        return true;
    for (const c of parked)
      if (c !== target && overlaps(p, yaw, c.root.position, 'driving', door, recovery, c.root.rotation.y)) return true;
    for (const d of drivers)
      if (d !== motorist && overlaps(p, yaw, d.root.position, 'walking', door, recovery)) return true;
    return false;
  }
  function clear(nav: WalkGrid, road: Road, target = car, recovery = false) {
    const { position, rotation } = target.root;
    if (blockedByTraffic(road, position, rotation.y, true, target, recovery)) return false;
    const span = recovery ? 6 : 5;
    for (let i = -span; i <= 5; i++)
      for (let j = 4; j <= (recovery ? 15 : 10); j++) {
        const p = world(position, rotation.y, i * 0.21, -j * 0.21);
        if (
          !nav.positionOpen(p) ||
          road.service.covers(p) ||
          Math.abs(ground(i * 0.21, -j * 0.21, target.body)) > 0.145
        )
          return false;
      }
    return true;
  }
  function prompt(person: Explorer, nav: WalkGrid, road: Road) {
    selected = undefined;
    if (active) {
      if (time < seated || speed !== 0) return;
      return clear(nav, road)
        ? { target: root, label: 'Park and exit (E)' }
        : { target: root, label: 'Move for door clearance', blocked: true };
    }
    function beside(target: Car, occupied?: Occupied) {
      const {
        position: p,
        rotation: { y: yaw },
      } = target.root;
      if (
        Math.hypot(person.x - p.x, person.z - p.z) > 2.6 ||
        !target.root.visible ||
        Math.abs(floor(p.x, p.z) - p.y) > 0.45
      )
        return;
      const { x, z } = local(p, yaw, person);
      if (x < -1.32 || x > 0.53 || z > -1.16 || z < -2.04) return;
      if (occupied && (!occupied.driver.root.children.length || target.motion().speed > 2.32)) return;
      if (!clearPath(nav, person, world(p, yaw, stance.x, stance.z)) || !clear(nav, road, target, !!occupied)) return;
      selected = { target, occupied };
      return { target: target.root, label: occupied ? 'Take vehicle (E)' : 'Drive car (E)' };
    }
    for (const c of parked) {
      const offer = beside(c);
      if (offer) return offer;
    }
    for (const { occupied } of road.traffic())
      if (occupied) {
        const offer = beside(occupied.car, occupied);
        if (offer) return offer;
      }
  }
  function action(person: Explorer) {
    if (active) {
      if (time === seated && !speed) leaving = true;
      return;
    }
    if (selected) {
      const { target, occupied } = selected;
      selected = undefined;
      if (occupied) {
        if (!target.root.visible || target.motion().speed > 2.32 || !occupied.claim()) return;
        motorist = occupied.driver;
        scene.attach(motorist.root);
        drivers.add(motorist);
        parked.add(target);
        target.root.name = 'Taken car';
        ({ speed, steer } = target.motion());
      }
      car = target;
      ({ root, body } = car);
      axle = axleOffset('car', car.slot);
      state.x = root.position.x;
      state.z = root.position.z;
      state.yaw = root.rotation.y;
    }
    from = { ...person };
    const reach = at(stance.x, stance.z);
    duration = Math.max(speed ? 0.46 : 0.26, Math.hypot(person.x - reach.x, person.z - reach.z) / 1.62);
    elapsed = time = -duration;
    active = true;
    leaving = braking = false;
  }
  function placeDriver(pose: ReturnType<typeof takeCarPose>, dt: number) {
    if (!motorist) return;
    const { driver, recover } = pose;
    const actor = motorist.root;
    actor.position.copy(body.localToWorld(driver.place.clone()));
    actor.quaternion.copy(body.getWorldQuaternion(new T.Quaternion())).multiply(driver.turn);
    if (recover > 0) {
      actor.quaternion.slerp(root.quaternion.clone().multiply(driver.turn), recover);
      actor.position.y = lerp(actor.position.y, floor(actor.position.x, actor.position.z), recover);
    }
    motorist.update(dt, 0, false, driver.pose);
    if (recover === 1) motorist = undefined;
  }
  function park() {
    if (motorist) placeDriver(takeCarPose(seated + transfer, 0, ground, car.drop), 0);
    selected = undefined;
    boom = 1;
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
    } else if (motorist) {
      // Preserve the actual wheel angles and roll to rest during
      // the approach. Both characters plant before the reach.
      if (speed) {
        const tick = Math.min(dt, speed / 6);
        speed -= tick * 3;
        speed = roll(nav, road, tick) ? Math.max(0, speed - tick * 3) : 0;
      }
      elapsed += dt;

      steer = damp(steer, 0, 7, dt);
    } else {
      time = Math.min(seated, time + (leaving ? -dt : dt));
      if (leaving) steer = damp(steer, 0, 9, dt);
    }
    update(dt);
    if (motorist) {
      const pair = takeCarPose(elapsed, steer * 1.41, ground, car.drop);
      placeDriver(pair, dt);
      time = pair.time;
      if (time > 0) frame = pair.player;
      if (time <= 0) car.controls(0, steer * 1.41);
    } else if (time > 0) frame = carPose(time, steer * 1.41, ground, car.drop);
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
    if (!frame) return;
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
    road: Road,
  ) {
    if (!frame) return;
    const blend = smoothstep(time, 0, third ? 0.82 : 0.28),
      follow = smoothstep(time, 3.06, seated);
    model.root.visible = third || blend === 1;
    model.root.position.copy(body.localToWorld(frame.place.clone()));
    // Blend in the suspension pitch and camber with the reach. On
    // sloping ground the normal walk starts with an upright torso.
    const weight = frame.pose.weight;
    if (weight < 1) {
      const p = model.root.position;
      p.y = lerp(floor(p.x, p.z), p.y, weight);
    }
    model.root.quaternion
      .copy(root.quaternion)
      .slerp(body.getWorldQuaternion(new T.Quaternion()), weight)
      .multiply(frame.turn);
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
      // A following bus can pull up during the door swing. Tuck
      // the camera in ahead of it, then ease back on departure.
      let clear = 1;
      const height = view.y;
      for (let i = 1; i <= 32; i++) {
        const point = position(target.clone().lerp(view, i / 32));
        let blocked = road.service.covers(point) || !nav.wallClear(point) || floor(point.x, point.z) > point.y - 0.18;
        if (!blocked)
          for (const actor of road.traffic()) {
            if (actor.kind !== 'driving' || !actor.root.visible) continue;
            const other = actor.root;
            if (overlaps(other.position, other.rotation.y, point, 'walking', false)) {
              blocked = true;
              break;
            }
          }
        if (!blocked) continue;
        clear = Math.max(0.31, (i - 1) / 32);
        break;
      }
      boom = Math.min(clear, damp(boom, clear, 4, dt));
      view.lerp(target, 1 - boom);
      view.y = height + (1 - boom) * 1.12;
      rotation.setFromRotationMatrix(new T.Matrix4().lookAt(position(view), position(target), cam.up));
    } else {
      // Sit just ahead of the face so the hands remain on screen,
      // including as the driver leans towards each moving handle.
      const head = model.root.getObjectByName('head');
      const latch = 1 - smoothstep(time, 0.78, 1.66);
      const pull = smoothstep(time, 2.25, 3.18) - smoothstep(time, 3.24, 4.14);
      const faceDriver = motorist ? smoothstep(elapsed, 0.985, 1.79) - smoothstep(elapsed, 2.4, 3.37) : 0;
      const yaw = state.yaw - half - 0.76 * latch + 0.69 * pull - 0.745 * faceDriver;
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
    get root() {
      return root;
    },
    parked,
    drivers,
    step,
    camera,
    action,
    prompt,
    park,
    blocks,
    dispose() {
      for (const d of drivers) d.dispose();
      for (const c of parked) c.dispose();
      drivers.clear();
      parked.clear();
    },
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
            : motorist
              ? 'Taking vehicle'
              : 'Getting in'
          : (speed < 0 ? 'Reverse' : 'Driving') + ' · ' + Math.round(Math.abs(speed) * 3.6) + ' km/h';
    },
    brake() {
      braking = true;
    },
    refresh(revision: number, dt = 0) {
      for (const driver of drivers) if (driver !== motorist) driver.update(dt, 0);
      if (active || revision === terrainRevision) return;
      update(0);
      terrainRevision = revision;
    },
    get backwards() {
      return time < 0 && local(state, state.yaw, from).x > stance.x;
    },
  };
}
