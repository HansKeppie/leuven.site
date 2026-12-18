import { chipShop, pepas } from '../../../shared/pepas.ts';
import type { Point } from '../../../shared/game.ts';

const clamp = (x: number, limit: number) => Math.max(-limit, Math.min(limit, x));
const angle = (x: number) => Math.atan2(Math.sin(x), Math.cos(x));
const step = (x: number) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};
const counter = -2.58,
  windowEnd = 8.3;
const bend = 0.94,
  radius = 1.17,
  sweep = 2.37;

// Metres from the sill, around a circular corner onto Naamsestraat. Keep
// both shoulders clear of the glass, including on the inside of the bend.
function route(at: number, side: number) {
  const turn = Math.max(0, Math.min(sweep, (at - bend) / radius));
  const tail = Math.max(0, at - bend - radius * turn);
  const c = Math.cos(turn),
    s = Math.sin(turn);
  const room = step((-at - 0.68) / 1.8);
  const u = radius - (radius - side) * c + tail * s - room * 1.04;
  const d = Math.min(at, bend) + (radius - side) * s + tail * c;
  return { ...chipShop.point(u, d), u, d, turn };
}

function customer(at: number, direction: number, speed: number, wait: number) {
  return {
    at,
    direction,
    speed,
    wait,
    side: 0,
    pace: 0,
    glance: 0,
    ...route(at, 0),
    heading: at < 0 ? 1.45 : pepas.yaw + sweep - Math.PI,
  };
}
type Customer = ReturnType<typeof customer>;

function advance(a: Customer, other: Customer, visitor: ReturnType<typeof chipShop.local>, dt: number) {
  const { at, direction, turn } = a;
  const end = direction === 1 ? windowEnd : counter;
  const remaining = Math.abs(end - at);
  const gap = Math.abs(other.at - at);
  const du = visitor.u - a.u,
    dd = visitor.d - a.d;
  const c = Math.cos(turn),
    s = Math.sin(turn);
  const ahead = direction * (du * s + dd * c);
  const across = du * c - dd * s + a.side;
  const distance = Math.hypot(du, dd);
  const nearby = step((3.1 - distance) / 1.65) * step((1.55 + ahead) / 0.9);
  const meet = step((3.9 - gap) / 2.05);
  // Keep the same side until both backs are clear. A person standing in
  // the opening has priority over both lanes. Wait a step short on each side.
  const gate = Math.abs(visitor.u) < 0.53 && Math.abs(visitor.d) < 1.07;
  const blocked = gate && (visitor.d - at) * direction > 0;
  const room = 0.4 + 0.35 * step((-at - 0.7) / 0.81) + 0.21 * step((at - 1.08) / 1.4);
  const yieldTo = nearby * step((1.15 - Math.abs(across)) / 0.61);
  let lane = -direction * meet;
  if (yieldTo > meet) lane = (Math.abs(across) < 0.18 ? -direction : -Math.sign(across)) * yieldTo;
  const goal = room * lane;
  let side = a.side + clamp((goal - a.side) * (1 - Math.exp(-dt * 5.5)), 0.87 * dt);
  const stop = blocked ? step((Math.abs(at - visitor.d) - 0.94) / 0.96) : 1;
  // Equal ground speed over the arc on both lanes and the last diagonal
  // to the counter. Bleed off the final centimetres before turning in place.
  const inside = Math.min(1, Math.max(0, (-at - 0.68) / 1.8));
  const scale =
    at < 0
      ? Math.hypot(1, (1.04 * 6 * inside * (1 - inside)) / 1.8)
      : turn > 0 && turn < sweep
        ? 1 - side / radius
        : 1;
  let speed =
    (a.speed * (1 - 0.35 * Math.max(meet, yieldTo)) * stop * Math.min(1, remaining / 0.52)) / Math.max(0.91, scale);
  // An occupied counter or a stopped player just beyond the sill must
  // leave the second walker a place to wait as well.
  if ((other.at - at) * direction > 0 && (a.direction === other.direction || other.wait > 0))
    speed *= step((gap - 0.94) / 0.9);
  if (ahead > 0 && !blocked && Math.abs(across - a.side) < 0.55) speed *= step((distance - 0.59) / 0.76);
  // Plant the feet once below walking pace instead of creeping in idle.
  if (speed < 0.16 && remaining > 0.2) speed = 0;
  if (a.wait > 0) {
    a.wait = Math.max(0, a.wait - dt);
    speed = 0;
  }
  if (remaining < 0.06) {
    a.wait = direction > 0 ? 4.7 : 7.8;
    a.direction *= -1;
    speed = 0;
  }
  a.pace += clamp(speed - a.pace, dt * (speed < a.pace ? 2.45 : 1.75));
  a.at += direction * Math.min(remaining, a.pace * dt);
  let p = route(a.at, side);
  // A visitor can stop mid-step or walk back against the flow. Never
  // advance into their personal space. Allow steps which increase clearance.
  const clearance = Math.min(0.67, Math.hypot(a.u - other.u, a.d - other.d)) - 1e-8;
  const personal = Math.min(0.57, distance) - 1e-8;
  const crowded = () =>
    Math.hypot(visitor.u - p.u, visitor.d - p.d) < personal || Math.hypot(other.u - p.u, other.d - p.d) < clearance;
  if (crowded()) {
    a.at = at;
    a.pace = 0;
    p = route(at, side);
    if (crowded()) {
      side = a.side;
      p = route(at, side);
    }
  }
  const dx = p.x - a.x,
    dz = p.z - a.z;
  const tangent = pepas.yaw + p.turn + (a.direction < 0 ? Math.PI : 0);
  const waiting = a.wait > 0.93;
  const heading = waiting
    ? at < 0
      ? 1.45
      : -Math.PI / 2
    : Math.hypot(dx, dz) > dt * 0.16
      ? Math.atan2(dx, dz)
      : tangent;
  a.heading += clamp(angle(heading - a.heading) * (1 - Math.exp(-dt * 11)), dt * 3.1);
  const target = nearby > meet ? visitor : other;
  const gaze = pepas.yaw + Math.atan2(target.u - p.u, target.d - p.d);
  const look = clamp(angle(gaze - a.heading), 0.83) * Math.max(meet, nearby);
  a.glance += (look - a.glance) * (1 - Math.exp(-dt * 7));
  a.side = side;
  Object.assign(a, p);
}

