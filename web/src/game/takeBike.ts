import { MathUtils as M, Quaternion, Vector3 } from 'three';
import { clearPath, type Explorer, type Point, type WalkGrid } from '../../../shared/game.ts';
import type { SharedVehicle } from '../../../shared/presence.ts';
import { blocksEntrance } from './vehicleParking.ts';
import type { RoadInput } from './powertrain.ts';
import { steerAngle } from './cycleFit.ts';
import { cycleMotion, cycleStep, mount } from './cycling.ts';
import { pullCyclist, type Plant, type StreetBike } from './pullCyclist.ts';

type Floor = (x: number, z: number) => number;
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const up = v(0, 1, 0),
  forward = v(1, 0, 0);
const half = Math.PI / 2;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const finish = 2.64;

// Cyclists face +X, with +Z to their right. Measure the stop, the
// player's approach and the space for the recovery in that frame.
export function bikeApproach(bike: StreetBike, p: Explorer, nav: WalkGrid, floor: Floor, selected = false) {
  const { root, speed } = bike;
  const start = root.position;
  const distance = Math.hypot(p.x - start.x, p.z - start.z);
  if (!root.visible || distance > (selected ? 4.9 : 4.5)) return;
  // The shoulder camera also shows nearby riders coming from behind.
  // Don't select an unseen bicycle at the far end of the approach.
  const forward = (p.x - start.x) * Math.sin(p.yaw) + (p.z - start.z) * Math.cos(p.yaw);
  if (!selected && distance > 3.65 && forward < -0.08 * distance) return;
  if (
    Math.abs(floor(start.x, start.z) - start.y) > 0.32 ||
    Math.abs(floor(p.x, p.z) - start.y) > Math.max(0.32, distance * 0.19)
  ) return;
  const yaw = root.rotation.y;
  const dx = Math.cos(yaw),
    dz = -Math.sin(yaw);
  const x = (p.x - start.x) * dx + (p.z - start.z) * dz;
  const z = (p.z - start.z) * dx - (p.x - start.x) * dz;
  const side = z < 0 ? -1 : 1;
  const roll = speed * 0.19;
  // Let the player step around the front wheel when meeting head-on.
  // Never reach backwards for a bicycle that has already gone by.
  if (Math.abs(z) > (selected ? 2.95 : 2.65) || x - roll < -0.85 || (Math.abs(z) < 0.31 && x - roll < 1.22)) return;
  const at = (u: number, w: number) => ({
    x: start.x + (u + roll) * dx - w * side * dz,
    z: start.z + (u + roll) * dz + w * side * dx,
  });
  const stop = at(0, 0),
    reach = at(0.32, 0.79);
  if (
    mount(nav, stop, yaw - half) !== yaw - half ||
    !clearPath(nav, start, stop) ||
    !clearPath(nav, p, reach) ||
    !clearPath(nav, reach, stop) ||
    !clearPath(nav, stop, at(-0.76, 0.97)) ||
    !clearPath(nav, at(-0.26, 0.68), at(-0.48, 1.31))
  )
    return;
  return { distance, yaw, side, reach, roll, stop };
}

// Slow only the selected cyclist for a few seconds. A rider on an
// unobstructed line then resumes even if the player hasn't moved.
export function yieldToPlayer(along: number, across: number, elapsed: number) {
  if (elapsed >= 2.8) return 1;
  const stop = Math.abs(across) < 0.6 ? 1.75 : 0.78;
  return M.smoothstep(along - stop, 0.16, 2.55);
}

type Approach = NonNullable<ReturnType<typeof bikeApproach>>;

