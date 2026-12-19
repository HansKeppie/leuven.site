import type { Passage } from './pedestrianImpact.ts';
import type { Impact } from './impact.ts';
import { Powertrain, type RoadInput } from './powertrain.ts';
import * as T from 'three';
import { along, type Bay, type StreetParking } from './streetParking.ts';
import { clearPath, type Point, type Explorer, type WalkGrid } from '../../../shared/game.ts';
import type { SharedVehicle } from '../../../shared/presence.ts';
import { blocksEntrance } from './vehicleParking.ts';
import { alongBay, stationBay as square, stationParking } from './stationBay.ts';
import { van } from './van.ts';
import { takeVanPose, vanPose } from './vanPose.ts';
import { cabinSeal } from './cabinSound.ts';
import { carPose, seated, stance as carStance } from './carPose.ts';
import { estate } from './estate.ts';
import { estateFinder } from './estateFinder.ts';
import { axleOffset } from './livingVehicles.ts';
import type { Occupied } from './trafficCar.ts';
import { takeCarPose, transfer } from './takeCar.ts';
import type { pedestrian } from './pedestrian.ts';

const { smoothstep, damp, lerp } = T.MathUtils;
const half = Math.PI / 2;
const south = { x: 1044, z: -66, yaw: 0.249 };
type Floor = (x: number, z: number) => number;
type Car = ReturnType<typeof estate>;
type VehiclePrompt = {
  target: Car['root'];
  label: string;
  blocked?: boolean;
  marker?: Car;
};
type Traffic = { kind: string; root: T.Object3D; occupied?: Occupied; passing?: boolean };
type Road = {
  blocksBike?: (p: Point, kind: string, facing: number) => boolean;
  depart?: (driver: Occupied['driver'], nav: WalkGrid, source: T.Object3D) => void;
  traffic: () => Iterable<Traffic>;
  service: { covers(p: Point): boolean };
};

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
export function overlaps(
  slot: number,
  p: Point,
  yaw: number,
  target: Point,
  kind: string,
  {
    door,
    recovery,
    facing = yaw,
    room = 0,
    otherSlot,
  }: {
    door?: boolean;
    recovery?: boolean;
    facing?: number;
    room?: number;
    otherSlot?: number;
  } = {},
) {
  if (Math.abs(p.x - target.x) > 6 || Math.abs(p.z - target.z) > 6) return false;
  const { x, z } = local(p, yaw, target);
  // Project the other vehicle onto each axis separately. In the
  // opposite lane its length should not count against lateral room.
  const tall = slot === 3;
  const length = otherSlot === 3 ? van.halfLength : kind === 'driving' ? 2.36 : kind === 'cycling' ? 0.96 : 0.285;
  const width = otherSlot === 3 ? van.halfWidth : kind === 'driving' ? 0.984 : kind === 'cycling' ? 0.335 : 0.285;
  const angle = kind === 'walking' ? 0 : facing - yaw;
  const c = Math.abs(Math.cos(angle)),
    s = Math.abs(Math.sin(angle));
  const along = length * c + width * s,
    across = width * c + length * s;
  return (
    (Math.abs(x) < (tall ? van.halfLength : 2.24) + along + room &&
      Math.abs(z) < (tall ? van.halfWidth : 0.936) + across + room) ||
    (door &&
      Math.abs(x) < (tall ? 1.44 : recovery ? 1.31 : 1.02) + along &&
      z < 0 &&
      z > (tall ? (recovery ? -3.4 : -2.54) : recovery ? -3.18 : -2.04) - across)
  );
}

