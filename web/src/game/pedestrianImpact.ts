import * as T from 'three';
import type { Point } from '../../../shared/game.ts';
import { applyFall, type FallPose } from './riderFall.ts';
import type { Impact } from './impact.ts';

const { smoothstep: ease, lerp, clamp } = T.MathUtils;
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
type Floor = (x: number, z: number) => number;
type Actor = Parameters<typeof applyFall>[0];

export type Passage = {
  kind: 'board' | 'bike' | 'cargo' | 'motor' | 'car' | 'van';
  from: Point;
  to: Point;
  yaw: number;
  speed: number;
  height: number;
};

// The bumper/handlebar sweeps the space between steps. Expand by a
// shoulder radius, but don't include someone behind a receding vehicle.
export function pedestrianContact(motion: Passage, p: Point, y: number) {
  const { kind, from, to, yaw, speed, height } = motion;
  if (speed < 3.15 || Math.abs(height - y) > 0.84) return;
  const heavy = kind === 'van' || kind === 'car';
  const s = Math.sin(yaw),
    c = Math.cos(yaw);
  const nose =
    kind === 'van'
      ? 2.495
      : kind === 'car'
        ? 2.24
        : kind === 'board'
          ? 0.36
          : kind === 'cargo'
            ? 1.66
            : kind === 'motor'
              ? 0.96
              : 0.81;
  const width =
    kind === 'van'
      ? 1.42
      : kind === 'car'
        ? 1.23
        : kind === 'board'
          ? 0.49
          : kind === 'motor' || kind === 'cargo'
            ? 0.64
            : 0.56;
  const dx = to.x - from.x,
    dz = to.z - from.z;
  const along = -(p.x - from.x) * s - (p.z - from.z) * c;
  const travel = -(dx * s + dz * c);
  if (along < (heavy ? -0.05 : -0.16) || along > nose + 0.29 + Math.max(0, travel)) return;
  const at = travel > 0.001 ? clamp((along - nose) / travel, 0, 1) : 1;
  const lateral = (p.x - from.x - at * dx) * c - (p.z - from.z - at * dz) * s;
  if (Math.abs(lateral) > width) return;
  const edge = ease(Math.abs(lateral) / width, 0.56, 1);
  const weight = heavy ? 1.32 : kind === 'motor' ? 1.13 : kind === 'board' ? 0.86 : 1;
  const force = speed * weight * (1 - 0.42 * edge);
  if (force < 3.05) return;
  return { power: clamp((force - 2.7) / 15, 0.1, 1), side: Math.sign(lateral) || 1, stumble: force < 4.7 };
}

export function knockdown(
  motion: Passage,
  p: Point,
  heading: number,
  contact: NonNullable<ReturnType<typeof pedestrianContact>>,
  floor: Floor,
  open: (p: Point) => boolean,
) {
  const { power, stumble } = contact;
  const reach = stumble ? 0.72 : 1.04 + 4.1 * power;
  let length = 0,
    angle = motion.yaw,
    side = contact.side,
    best = -1;
  // Fan away from the vehicle. Shorten the slide before walls, other
  // people, steep changes of grade and traffic on the same level.
  for (const s of [contact.side, -contact.side]) {
    for (const offset of [0.54, 0.84, 1.14, 1.47, 1.78]) {
      const a = motion.yaw - s * offset;
      const dx = -Math.sin(a),
        dz = -Math.cos(a);
      let h = floor(p.x, p.z),
        clear = 0;
      for (let d = 0.1; d < reach + 0.34; d += 0.1) {
        const x = p.x + dx * d,
          z = p.z + dz * d,
          next = floor(x, z);
        if (
          Math.abs(next - h) > 0.17 ||
          !open({ x, z }) ||
          (d > 0.35 && (!open({ x: x - 0.23 * dz, z: z + 0.23 * dx }) || !open({ x: x + 0.23 * dz, z: z - 0.23 * dx })))
        )
          break;
        h = next;
        clear = d;
      }
      const score = clear * (s === contact.side ? 1 : 0.8) * (1 - 0.24 * Math.abs(offset - (stumble ? 1.35 : 0.73)));
      if (score > best) {
        best = score;
        length = Math.min(reach, Math.max(0, clear - 0.28));
        angle = a;
        side = s;
      }
    }
  }
  const flight = stumble ? 0.3 : 0.41 + 0.38 * power;
  const slide = stumble ? 0.12 : 0.29 + 0.37 * power;
  return {
    x: p.x,
    z: p.z,
    heading,
    side,
    length,
    angle,
    power,
    stumble,
    flight,
    slide,
    age: 0,
    blocked: 0,
    duration: stumble ? 1.16 : flight + slide + 2.17 + 0.44 * power,
  };
}
type Reaction = ReturnType<typeof knockdown>;