// Reserve the tyre path and the two staggered steps on the side of
// the pull. A walker on the opposite side can still pass the bicycle.
export function bikeSpace(path: Approach, p: Point, kind: string, facing = path.yaw, slot?: number) {
  const u = p.x - path.stop.x,
    w = p.z - path.stop.z;
  if (Math.abs(u) > 5 || Math.abs(w) > 5) return false;
  const x = u * Math.cos(path.yaw) - w * Math.sin(path.yaw);
  const z = path.side * (u * Math.sin(path.yaw) + w * Math.cos(path.yaw));
  const angle = kind === 'walking' ? 0 : facing - path.yaw;
  const c = Math.abs(Math.cos(angle)),
    s = Math.abs(Math.sin(angle));
  const length = kind === 'driving' ? (slot === 3 ? 2.5 : 2.24) : kind === 'cycling' ? 0.89 : 0.24;
  const width = kind === 'driving' ? (slot === 3 ? 1.14 : 0.96) : kind === 'cycling' ? 0.29 : 0.24;
  const a = length * c + width * s,
    b = length * s + width * c;
  return (
    (x > -0.92 - a && x < 0.94 + a && Math.abs(z) < 0.27 + b) ||
    (x > -0.99 - a && x < 0.76 + a && z > 0 && z < 1.53 + b)
  );
}

type Reservation = {
  clear: () => boolean;
  resume: () => void;
  depart?: (side: number) => void;
  stepClearance?: (step: Point) => number;
};
export type TakePose = {
  kind: 'takeBike';
  weight: number;
  hip: Vector3;
  pitch: number;
  twist: number;
  backwards: boolean;
  knee(sign: number): Vector3;
  footTurn(sign: number): number;
  goal(sign: number): { foot: Vector3; hand: Vector3; tilt: number };
};