export function placeOccupant(
  { root, body }: Car,
  motorist: Occupied['driver'],
  pose: ReturnType<typeof takeCarPose>,
  floor: Floor,
  dt: number,
) {
  const { driver, recover } = pose;
  const actor = motorist.root;
  actor.position.copy(body.localToWorld(driver.place.clone()));
  actor.quaternion.copy(body.getWorldQuaternion(new T.Quaternion())).multiply(driver.turn);
  if (recover > 0) {
    actor.quaternion.slerp(root.quaternion.clone().multiply(driver.turn), recover);
    actor.position.y = lerp(actor.position.y, floor(actor.position.x, actor.position.z), recover);
  }
  motorist.update(dt, 0, false, driver.pose);
}
export function placePlayer(
  { root, body }: Car,
  model: ReturnType<typeof pedestrian>,
  frame: ReturnType<typeof carPose>,
  floor: Floor,
  dt: number,
) {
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
}
export function parkedCar(scene: T.Scene, floor: Floor, start: Point = square) {
  let car = estate(floor);
  const station = car,
    finder = estateFinder(station.body, station.slot),
    practice = stationParking(scene, floor);
  let { root, body } = car;
  let tall = false,
    stance = carStance;
  let axle = axleOffset('car', car.slot);
  const parked = new Set([car]);
  const drivers = new Set<Occupied['driver']>();
  let motorist: Occupied['driver'] | undefined,
    elapsed = 0;
  // Keep the parked fleet instanced. Only the candidate at the door
  // needs a working cabin, and it is added to the scene on acceptance.
  const cabins = new Map<number, Car>();
  let approachPath: Point[] | undefined;
  type Selection = { path?: Point[]; claim?: () => boolean; target: Car; occupied?: Occupied; valid: () => boolean };
  let selected: Selection | undefined;
  let borrowed: Occupied | undefined;
  let unwinding = false;
  scene.add(root);
  let engine = new Powertrain('car');
  let boom = 1;
  let eyeHeight: number | undefined;
  let recoil: { age: number; power: number; side: number; end: number; flank: number; incoming: number } | undefined;
  let collision: Impact | undefined;
  let pedestrianHit: { root: T.Object3D; motion: Passage } | undefined;
  let speed = 0,
    steer = 0,
    brakeHeld = 0,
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
    car.instruments(speed, active ? engine.revs : 0, active && engine.braking);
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
        overlaps(c.slot, c.root.position, c.root.rotation.y, p, kind, {
          door: c === car && active && time < seated,
          recovery: c === car && !!motorist,
          facing,
          // Leave enough room to steer away as either heading changes.
          room: kind === 'driving' || kind === 'cycling' ? 0.18 : 0,
        })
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
    if (road.blocksBike?.(p, 'driving', yaw)) return true;
    for (const a of road.traffic())
      if (
        a.root !== target.root &&
        overlaps(target.slot, p, yaw, a.root.position, a.kind, {
          door,
          recovery,
          facing: a.root.rotation.y,
          otherSlot: a.occupied?.car.slot,
        })
      ) {
        if (!door && time === seated && a.kind === 'walking' && Math.abs(speed) >= 3.15) {
          pedestrianHit = {
            root: a.root,
            motion: {
              kind: tall ? 'van' : 'car',
              from: { x: state.x, z: state.z }, to: p,
              yaw: yaw - half * Math.sign(speed), speed: Math.abs(speed), height: root.position.y,
            },
          };
        }
        return a.kind === 'driving' ? a.root.position : true;
      }
    for (const c of parked)
      if (
        c !== target &&
        overlaps(target.slot, p, yaw, c.root.position, 'driving', {
          door,
          recovery,
          facing: c.root.rotation.y,
          otherSlot: c.slot,
        })
      )
        return c.root.position;
    for (const d of drivers)
      if (d !== motorist && overlaps(target.slot, p, yaw, d.root.position, 'walking', { door, recovery })) return true;
    return false;
  }
  function clear(nav: Pick<WalkGrid, 'positionOpen'>, road: Road, target = car, recovery = false) {
    const { position, rotation } = target.root;
    if (blockedByTraffic(road, position, rotation.y, true, target, recovery)) return false;
    const high = target.slot === 3;
    const span = recovery ? 6 : 5;
    const depth = high ? (recovery ? 16 : 12) : recovery ? 15 : 10;
    for (let i = -span; i <= (high ? 7 : 5); i++)
      for (let j = 4; j <= depth; j++) {
        const p = world(position, rotation.y, i * 0.21, -j * 0.21);
        if (
          !nav.positionOpen(p) ||
          road.service.covers(p) ||
          road.blocksBike?.(p, 'walking', 0) ||
          Math.abs(ground(i * 0.21, -j * 0.21, target.body)) > 0.145
        )
          return false;
      }
    return true;
  }
  function atDoor(p: Point = state, yaw = state.yaw) {
    return blocksEntrance(p, yaw, tall ? van.halfLength : 2.24, tall ? van.halfWidth : 0.936);
  }
  function prompt(person: Explorer, nav: WalkGrid, road: Road): VehiclePrompt | undefined {
    const previous = selected;
    selected = undefined;
    if (active) {
      if (canCancel()) return { target: root, label: 'Cancel (E)' };
      if (time < seated || speed !== 0) return;
      if (atDoor()) return { target: root, label: 'Move away from the entrance', blocked: true };
      return clear(nav, road)
        ? { target: root, label: 'Park and exit (E)' }
        : { target: root, label: 'Move for door clearance', blocked: true };
    }
    function beside(target: Car, occupied?: Occupied) {
      const p = target.root.position;
      const high = target.slot === 3,
        spot = high ? van.stance : carStance;
      function valid() {
        if (Math.hypot(person.x - p.x, person.z - p.z) > 2.6 || Math.abs(floor(p.x, p.z) - p.y) > 0.45) return false;
        const { x, z } = local(p, target.root.rotation.y, person);
        const speed = target.motion().speed;
        if (!target.root.visible || x < -1.32 || x > 0.53 || z > (high ? -1.36 : -1.16) || z < -2.04) return false;
        if (occupied && (!occupied.driver.root.children.length || speed > 2.32)) return false;
        // A rolling vehicle can pass the shoulder before the player
        // reaches it. Check the end of the braking arc as well as now.
        const coast = occupied ? (speed * speed) / 12 : 0;
        if (x - coast < -1.32) return false;
        if (!clearPath(nav, person, world(p, target.root.rotation.y, spot.x + coast, spot.z))) return false;
        return clear(nav, road, target, !!occupied);
      }
      if (!valid()) return;
      selected = { target, occupied, valid };
      return {
        target: target.root,
        label: occupied ? (high ? 'Take van (E)' : 'Take car (E)') : high ? 'Drive van (E)' : 'Drive car (E)',
        marker: occupied ? target : undefined,
      };
    }
    // Keep an offered neighbour until it goes out of reach, even
    // when another lane gets closer during the same touch.
    if (previous) {
      const onRoad = previous.occupied
        ? Array.from(road.traffic()).some((a) => a.occupied === previous.occupied)
        : parked.has(previous.target);
      if (onRoad) {
        const offer = beside(previous.target, previous.occupied);
        if (offer) return offer;
      }
    }
    for (const c of parked) {
      const offer = beside(c);
      if (offer) return offer;
    }
    for (const { occupied, passing } of road.traffic())
      if (occupied && !passing) {
        const offer = beside(occupied.car, occupied);
        if (offer) return offer;
      }
  }
  function fromBay(b: Bay, parking: StreetParking, p: Explorer, nav: WalkGrid, road: Road) {
    if (active || !parking.available(b) || Math.abs(floor(p.x, p.z) - floor(b.x, b.z)) > 0.63) return;
    const variant = b.site[0] === 'taxi' ? 5 : b.site[0] === 'car' && b.style === 3 ? 4 : b.style;
    if (!cabins.has(variant)) cabins.set(variant, estate(floor, variant));
    const target = cabins.get(variant)!;
    target.update(b.x, b.z, 0, { yaw: b.yaw, steer: 0, reverse: false });
    const space = { positionOpen: (q: Point) => nav.positionOpen(q, b.fixtures) };
    const spot = target.slot === 3 ? van.stance : carStance;
    const goal = along(b, spot.x, spot.z);
    const start = local(b, b.yaw, p);
    const halfLength = target.slot === 3 ? 2.89 : 2.69;
    // From the passenger side, walk round whichever bumper is closer
    // and clear. Never interpolate the approach through the cabin.
    const options: Point[][] = [];
    if (start.z < -0.96) options.push([goal]);
    const end = start.x > 0 ? halfLength : -halfLength;
    for (const u of [end, -end]) options.push([...(start.z > 0 ? [along(b, u, 1.43)] : []), along(b, u, -1.43), goal]);
    const free = (q: Point) =>
      nav.positionOpen(q) && !road.service.covers(q) && !blocks(q, 'walking') && !road.blocksBike?.(q, 'walking', 0);
    const path = options.find((points) =>
      points.every((q, i) => clearPath({ positionOpen: free }, i ? points[i - 1] : p, q)),
    );
    if (!path) return;
    const valid = () => parking.available(b) && clear(space, road, target);
    if (!valid()) return;
    selected = {
      target,
      valid,
      path,
      claim: () => {
        if (!parking.claim(b)) return false;

        cabins.delete(variant);
        target.root.name = target.slot === 3 ? 'Taken van' : 'Taken car';
        target.root.userData.trafficId = b.key;
        parked.add(target);
        scene.add(target.root);
        return true;
      },
    };
    return { target: target.root, label: target.slot === 3 ? 'Steal van (E)' : 'Steal car (E)' };
  }
  function canCancel() {
    if (leaving || unwinding) return false;
    if (borrowed) return elapsed + duration > 0.18 && elapsed < 0.84;
    // Keep the original door clear while reversing a step. Stop offering
    // cancellation once the player starts pulling the door closed.
    return !tall && time >= 0.3 && time < 3.21;
  }
  function use(target: Car) {
    car = target;
    ({ root, body } = car);
    tall = car.slot === 3;
    engine = new Powertrain(tall ? 'van' : 'car');
    stance = tall ? van.stance : carStance;
    axle = axleOffset(tall ? 'van' : 'car', car.slot);
    state.x = root.position.x;
    state.z = root.position.z;
    state.yaw = root.rotation.y;
  }
  function action(person: Explorer) {
    if (active) {
      if (canCancel()) {
        unwinding = true;
        if (!borrowed) leaving = true;
      } else if (time === seated && !speed && !atDoor()) leaving = true;
      return;
    }
    if (selected) {
      const { target, occupied, valid, claim, path } = selected;
      selected = undefined;
      approachPath = path;
      if (!valid() || (claim && !claim())) return;
      if (occupied) {
        if (!target.root.visible || target.motion().speed > 2.32 || !occupied.claim()) return;
        borrowed = occupied;
        motorist = occupied.driver;
        scene.attach(motorist.root);
        drivers.add(motorist);
        parked.add(target);
        target.root.name = target.slot === 3 ? 'Taken van' : 'Taken car';
        ({ speed, steer } = target.motion());
      }
      use(target);
    } else return;
    from = { ...person };
    const reach = at(stance.x, stance.z);
    duration = Math.max(speed ? 0.46 : 0.26, Math.hypot(person.x - reach.x, person.z - reach.z) / 1.62);
    if (approachPath && approachPath.length > 1) {
      let distance = 0;
      const path = approachPath;
      path.forEach((point, i) => {
        const prev = i ? path[i - 1] : person;
        distance += Math.hypot(point.x - prev.x, point.z - prev.z);
      });
      duration = distance / 2.95;
    }
    elapsed = time = -duration;
    active = true;
    leaving = braking = false;
  }
  function placeDriver(pose: ReturnType<typeof takeCarPose>, dt: number) {
    if (!motorist) return;
    placeOccupant(car, motorist, pose, floor, dt);
    if (pose.recover === 1) motorist = undefined;
  }
  function takeover(t: number, wheel: number) {
    return tall ? takeVanPose(t, wheel, ground) : takeCarPose(t, wheel, ground, car.drop);
  }
  function park() {
    pedestrianHit = recoil = collision = undefined;
    const resume = borrowed;
    if (resume) {
      parked.delete(resume.car);
      drivers.delete(resume.driver);
      borrowed = undefined;
      motorist = undefined;
    }
    unwinding = false;
    if (motorist) placeDriver(takeover(seated + transfer, 0), 0);
    selected = undefined;
    boom = 1;
    eyeHeight = undefined;
    active = leaving = braking = false;
    time = speed = steer = 0;
    frame = undefined;
    if (resume) {
      resume.resume();
      use(parked.values().next().value!);
    } else {
      car.controls(0, 0);
      update(0);
    }
  }
  // Door clearance and pedestrian right of way can also stop a car.
  // Reserve the impact response for contact with solid geometry.
  function hit(x: number, z: number) {
    if (time !== seated || Math.abs(speed) < 4.6) return false;
    const power = Math.min(1, (Math.abs(speed) - 1.8) / 22) * (Math.abs(x) < 1.65 ? 0.62 : 1);
    const end = Math.sign(speed);
    recoil = { age: 0, power, side: z, end, flank: 0, incoming: Math.abs(speed) };
    collision = { kind: 'car', ...at(x, z), yaw: state.yaw - half * end, power };
    car.dent(x, z, power);
    return false;
  }
  // Sweep the body in small increments. The rear axle follows an arc,
  // so a reversing car backs out on the same line it drove in on.
  function roll(nav: WalkGrid, road: Road, dt: number) {
    const d = speed * dt,
      da = (d * Math.tan(steer)) / (2 * axle);
    const mid = state.yaw + da / 2,
      yaw = state.yaw + da;
    const p = world(state, mid - engine.slip, d, -2 * axle * Math.sin(da / 2));
    const contact = blockedByTraffic(road, p, yaw, false);
    const halfLength = tall ? van.halfLength : 2.22, halfWidth = tall ? van.halfWidth : 0.93;
    if (contact && contact !== true) {
      const q = local(p, yaw, contact);
      return hit(T.MathUtils.clamp(q.x, -halfLength, halfLength), T.MathUtils.clamp(q.z, -halfWidth, halfWidth));
    }
    if (contact || (atDoor(p, yaw) && !atDoor())) return false;
    for (let i = -6; i <= 6; i++)
      for (let j = -3; j <= 3; j++) {
        if (Math.abs(i) < 6 && Math.abs(j) < 3) continue;
        const x = i * (halfLength / 6), z = j * (halfWidth / 3);
        const test = world(p, yaw, x, z);
        if (!nav.positionOpen(test) || road.service.covers(test)) {
          // A flat wall often hits the whole bumper within one tick.
          // Average the contacts so it doesn't always dent the left lamp.
          let sum = z, count = 1;
          if (Math.abs(i) === 6 && Math.abs(speed) >= 4.6)
            for (let k = j + 1; k <= 3; k++) {
              const offset = k * (halfWidth / 3);
              const q = world(p, yaw, x, offset);
              if (!nav.positionOpen(q) || road.service.covers(q)) {
                sum += offset;
                count++;
              }
            }
          return hit(x, sum / count);
        }
        if (Math.abs(i) === 6 && Math.abs(j) === 3 && Math.abs(floor(test.x, test.z) - root.position.y) > 0.58)
          return hit(x, z);
      }
    Object.assign(state, p, { yaw });
    return true;
  }
  function step(person: Explorer, input: RoadInput, nav: WalkGrid, road: Road, dt: number) {
    if (!active) return;
    if (recoil && (recoil.age += dt) > 1.48) recoil = undefined;
    const driving = time === seated && !leaving;
    // Allow time to step up to the cab without slowing the approach.
    const actionTime = tall && time >= 0 ? dt * 0.828 : dt;
    if (driving) {
      if (car === station && finder.ready) finder.collect();
      const parking = car === station && input.forward < 0 && !input.sprint && alongBay(state.x, state.z, state.yaw);
      const steps = Math.max(1, Math.ceil(dt * 120)),
        tick = dt / steps;
      for (let i = 0; i < steps; i++) {
        // Do not feed suspension motion back into the engine.
        speed = engine.step(speed, input, tick, braking, car.grade(), parking);
        steer = engine.turn;
        if (speed && !roll(nav, road, tick)) {
          engine.hit(speed);
          speed = 0;
          break;
        }
      }
      // A quick key press can straddle a render frame. Keep that stop
      // request latched just like a tap between frames. A sustained pedal
      // returns control to the accelerator as soon as the driver lifts.
      if (braking && input.brake) brakeHeld += dt;
      if (!speed || brakeHeld >= 0.17) braking = false;
    } else if (motorist) {
      // Preserve the actual wheel angles and roll to rest during
      // the approach. Both characters plant before the reach.
      if (speed) {
        const tick = Math.min(dt, speed / 6);
        speed -= tick * 3;
        speed = roll(nav, road, tick) ? Math.max(0, speed - tick * 3) : 0;
      }
      // Until contact, reverse the reach on cancel or if the door
      // sweep becomes occupied. Let the vehicle finish braking.
      if (elapsed < 0.84 && !unwinding && !clear(nav, road, car, true)) unwinding = true;
      if (unwinding && elapsed <= 0) {
        update(dt);
        if (!speed) {
          person.velocity = 0;
          park();
        }
        return;
      }
      elapsed += unwinding ? -actionTime : actionTime;
      steer = damp(steer, 0, 7, dt);
    } else {
      time = Math.min(seated, time + (leaving ? -actionTime : actionTime));
      if (leaving) steer = damp(steer, 0, 9, dt);
    }
    update(dt);
    if (motorist) {
      if (unwinding && elapsed <= 0) {
        person.velocity = 0;
        park();
        return;
      }
      const pair = takeover(elapsed, steer * 1.41);
      placeDriver(pair, dt);
      time = pair.time;
      if (time > 0) frame = pair.player;
      if (time <= 0) car.controls(0, steer * 1.41);
    } else if (time > 0)
      frame = tall ? vanPose(time, steer * 1.41, ground) : carPose(time, steer * 1.41, ground, car.drop);
    if (recoil && frame) {
      const { age, power, end, side } = recoil;
      const dip = power * Math.exp(-5.3 * age) * Math.sin(17 * age);
      body.rotation.z -= 0.104 * end * dip;
      body.rotation.x += 0.11 * side * dip;
      const belt = power * Math.exp(-6 * age) * Math.sin(19 * age);
      frame.pose.pitch += 0.71 * end * belt;
      frame.pose.twist -= 0.24 * side * belt;
    }
    if (time >= seated && borrowed) {
      // Only transfer the recovered person after commit. Until then a
      // travel action can still return this driver to the same seat.
      if (road.depart) {
        drivers.delete(borrowed.driver);
        road.depart(borrowed.driver, nav, root);
      }
      borrowed = undefined;
    }
    const approach = smoothstep(time, -duration, 0),
      yaw = state.yaw - half;
    person.yaw =
      approach === 1 ? yaw : from.yaw + approach * Math.atan2(Math.sin(yaw - from.yaw), Math.cos(yaw - from.yaw));
    person.pitch = lerp(from.pitch, -0.146, approach);
    person.velocity = speed;
    if (time <= 0) {
      const p = at(stance.x, stance.z);
      if (!leaving && approachPath && approachPath.length > 1) {
        let left = (duration + time) * 2.95;
        let prev: Point = from;
        for (const q of approachPath) {
          const d = Math.hypot(q.x - prev.x, q.z - prev.z);
          if (left <= d || q === approachPath.at(-1)) {
            const t = d ? Math.min(1, left / d) : 1;
            person.x = lerp(prev.x, q.x, t);
            person.z = lerp(prev.z, q.z, t);
            break;
          }
          left -= d;
          prev = q;
        }
      } else {
        person.x = lerp(from.x, p.x, approach);
        person.z = lerp(from.z, p.z, approach);
      }
      if (leaving) {
        if (car === station && !unwinding) finder.remember(p);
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
  // Camera scratch belongs to this car controller. The probe never
  // escapes the synchronous wall, terrain and vehicle checks.
  const target = new T.Vector3(), view = new T.Vector3(), probe = new T.Vector3();
  const rotation = new T.Quaternion(), sight = new T.Matrix4();
  const blockers: Traffic[] = [];
  const closed = {};
  function camera(
    cam: T.PerspectiveCamera,
    model: ReturnType<typeof pedestrian>,
    third: boolean,
    dt: number,
    nav: WalkGrid,
    road: Road,
    still = false,
  ) {
    if (!frame) return;
    const blend = smoothstep(time, 0, third ? 0.82 : 0.28),
      follow = smoothstep(time, 3.06, seated);
    model.root.visible = third || blend === 1;
    placePlayer(car, model, frame, floor, dt);
    // Keep the reduced-motion boom level while the cabin moves beneath
    // it. Use this same frame for the wall sweep and final camera.
    if (third || !still || time < seated) eyeHeight = undefined;
    const level = third && still;
    const mount = level ? root : body;
    mount.updateWorldMatrix(true, false);
    const position = (p: T.Vector3) => {
      if (level) p.y += body.position.y;
      return p.applyMatrix4(mount.matrixWorld);
    };
    if (third) {
      // Stay outside the swept door during contact. Check the boom on
      // the way back from the car, raising it in a confined street.
      if (tall) {
        target.set(lerp(0.11, 0.91, follow), 1.3, lerp(-0.97, -0.32, follow));
        view.set(lerp(-4.25, -7.35, follow), lerp(2.86, 4.05, follow), lerp(-4.98, -0.53, follow));
      } else {
        target.set(lerp(-0.19, 0.64, follow), 1.01, lerp(-0.93, -0.26, follow));
        view.set(lerp(-3.71, -6.59, follow), lerp(2.42, 3.32, follow), lerp(-4.36, -0.48, follow));
      }
      if (!still) {
        const approach = recoil ? recoil.incoming * Math.exp(-recoil.age * 8) : 0;
        const fast = smoothstep(Math.max(approach, Math.abs(speed)), 2, 30) * follow;
        const bend = engine.turn * fast;
        // Look through the turn and pull back under boost. Apply these
        // offsets before the occlusion sweep so the camera stays outside.
        target.x += fast * 2.85;
        target.z -= bend * 3.1;
        view.x -= fast * (engine.boosting ? 1.32 : 0.62);
        view.y -= fast * 0.31;
        view.z += follow * (engine.slip * 4.8 - bend * 2);
        if (recoil) {
          // Carry the chase camera past the rear corner under deceleration.
          // Bias towards the open side, then settle behind the car again.
          if (!recoil.flank) {
            const preferred = Math.sign(recoil.side || 1);
            recoil.flank = nav.wallClear(at(-1, preferred * 3.8)) ? preferred : -preferred;
          }
          const sweep = smoothstep(recoil.age, 0, 0.52) * (1 - smoothstep(recoil.age, 0.63, 1.48));
          const pan = sweep * (0.32 + 0.68 * recoil.power) * (1 - smoothstep(Math.abs(speed), 0.5, 6));
          view.x += 3.93 * pan;
          view.z += recoil.flank * 5.84 * pan;
          view.y += 1.79 * pan;
          target.x += 0.6 * pan;
        }
      }
      // A following bus can pull up during the door swing. Tuck
      // the camera in ahead of it, then ease back on departure.
      let clear = 1;
      const height = view.y;
      // All 32 samples share one traffic snapshot. Include the same
      // six-metre margin as overlaps around both ends of the boom.
      const reach = 6 + Math.max(view.length(), target.length());
      for (const actor of road.traffic()) {
        if (actor.kind !== 'driving' || !actor.root.visible) continue;
        const p = actor.root.position;
        if (Math.abs(p.x - root.position.x) <= reach && Math.abs(p.z - root.position.z) <= reach) blockers.push(actor);
      }
      for (let i = 1; i <= 32; i++) {
        const point = position(probe.copy(target).lerp(view, i / 32));
        let blocked = road.service.covers(point) || !nav.wallClear(point) || floor(point.x, point.z) > point.y - 0.18;
        if (!blocked)
          for (const actor of blockers) {
            const other = actor.root;
            if (overlaps(actor.occupied?.car.slot ?? 0, other.position, other.rotation.y, point, 'walking', closed)) {
              blocked = true;
              break;
            }
          }
        if (!blocked) continue;
        clear = Math.max(0.31, (i - 1) / 32);
        break;
      }
      blockers.length = 0;
      boom = Math.min(clear, damp(boom, clear, 4, dt));
      view.lerp(target, 1 - boom);
      view.y = height + (1 - boom) * 1.12;
      rotation.setFromRotationMatrix(sight.lookAt(position(view), position(target), cam.up));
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
        view.add(probe.set(-0.105 * Math.sin(yaw), 0.073, -0.105 * Math.cos(yaw)));
      } else position(view.copy(frame.place).add(probe.set(0.21, 1.42, 0)));
      // Only steady the seated view. Follow horizontal steering directly
      // and leave both hands and the driver on the sprung cabin. Limit the
      // lag on steep hills to keep the eye above the dash and below the roof.
      if (still && time >= seated) {
        if (eyeHeight !== undefined && dt > 0) {
          const prior = damp(eyeHeight, view.y, 9, dt);
          view.y = T.MathUtils.clamp(prior, view.y - 0.045, view.y + 0.045);
        }
        eyeHeight = view.y;
      }
      rotation.setFromEuler(new T.Euler(-0.36 + 0.2 * follow - 0.29 * latch - 0.13 * pull, yaw, 0, 'YXZ'));
    }
    cam.position.lerp(view, blend);
    cam.quaternion.slerp(rotation, blend);
    if (recoil && !still) {
      const { age, power, end, side } = recoil;
      const shake = power * Math.exp(-9 * age) * Math.sin(37 * age);
      cam.translateZ(-0.31 * end * shake);
      cam.rotateX(-0.054 * end * shake);
      cam.rotateZ(0.062 * side * shake);
    }
  }
  return {
    finder,
    cabinDetails(dt: number, eye: T.Vector3, still: boolean, mini: boolean) {
      const near = station.root.visible && station.root.position.distanceToSquared(eye) < 20 ** 2;
      const aboard = active && car === station;
      finder.update(still);
      station.screen!.update(dt, aboard, still, mini, near);
      station.keys!.update(dt, speed, station.root.rotation.y, aboard && !still, near);
    },
    takePedestrianHit() {
      const event = pedestrianHit;
      pedestrianHit = undefined;
      return event;
    },
    takeImpact() {
      const event = collision;
      collision = undefined;
      return event;
    },
    get engine() {
      return engine;
    },
    get exchanging() {
      return !!borrowed;
    },
    snapshot(): SharedVehicle | undefined {
      const key = root.userData.trafficId;
      if (!key) return;
      return {
        key,
        slot: car.slot,
        phase: borrowed ? 'exchange' : active ? 'ride' : 'park',
        time: borrowed ? (motorist ? elapsed : time + transfer) : time,
        side: -1,
        x: root.position.x,
        y: root.position.y,
        z: root.position.z,
        yaw: root.rotation.y,
        bank: body.rotation.x,
        grade: body.rotation.z,
        steer,
        wheel: car.wheelAngle(),
        crank: 0,
        weight: frame?.pose.weight ?? 0,
        backwards: !!(active && time < 0 && local(state, state.yaw, from).x > stance.x),
      };
    },
    get kind(): 'van' | 'car' {
      return tall ? 'van' : 'car';
    },
    get root() {
      return root;
    },
    get driven() {
      return active ? car : undefined;
    },
    parked,
    drivers,
    step,
    camera,
    action,
    prompt,
    parkingHint(road: Road, offer: VehiclePrompt | undefined, revision: number) {
      const seatedHere = active && time === seated && !leaving && car === station;
      const near = seatedHere && (state.x - square.x) ** 2 + (state.z - square.z) ** 2 <= 18 ** 2;
      const occupied = near && !!blockedByTraffic(road, square, square.yaw, true);
      return practice.show(near ? root : undefined, speed, occupied, !!offer && !offer.blocked, revision);
    },
    fromBay,
    park,
    blocks,
    dispose() {
      finder.dispose();
      practice.dispose();
      for (const d of drivers) d.dispose();
      for (const c of parked) c.dispose();
      for (const c of cabins.values()) c.dispose();
      drivers.clear();
      parked.clear();
    },
    get active() {
      return active;
    },
    get cabinClosure() {
      return active && frame ? cabinSeal(time, frame.angle) : 0;
    },
    get posed() {
      return !!frame;
    },
    get reversing() {
      return active && time === seated && !leaving && speed < 0;
    },
    get driving() {
      return active && time === seated && !leaving;
    },
    get status() {
      return !active
        ? undefined
        : unwinding
          ? 'Stepping back'
          : time < seated
            ? leaving
              ? 'Stepping out'
              : motorist
                ? 'Taking vehicle'
                : 'Getting in'
            : (speed < 0 ? 'Reverse' : 'Driving') + ' · ' + Math.round(Math.abs(speed) * 3.6) + ' km/h';
    },
    brake() {
      brakeHeld = 0;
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