export class ChipQueue {
  readonly walkers = [customer(counter, 1, 1.31, 1.25), customer(4.14, -1, 1.17, 0)];
  advance(dt: number, p: Point) {
    const visitor = chipShop.local(p);
    const [out, back] = this.walkers;
    const steps = Math.ceil(dt * 120);
    for (let i = 0; i < steps; i++) {
      advance(out, back, visitor, dt / steps);
      advance(back, out, visitor, dt / steps);
    }
  }

  // "Next visit" skips the rest of the customer's walk out to the
  // window and back. Advance both routes together until service.
  nextVisit(returning?: number) {
    if (returning !== undefined && !this.walkers[returning]) return -1;
    const away = chipShop.approach;
    let left = returning === undefined;
    for (let i = 0; i < 600; i++) {
      if (returning !== undefined && this.walkers[returning].at > 1) left = true;
      const guest = this.walkers.findIndex(
        (a, k) =>
          (returning === undefined || returning === k) &&
          a.at < counter + 0.08 &&
          a.wait > 0.95 &&
          a.pace < 0.01 &&
          Math.cos(a.heading - 1.45) > 0.999,
      );
      if (left && guest >= 0) return guest;
      this.advance(0.1, away);
    }
    return -1;
  }
}

// Drive the gesture from elapsed time so a missed frame cannot add
// a second nod. Start and finish with the neck at rest.
export function guestResponse(answer: number, elapsed: number) {
  const progress = Math.min(1, Math.max(0, elapsed / 0.84));
  const wave = Math.sin(progress * Math.PI);
  if (!answer || progress === 1) return 0;
  return answer > 0
    ? 0.25 * wave * wave * (0.51 - 0.49 * Math.cos(progress * Math.PI * 4))
    : 0.399 * wave * wave * Math.sin(progress * Math.PI * 4);
}