// Express all contacts in the plane of the road before solving the
// survivor's arms and legs. Both hands follow the actual moving fork.
export function board(bike: StreetBike, time: number, side: number, ground: Plant, shoulder?: Vector3) {
  const ease = (a: number, b: number) => M.smoothstep(time, a, b);
  const load = ease(-0.14, 0.28),
    brace = ease(0.27, 0.75),
    pivot = ease(0.74, 1.46);
  const push = ease(1.47, 2.08),
    across = ease(1.71, 2.38),
    seat = ease(2.22, finish);
  const angle = side * (1.72 + 0.39 * brace) * (1 - pivot);
  const turn = new Quaternion().setFromAxisAngle(up, angle + half);
  const bank = bike.root.rotation.x;
  const lean = new Quaternion().setFromAxisAngle(forward, bank);
  const place = v(
    (bike.cargo ? -0.29 : 0) + 0.32 + 0.149 * brace - 0.544 * pivot - 0.025 * push,
    0,
    side * (0.79 - 0.245 * pivot - 0.545 * across),
  );
  const centre = place.clone();
  centre.y = 0.764 - 0.059 * load - 0.045 * brace + 0.057 * pivot + 0.34 * push - 0.048 * seat;
  if (bike.motor) {
    centre.y -= (bike.motor === 'mx' ? 0.027 : 0.069) * seat;
    centre.applyQuaternion(bike.frame.quaternion).add(bike.frame.position);
  }
  const orientation = lean.clone().slerp(new Quaternion(), 1 - across);
  place.applyQuaternion(orientation);
  centre.applyQuaternion(orientation);
  turn.premultiply(orientation);
  const toLocal = (point: Vector3) => point.sub(place).applyQuaternion(turn.clone().invert());
  const hands = new Map<number, Vector3>(),
    feet = new Map<number, Vector3>();
  const tilts = new Map<number, number>();
  for (const { sign, pedal } of bike.limbs) {
    // The local player's left is +X on the exported rig.
    const limb = -sign,
      near = side === sign;
    const bar = (
      bike.motor ? v(-0.14, bike.motor === 'mx' ? 1.14 : 1.035, sign * 0.314) : v(-0.11, 1.067, sign * 0.204)
    )
      .applyQuaternion(bike.fork.quaternion)
      .add(bike.fork.position)
      .applyQuaternion(lean);
    const rest = v(0.27 * limb, 0.9, 0.045)
      .applyQuaternion(turn)
      .add(place);
    const contact = shoulder && !near ? shoulder.clone() : rest;
    const hand = rest.lerp(contact, ease(0, 0.235));
    if (!near) {
      hand.lerp(v(0.08, 1.34, side * 0.44), ease(0.69, 1.15));
      hand.lerp(v(0.32, 1.28, 0.18 * side), ease(1.15, 1.56));
    }
    hand.lerp(bar, near ? ease(0.13, 0.59) : ease(1.42, 1.98));
    hands.set(limb, toLocal(hand));

    const pad = pedal.position;
    // The high saddle needs more heel lift at the bottom of the stroke.
    const pitch = 0.06 + 0.346 * (1 - M.smoothstep(pad.y, 0.157, 0.32));
    const ankle = pad
      .clone()
      .add(
        v(
          -0.108 * Math.cos(pitch) + 0.037 * Math.sin(pitch),
          0.01 + 0.037 * Math.cos(pitch) + 0.108 * Math.sin(pitch) + 0.044 * Math.tan(pitch),
          0,
        ),
      )
      .applyQuaternion(lean);
    const pedalWeight = near ? ease(1.42, 1.94) : ease(2.09, 2.51);
    tilts.set(limb, pitch * pedalWeight);
    if (pedalWeight === 1) {
      feet.set(limb, ankle);
      continue;
    }
    const swing = near ? ease(0.97, 1.41) : ease(0.69, 1.07);
    const first = ground(near ? 0.55 : 0.165, side * (near ? 0.72 : 0.87), 0.038);
    const second = ground(near ? 0.04 : -0.19, side * (near ? 0.68 : 0.377), 0.038);
    const foot = first.lerp(second, swing);
    foot.y += 0.118 * Math.sin(swing * Math.PI);
    if (!near) {
      // Swing through the space between the saddle and handlebar.
      // Keep the outside foot clear of the rack and child seat.
      const rise = ease(1.57, 1.97),
        pass = ease(1.89, 2.21);
      if (bike.motor) foot.lerp(v(-0.53, 1.055, 0.33 * side), rise);
      else foot.lerp(v(0.095, bike.style === 1 ? 0.82 : 0.89, 0.32 * side), rise);
      foot.z -= 0.48 * side * pass;
    }
    foot.lerp(ankle, pedalWeight);
    if (near) foot.y += 0.079 * Math.sin(Math.PI * pedalWeight);
    feet.set(limb, foot);
  }
  // With a foot still on the ground the supporting knee takes the load.
  // Lower the hip centre before solving either leg on a grade.
  for (const [sign, foot] of feet) {
    const delta = v(0.118 * sign, 0, 0)
      .applyQuaternion(turn)
      .add(centre)
      .sub(foot);
    const reach = Math.sqrt(Math.max(0, 0.754 ** 2 - delta.x ** 2 - delta.z ** 2));
    centre.y -= Math.max(0, delta.y - reach);
  }
  const pose: TakePose = {
    kind: 'takeBike',
    weight: ease(-0.23, 0.08),
    backwards: false,
    hip: toLocal(centre).add(v(0, -0.789, 0.014)),
    pitch:
      0.23 * load -
      0.23 * brace +
      0.46 * pivot +
      0.16 * push -
      (bike.motor === 'mx' ? 0.22 : bike.motor ? 0.04 : 0.07) * seat -
      (bike.motor ? 1.6 * bike.frame.rotation.z : 0),
    twist: side * (-0.22 * load + 0.32 * brace - 0.1 * pivot),
    footTurn(sign) {
      // Pivot on the supporting foot after the other shoe has set down.
      const swing = sign === -side ? ease(0.97, 1.41) : ease(0.69, 1.07);
      return side * 1.72 * (1 - swing) - angle;
    },
    knee(sign) {
      const cross = sign === side ? ease(1.61, 1.95) - ease(2.14, 2.43) : 0;
      return v(sign * (0.09 + 0.87 * cross), 0.43 * cross, 1 - 0.71 * cross);
    },
    goal(sign) {
      return { hand: hands.get(sign)!.clone(), foot: toLocal(feet.get(sign)!.clone()), tilt: tilts.get(sign)! };
    },
  };
  return { place, turn, pose };
}