export function pedestrianFrame(path: Reaction, time: number) {
  const { x, z, heading, side, length, angle, power, flight, slide, duration, stumble } = path;
  const u = clamp(time / flight, 0, 1),
    s = clamp((time - flight) / slide, 0, 1);
  const range = (length * (flight * u + slide * s * (1 - 0.5 * s))) / (flight + 0.5 * slide);
  const t = time - flight - slide - 0.44 * power;
  const flinch = ease(time, 0, 0.15);
  const sit = ease(t, 0.06, 0.65),
    plant = ease(t, 0.97, 1.34),
    rise = ease(t, 1.37, 2.1);
  const effort = ease(t, 0.49, 0.79) - ease(t, 0.79, 1.04);
  const stagger = stumble ? Math.sin(Math.PI * clamp(time / duration, 0, 1)) : 0;
  const brace = flinch * (1 - ease(time, duration - 0.46, duration));
  // Face the incoming force, land on a shoulder, roll to one hip. The
  // first effort to sit up gives way before the supporting knee plants.
  const facing = heading + turn(angle - heading) * ease(time, 0, flight + 0.08) * (stumble ? 0.45 : 1);
  const roll =
    side * (stumble ? 0.21 * stagger : 0.55 * Math.sin(u * Math.PI) + 0.41 * (1 - plant) * s + 0.16 * effort);
  const tilt = stumble
    ? -0.28 * stagger
    : -1.47 * ease(u, 0, 0.95) + 1.23 * sit + 0.41 * effort + 0.77 * plant - 0.53 * rise;
  const hip = stumble
    ? 0.804 - 0.13 * stagger
    : lerp(0.789, 0.27, u) +
      4.905 * flight ** 2 * u * (1 - u) +
      0.085 * Math.abs(Math.sin(6 * s)) * Math.exp(-3 * s) -
      0.13 * sit +
      0.09 * effort +
      0.285 * plant +
      0.379 * rise;
  const pin = (x: number, y: number, z: number) =>
    v(x, y - hip, z)
      .applyEuler(new T.Euler(-tilt, 0, -roll, 'ZXY'))
      .add(v(0, 0.789, 0));
  const pose: FallPose = {
    kind: 'fall',
    hip: v(0, 0, 0),
    weight: brace,
    twist: side * (0.29 * brace + 0.24 * effort - 0.38 * plant * (1 - rise)),
    pitch: stumble ? 0.22 * stagger : 0.18 * brace + 0.27 * sit * (1 - rise) + 0.15 * effort,
    tuck: stumble ? 0.21 * stagger : 0.37 * brace - 0.45 * plant * (1 - rise),
    goal(sign) {
      const leading = sign === side;
      const hand = v(sign * 0.31, 1, 0.1).lerp(v(sign * (leading ? 0.65 : 0.47), leading ? 1.49 : 1.68, 0.22), flinch);
      const foot = v(sign * 0.14, 0.06, 0.01);
      if (stumble) {
        const step = ease(time, leading ? 0.04 : 0.36, leading ? 0.68 : 1.01);
        foot.copy(
          pin(
            sign * (0.14 + 0.09 * stagger),
            0.064 + 0.23 * Math.sin(step * Math.PI),
            -0.23 * Math.sin(step * Math.PI),
          ),
        );
      } else {
        const down = ease(u, 0.49, 0.98);
        hand
          .lerp(v(sign * 0.43, leading ? 1.18 : 0.93, -0.2), down)
          .lerp(leading ? v(sign * 0.29, 1.06, 0.31) : pin(sign * 0.31, 0.07, -0.19), sit)
          .lerp(leading ? v(sign * 0.21, 1, 0.39) : pin(sign * 0.32, 0.065, 0.37), plant)
          .lerp(v(sign * 0.3, 0.94, 0.06), rise);
        foot
          .lerp(v(sign * 0.25, leading ? 0.43 : 0.19, leading ? 0.31 : 0.09), ease(u, 0, 0.62))
          .lerp(v(sign * 0.23, 0.13, -0.17), down)
          .lerp(pin(sign * 0.23, 0.073, leading ? 0.55 : 0.67), ease(t, -0.06, 0.56))
          .lerp(pin(sign * 0.16, leading ? 0.07 : 0.125, leading ? 0.38 : -0.27), plant)
          .lerp(pin(sign * 0.12, 0.063, 0.02), rise);
      }
      return { hand, foot, tilt: leading ? -0.19 * brace : 0.49 * brace };
    },
  };
  return {
    x: x - range * Math.sin(angle),
    z: z - range * Math.cos(angle),
    facing: facing - Math.PI,
    hip,
    tilt,
    roll,
    pose,
  };
}

export function reactToTraffic(
  actor: Actor,
  path: Reaction,
  dt: number,
  floor: Floor,
  open: (p: Point) => boolean,
  land: (e: Impact) => void,
) {
  const { root } = actor;
  const previous = path.age;
  path.age += dt;
  if (previous < path.duration) {
    const frame = pedestrianFrame(path, path.age);
    applyFall(
      actor,
      floor,
      dt,
      frame,
      path.stumble ? 0 : 1 - ease(path.age, path.flight + path.slide + 0.67, path.duration - 0.5),
    );
    if (!path.stumble && previous < path.flight && path.age >= path.flight)
      land({ kind: 'slide', x: frame.x, z: frame.z, yaw: path.angle, power: path.power * 0.72 });
    return false;
  }
  // Walk the swept corridor back to the paused route. Don't snap across
  // the road or walk through a vehicle that has stopped at the landing.
  const dx = path.x - root.position.x,
    dz = path.z - root.position.z;
  const distance = Math.hypot(dx, dz);
  const yaw = root.rotation.y;
  const target = distance > 0.08 ? Math.atan2(dx, dz) : path.heading;
  const delta = turn(target - yaw);
  root.rotation.set(0, yaw + clamp(delta, -4.4 * dt, 4.4 * dt), 0, 'YXZ');
  const speed = lerp(0.42, 1.34, ease(path.age - path.duration, 0.1, 1.08)) * Math.max(0, Math.cos(delta));
  const step = Math.min(speed * dt, distance),
    scale = distance ? step / distance : 0;
  const q = { x: root.position.x + dx * scale, z: root.position.z + dz * scale };
  const move = step > 0 && open(q);
  if (move) root.position.set(q.x, floor(q.x, q.z) + 0.015, q.z);
  path.blocked = step > 0 && !move ? path.blocked + dt : 0;
  actor.update(dt, move ? speed : 0);
  return distance < 0.08 && Math.abs(delta) < 0.11;
}