export type TakenBike = {
  bike: StreetBike;
  position: Vector3;
  rotation: Quaternion;
  readonly pose?: TakePose;
  snapshot(): SharedVehicle;
  readonly exchanging: boolean;
  readonly busy: boolean;
  readonly parked: boolean;
  readonly label?: string;
  readonly canCancel: boolean;
  cancel(): void;
  interrupt(): void;
  anchorRider(): void;
  dismount(): void;
  remount(p: Explorer, facing: number): void;
  step(nav: Pick<WalkGrid, 'positionOpen'>, person: Explorer, input: RoadInput, dt: number, reduced?: boolean): void;
};
export function takeBike(
  bike: StreetBike,
  path: Approach,
  p: Explorer,
  facing: number,
  floor: Floor,
  reservation?: Reservation,
  empty = false,
) {
  const { root, rider } = bike;
  const start = root.position.clone(),
    from = v(p.x, 0, p.z);
  const heading = path.yaw - half,
    yaw = p.yaw;
  const headingToBike = Math.atan2(p.x - path.reach.x, p.z - path.reach.z);
  const duration = Math.max(0.5, Math.hypot(p.x - path.reach.x, p.z - path.reach.z) * 0.51);
  const backwards = Math.cos(headingToBike - facing) < 0;
  let time = -duration,
    side = path.side,
    braking = false,
    leaving = false,
    parked = false;
  const plane = new Quaternion();
  const level: Plant = (u, w, height) => {
    const point = v(u, 0, w);
    const world = point.clone().applyQuaternion(plane).add(root.position);
    point.y = (floor(world.x, world.z) - world.y + height) / Math.cos(root.rotation.z);
    return point;
  };
  let pull: ReturnType<typeof pullCyclist> | undefined;
  let leftBehind: { position: Vector3; rotation: Quaternion } | undefined;
  const position = new Vector3(),
    rotation = new Quaternion();
  let pose: TakePose | undefined;
  let pickup: { from: Vector3; turn: number; yaw: number; duration: number; bank: number } | undefined;
  let collecting = empty;
  let dive = 0, bump = 0;
  let entrance = false;
  let unwinding = false,
    retreat = 0;
  // Travel can leave the district in one frame. Return the original
  // rider and frame to the route together if the exchange is unfinished.
  function interrupt() {
    if (parked) return;
    if (leftBehind) {
      // Travel while already riding leaves the same frame at the last
      // usable location. A partial exchange still returns to traffic.
      parked = true;
      collecting = false;
      state.turn = state.bank = 0;
      state.dive = state.diveRate = dive = bump = 0;
      if (state.engine) state.engine.turn = 0;
      root.rotation.x = 0;
      bike.drive(-state.wheel, state.crank, 0);
      return;
    }
    parked = true;
    pull?.(0);
    rider.rotation.set(0, 0, 0);
    bike.update(0, 0, 0, true);
    root.name = 'cycling';
    reservation?.resume();
  }
  root.name = bike.motor ? 'Taken motorcycle' : 'Taken bicycle';
  function anchorRider() {
    if (leftBehind && !empty && !reservation?.depart) {
      // Preserve the original skeleton and draw, even when the bicycle
      // moves away. The cyclist stays on their own patch of pavement.
      const inverse = root.quaternion.clone().invert();
      rider.position.copy(leftBehind.position).sub(root.position).applyQuaternion(inverse);
      rider.quaternion.copy(inverse).multiply(leftBehind.rotation);
      root.boundingSphere!.radius = rider.position.length() + 3.2;
    } else if (!leftBehind) root.boundingSphere!.radius = 3.2;
  }
  const taken: TakenBike = {
    anchorRider,
    bike,
    position,
    rotation,
    get exchanging() {
      return !leftBehind;
    },
    snapshot() {
      return {
        key: root.userData.trafficId,
        slot: bike.style,
        phase: parked ? 'park' : leftBehind ? 'ride' : 'exchange',
        time,
        side,
        x: root.position.x,
        y: root.position.y,
        z: root.position.z,
        yaw: root.rotation.y,
        bank: root.rotation.x,
        grade: root.rotation.z,
        steer: bike.fork.rotation.y,
        wheel: bike.rear.rotation.z,
        crank: -bike.cranks.rotation.z,
        ...(bike.motor && (dive >= 0.0005 || Math.abs(bump) >= 0.0005) ? { dive, bump } : {}),
        support: bike.support,
        weight: pose?.weight ?? 0,
        backwards: !!pose?.backwards,
      };
    },
    get pose() {
      return pose;
    },
    get busy() {
      return time < finish || braking || leaving;
    },
    get parked() {
      return parked;
    },
    get canCancel() {
      return !unwinding && !leftBehind && time + duration > 0.18 && time < 0.218;
    },
    cancel() {
      if (taken.canCancel) unwinding = true;
    },
    interrupt,
    get label() {
      return unwinding
        ? 'Stepping back'
        : braking || leaving
          ? 'Dismounting'
          : time < finish
            ? pickup
              ? empty && collecting
                ? bike.motor
                  ? 'Mounting motorcycle'
                  : 'Taking bicycle'
                : 'Remounting'
              : 'Taking bicycle'
            : entrance
              ? 'Move away from the entrance'
              : undefined;
    },
    dismount() {
      if (!taken.busy) braking = true;
    },
    remount(person, direction) {
      if (!parked || !leftBehind) return;
      const dx = person.x - root.position.x,
        dz = person.z - root.position.z;
      const across = dx * Math.sin(root.rotation.y) + dz * Math.cos(root.rotation.y);
      if (Math.abs(across) > 0.1) side = Math.sign(across);
      const distance = Math.hypot(
        dx + 0.075 * Math.cos(root.rotation.y) - side * 0.545 * Math.sin(root.rotation.y),
        dz - 0.075 * Math.sin(root.rotation.y) - side * 0.545 * Math.cos(root.rotation.y),
      );
      pickup = {
        from: v(person.x, floor(person.x, person.z), person.z),
        turn: direction + Math.PI,
        yaw: person.yaw,
        duration: Math.min(1.38, Math.max(collecting ? 0.73 : 0.38, distance * 0.59)),
        bank: root.rotation.x,
      };
      state.impact = state.fallen = 0;
      parked = leaving = braking = false;
      time = 1.42 - pickup.duration;
      person.velocity = 0;
    },
    step(nav: Pick<WalkGrid, 'positionOpen'>, person: Explorer, input: RoadInput, dt: number, reduced = false) {
      if (parked) return;
      if (!leftBehind && time < 0.218 && !unwinding && reservation && !reservation.clear()) unwinding = true;
      const previous = time;
      if (unwinding) {
        // Lift the reaching hand back off the shoulder, then pivot
        // into the same heading the walking controller will use.
        retreat += dt;
        if (time > -0.23) time = Math.max(-0.23, time - dt);
        if (retreat >= 0.49) {
          interrupt();
          return;
        }
      } else time = leaving ? Math.max(1.14, time - dt) : Math.min(finish, time + dt);
      if (!leftBehind && previous < 0 && !unwinding) {
        const travel = path.roll * (1 - (1 - M.clamp((time + duration) / 0.38, 0, 1)) ** 2);
        const x = start.x + travel * Math.cos(path.yaw),
          z = start.z - travel * Math.sin(path.yaw);
        const advance = Math.hypot(x - root.position.x, z - root.position.z);
        root.position.set(x, floor(x, z) + 0.003, z);
        bike.update(dt, advance, 0, true);
        state.wheel = -bike.rear.rotation.z;
        state.crank = -bike.cranks.rotation.z;
      }
      if (collecting && pickup && previous < 1.42) {
        // Draw the same frame out of the rack. Let the wheels roll as
        // the rider draws the bars close and leans the frame inwards.
        const t = M.smoothstep(time, 1.42 - pickup.duration * 0.8, 1.42);
        const x = M.lerp(start.x, path.stop.x, t),
          z = M.lerp(start.z, path.stop.z, t);
        state.wheel =
          (t * ((path.stop.x - start.x) * Math.cos(path.yaw) - (path.stop.z - start.z) * Math.sin(path.yaw))) / 0.343;
        root.position.set(x, floor(x, z) + 0.003, z);
      }
      if (previous === finish && !leaving) {
        collecting = false;
        pickup = undefined;
        const previousPosition = { x: person.x, z: person.z };
        const before = { ...state };
        cycleStep(
          state,
          nav,
          floor,
          person,
          braking ? { ...input, forward: -1, strafe: 0, yaw: state.yaw } : input,
          dt,
        );
        if (
          blocksEntrance(person, state.yaw + half, 0.93, 0.245) &&
          !blocksEntrance(previousPosition, before.yaw + half, 0.93, 0.245)
        ) {
          Object.assign(state, before);
          Object.assign(person, previousPosition, { velocity: 0, yaw: state.yaw });
        }
        entrance = entrance && blocksEntrance(person, state.yaw + half, 0.93, 0.245);
        root.rotation.set(reduced ? 0 : state.bank, state.yaw + half, state.grade, 'YZX');
        let height: number;
        if (bike.motor && state.rearY !== undefined) {
          // Anchor the rear contact on its axle sample. The slider
          // takes up any rise that the damped road pitch hasn't reached.
          const slope = Math.sin(state.grade);
          height = state.rearY + 0.68 * slope;
          bump = M.clamp((state.rise - 1.38 * slope) / (Math.cos(state.grade) * Math.cos(root.rotation.x)), -0.09, 0.12);
          dive = reduced ? 0 : state.dive;
        } else height = floor(person.x, person.z);
        root.position.set(person.x, height + 0.003, person.z);
        if (braking && person.velocity === 0 && Math.abs(state.bank) < 0.02) {
          const room = (s: number) => {
            const step = {
              x: person.x + Math.sin(root.rotation.y) * s * 0.92,
              z: person.z + Math.cos(root.rotation.y) * s * 0.92,
            };
            return clearPath(nav, person, step) ? (reservation?.stepClearance?.(step) ?? 3) : 0;
          };
          // Prefer the side farther from a bus. Leave the opposite
          // step available when the bus is waiting behind the bike.
          const same = room(side),
            other = room(-side);
          if (other >= same) side *= -1;
          entrance = blocksEntrance(person, state.yaw + half, 0.93, 0.245);
          leaving = !entrance && Math.max(same, other) > 0;
          braking = false;
        }
      } else {
        person.velocity = 0;
        person.yaw = leftBehind ? state.yaw : yaw + wrap(heading - yaw) * M.smoothstep(time, -duration, 1.88);
      }
      plane
        .setFromAxisAngle(up, root.rotation.y)
        .multiply(new Quaternion().setFromAxisAngle(v(0, 0, 1), root.rotation.z));
      if (time >= 0) {
        if (time < finish || previous < finish) {
          const tilt = M.smoothstep(time, 0.23, 0.74) * (1 - M.smoothstep(time, 1.72, 2.53));
          const lean = side * tilt * (0.155 + 0.092 * (1 - M.smoothstep(time, 0.74, 1.17)));
          root.rotation.x = pickup ? M.lerp(pickup.bank, lean, M.smoothstep(time, 1.42 - pickup.duration, 1.42)) : lean;
          if (pickup && Math.abs(pickup.bank) > 0.7)
            root.position.y = floor(root.position.x, root.position.z) + 0.003 + 0.18 * Math.sin(root.rotation.x) ** 4;
          state.grade = root.rotation.z;
          state.turn = -side * 0.23 * tilt;
        }
        if (leaving) dive = M.damp(dive, 0, 18, dt);
        bike.drive(-state.wheel, state.crank, bike.motor ? state.turn : steerAngle(state.turn), dive, bump);
      }
      let shoulder: Vector3 | undefined;
      if (unwinding && time < 0) pull?.(0);
      if (!leftBehind && time >= 0) {
        pull ??= pullCyclist(bike, side, level);
        shoulder = pull(time);
        if (time === finish) {
          leftBehind = { position: root.position.clone(), rotation: plane.clone() };
          reservation?.depart?.(side);
        }
      }
      anchorRider();
      const body = board(bike, leaving || pickup ? Math.max(time, 1.42) : time, side, level, shoulder);
      position.copy(body.place).applyQuaternion(plane).add(root.position);
      rotation.copy(plane).multiply(body.turn);
      if (pickup && time < 1.42) {
        // Start from the returning walk, without replaying the pull or
        // resetting the pedals. Set the leading shoe down before loading it.
        const alpha = M.smoothstep(time, 1.42 - pickup.duration, 1.42);
        const angle = Math.atan2(position.x - pickup.from.x, position.z - pickup.from.z);
        const backwards = Math.cos(angle - pickup.turn) < 0;
        const walk = pickup.turn + wrap(angle + (backwards ? Math.PI : 0) - pickup.turn) * M.smoothstep(alpha, 0, 0.42);
        rotation.slerp(new Quaternion().setFromAxisAngle(up, walk), 1 - M.smoothstep(alpha, 0.34, 1));
        position.lerp(pickup.from, 1 - alpha);
        position.y = floor(position.x, position.z);
        person.yaw = pickup.yaw + wrap(state.yaw - pickup.yaw) * alpha;
        body.pose.weight = M.smoothstep(alpha, 0.56, 1);
        body.pose.backwards = backwards;
      } else if (time < 0) {
        const progress = M.smoothstep(time, -duration, 0);
        position.x = M.lerp(from.x, path.reach.x, progress);
        position.z = M.lerp(from.z, path.reach.z, progress);
        position.y = floor(position.x, position.z);
        // Match the approach stride to the actual motion, then
        // pivot toward the shoulder as the last shoe sets down.
        const yaw = facing + wrap(headingToBike + (backwards ? Math.PI : 0) - facing) * M.smoothstep(progress, 0, 0.35);
        rotation.slerp(new Quaternion().setFromAxisAngle(up, yaw + Math.PI), 1 - M.smoothstep(progress, 0.4, 1));
        body.pose.backwards = backwards;
      }
      if (unwinding) {
        rotation.slerp(new Quaternion().setFromAxisAngle(up, person.yaw + Math.PI), M.smoothstep(retreat, 0.09, 0.43));
        body.pose.backwards = !backwards;
      }
      if (previous < finish || leaving) {
        const ride = M.smoothstep(time, 1.78, finish);
        person.x = M.lerp(position.x, root.position.x, ride);
        person.z = M.lerp(position.z, root.position.z, ride);
      }
      pose = body.pose;
      if (leaving) {
        pose.weight = M.smoothstep(time, 1.14, 1.42);
        if (time === 1.14) parked = true;
      }
    },
  };
  const state = cycleMotion(heading, undefined, taken);
  if (empty) {
    // Start at the grip and swing-through phase. There is no rider to
    // displace, nor an exchange animation for observers to reproduce.
    rider.scale.setScalar(0);
    leftBehind = { position: start, rotation: plane };
    parked = true;
    taken.remount(p, facing);
    side = path.side;
  }
  p.velocity = 0;
  return state;
}
