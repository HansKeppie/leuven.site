import { MathUtils as M } from 'three';
import { Powertrain, type RoadInput } from './powertrain.ts';
import { hubs } from './motorcycles.ts';
import type { Explorer, Point, WalkGrid } from '../../../shared/game.ts';

import type { TakenBike } from './takeBike.ts';
import type { BakeryRound } from './deliveries.ts';
import type { StationCircuit } from './stationCircuit.ts';

type Paths = Pick<WalkGrid, 'positionOpen'>;
type Height = (x: number, z: number) => number;
// On the town-bound side of Bondgenotenlaan between the cycle racks.
export const bikeStart = { x: 988.081, z: -145.823, yaw: 1.8197 };
export const wheelRadius = 0.344;
export const wheelbase = 1.08;

function fits(nav: Paths, x: number, z: number, yaw: number, cargo = false) {
  const s = Math.sin(yaw),
    c = Math.cos(yaw);
  // The full length of both tyres and the centre must fit ahead of a turn.
  for (const d of [-0.79, -0.41, 0, 0.41, 0.81]) {
    if (!nav.positionOpen({ x: x - d * s, z: z - d * c })) return false;
  }
  if (cargo) {
    for (const d of [0.48, 1.16]) {
      for (const side of [-0.245, 0.245]) {
        if (!nav.positionOpen({ x: x - d * s + side * c, z: z - d * c - side * s })) return false;
      }
    }
    if (!nav.positionOpen({ x: x - 1.743 * s, z: z - 1.743 * c })) return false;
  }
  return true;
}

export function mount(nav: Paths, position: Point, yaw: number) {
  for (let i = 0; i < 12; i++) {
    const heading = yaw + ((i % 2 ? 1 : -1) * Math.ceil(i * 0.5) * Math.PI) / 12;
    if (fits(nav, position.x, position.z, heading)) return heading;
  }
}

// A short walk alongside the bike must stay on the same surface, including
// between the two endpoints (e.g. at the edge of a bridge).
function connected(nav: Paths, floor: Height, from: Point, to: Point) {
  const steps = Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 0.06);
  let y = floor(from.x, from.z);
  for (let i = 1; i <= steps; i++) {
    const x = from.x + (to.x - from.x) * i / steps;
    const z = from.z + (to.z - from.z) * i / steps;
    const next = floor(x, z);
    if (!nav.positionOpen({ x, z }) || Math.abs(next - y) > 0.09) return false;
    y = next;
  }
  return true;
}

export function dismount(nav: Paths, floor: Height, p: Point, yaw: number) {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  // Try the rider's right first. Check heels and toes on both sides of
  // the stance as well as the space needed to start riding again.
  for (const side of [0.78, -0.78]) {
    const stop = { x: p.x + side * c, z: p.z - side * s };
    if (!connected(nav, floor, p, stop) || !fits(nav, stop.x, stop.z, yaw)) continue;
    const y = floor(stop.x, stop.z);
    const clear = [-0.16, 0.16].every(across => [-0.14, 0.21].every(along => {
      const x = stop.x + across * c - along * s;
      const z = stop.z - across * s - along * c;
      return nav.positionOpen({ x, z }) && Math.abs(floor(x, z) - y) < 0.08;
    }));
    if (clear) return stop;
  }
}

export function cycleMotion(yaw: number, round?: BakeryRound, taken?: TakenBike) {
  return {
    round,
    taken,
    engine: taken?.bike.motor ? new Powertrain(taken.bike.motor) : undefined,
    yaw,
    crank: 0,
    wheel: 0,
    frontWheel: 0,
    turn: 0,
    grade: 0,
    rearY: undefined as number | undefined,
    rise: 0,
    dive: 0,
    diveRate: 0,
    bank: 0,
    impact: 0,
    fallen: 0,
    kick: 0,
  };
}

export type Cycle = ReturnType<typeof cycleMotion> & { circuit?: StationCircuit };

export function parkBike({ x, z }: Point, bike: Cycle): Point & { bike: Cycle } {
  // Retain pedal and wheel angles, but straighten the fork and frame.
  return { x, z, bike: { ...bike, turn: 0, bank: 0, circuit: undefined } };
}

export function canRemount(nav: Paths, floor: Height, p: Point, parked: ReturnType<typeof parkBike>) {
  return Math.hypot(p.x - parked.x, p.z - parked.z) < 1.6 &&
    connected(nav, floor, p, parked) && fits(nav, parked.x, parked.z, parked.bike.yaw);
}

export function cycleStep(bike: Cycle, nav: Paths, floor: Height, p: Explorer, input: RoadInput, elapsed: number) {
  // Keep the incoming velocity for this frame only, even when the
  // first of many physics substeps brought the tyres to a stop.
  bike.impact = 0;
  if (elapsed <= 0) return;
  if (bike.engine && bike.taken?.bike.motor) {
    const engine = bike.engine;
    const steps = Math.ceil(elapsed * 120),
      dt = elapsed / steps;
    const r = hubs(bike.taken.bike.motor).rear;
    const steering = M.clamp(
      input.strafe - M.clamp(Math.atan2(Math.sin(input.yaw - bike.yaw), Math.cos(input.yaw - bike.yaw)) * 3, -1, 1),
      -1,
      1,
    );
    const controls = { ...input, strafe: steering };
    const clear = (x: number, z: number, yaw: number) => {
      const s = Math.sin(yaw),
        c = Math.cos(yaw);
      for (const d of [-0.93, -0.5, 0, 0.5, 0.96]) {
        if (!nav.positionOpen({ x: x - d * s, z: z - d * c })) return false;
      }
      return true;
    };
    for (let i = 0; i < steps; i++) {
      const v = engine.step(p.velocity, controls, dt, false, bike.grade);
      const yawRate = M.clamp((Math.max(1.7, v) * Math.tan(engine.turn)) / 1.38, -2.16, 2.16);
      const yaw = bike.yaw + yawRate * dt;
      const dx = -Math.sin(yaw),
        dz = -Math.cos(yaw);
      const x = p.x + v * dt * dx,
        z = p.z + v * dt * dz;
      const rear = floor(x - 0.68 * dx, z - 0.68 * dz);
      const rise = floor(x + 0.7 * dx, z + 0.7 * dz) - rear;
      if (!clear(x, z, yaw) || Math.abs(rise) > 0.64) {
        bike.impact = v;
        if (p.velocity > 1) engine.hit(v);
        p.velocity = 0;
        // Finish the frame at rest. Reapplying throttle during the
        // remaining substeps would hide the stop at low frame rates.
        bike.bank = M.damp(bike.bank, 0, 10, elapsed - i * dt);
        break;
      }
      // The chassis loads the front fork under measured deceleration.
      // Integrate with the wheel sweeps (at most 1/120 s per step), so
      // even a frame containing the whole stop has a finite rebound.
      const deceleration = (p.velocity - v) / dt;
      const travel = engine.kind === 'mx' ? 0.103 : 0.078;
      const target = travel * M.smoothstep(deceleration, 1, 15);
      bike.diveRate += ((target - bike.dive) * 256 - 24 * bike.diveRate) * dt;
      bike.dive = Math.max(0, bike.dive + bike.diveRate * dt);
      bike.rearY = rear;
      bike.rise = rise;
      bike.grade = M.damp(bike.grade, Math.atan2(rise, 1.38), 17, dt);
      bike.bank = M.damp(bike.bank, -M.clamp(Math.atan((v * yawRate) / 9.81), -0.66, 0.66), 10, dt);
      bike.turn = engine.turn;
      bike.wheel = (bike.wheel + (v * dt) / r) % (Math.PI * 2);
      bike.yaw = p.yaw = yaw;
      p.x = x;
      p.z = z;
      p.velocity = v;
    }
    return;
  }
  // Mouse movement supplies a desired bearing. A/D steer the same fork
  // as the touch stick. The available steering angle decreases at speed.
  bike.round?.guide(p, input, elapsed, bike.yaw);
  const length = bike.round ? 2.055 : bike.taken?.bike.cargo ? 1.74 : bike.taken ? 1.11 : wheelbase;
  const rear = bike.taken?.bike.cargo ? 0.84 : bike.taken ? 0.55 : 0.53;
  const before = bike.yaw;
  const speed = Math.abs(p.velocity);
  const target = input.yaw - input.strafe * elapsed * (1.9 - 0.068 * speed);
  const diff = Math.atan2(Math.sin(target - before), Math.cos(target - before));
  const limit = elapsed * (3.25 - 0.15 * speed);
  const next = before + Math.max(-limit, Math.min(limit, diff));
  const steerSteps = Math.ceil(Math.abs(next - before) / 0.075);
  for (let i = 1; i <= steerSteps; i++) {
    const a = before + ((next - before) * i) / steerSteps;
    if (!fits(nav, p.x, p.z, a, !!bike.round)) break;
    bike.yaw = a;
  }
  const rate = (bike.yaw - before) / elapsed;
  const dx = -Math.sin(bike.yaw),
    dz = -Math.cos(bike.yaw);
  const rise = floor(p.x + dx * (length - rear), p.z + dz * (length - rear)) - floor(p.x - dx * rear, p.z - dz * rear);
  const grade = Math.max(-0.35, Math.min(0.35, Math.atan2(rise, length)));
  bike.grade += (grade - bike.grade) * (1 - Math.exp(-elapsed * 15));
  bike.turn += (Math.atan2(rate * length, Math.max(3, speed)) - bike.turn) * (1 - Math.exp(-elapsed * 12));
  bike.bank +=
    (-Math.max(-0.32, Math.min(0.32, Math.atan((rate * p.velocity) / 9.81))) - bike.bank) *
    (1 - Math.exp(-elapsed * 6));
  const pedal = input.forward > 0.03,
    brake = input.forward < -0.03;
  const surface = input.surface === 'grass' ? 0.72 : input.surface === 'path' ? 0.91 : 1;
  const cruise = surface * (input.sprint ? 10.8 : 6.9) * Math.max(0, input.forward);
  const acceleration = pedal ? Math.max(-1, Math.min(input.sprint ? 4.1 : 2.98, (cruise - p.velocity) * 1.48)) : 0;
  let v = p.velocity;
  if (brake) v = Math.max(0, v + input.forward * elapsed * 8.6);
  else if (pedal || v > 0.05)
    v = Math.max(0, Math.min(12.5, v + elapsed * (acceleration - 0.22 - 0.008 * v * v - 7 * Math.sin(grade))));
  else v = 0;
  let travel = 0;
  const steps = Math.ceil((v * elapsed) / 0.081);
  for (let i = 0; i < steps; i++) {
    const d = (v * elapsed) / steps;
    if (!fits(nav, p.x + dx * d, p.z + dz * d, bike.yaw, !!bike.round)) {
      bike.impact = v;
      v = 0;
      break;
    }
    p.x += dx * d;
    p.z += dz * d;
    travel += d;
  }
  p.yaw = bike.yaw;
  p.velocity = v;
  bike.wheel = (bike.wheel + travel / (bike.taken ? 0.343 : wheelRadius)) % (Math.PI * 2);
  if (bike.round) bike.frontWheel = (bike.frontWheel + travel / 0.254) % (2 * Math.PI);
  if (pedal && acceleration > 0) bike.crank = (bike.crank + travel * (bike.taken ? 1.39 : 1.082)) % (Math.PI * 2);
}

// Predict how far a person walking alongside the rider should move laterally.
// For crossing traffic a brief wait is a safer move than stepping along the lane.
export function makeRoom(p: Point, cycle: Cycle, walker: Point, heading: number, warned: boolean) {
  const u = walker.x - p.x,
    v = walker.z - p.z,
    fx = -Math.sin(cycle.yaw),
    fz = -Math.cos(cycle.yaw);
  const ahead = fx * u + fz * v,
    across = -fz * u + fx * v;
  if (ahead < -0.75 || ahead > (warned ? 12 : 5.7) || Math.abs(across) > (warned ? 1.46 : 1.04)) return;
  const alignment = Math.cos(cycle.yaw - heading);
  if (Math.abs(alignment) < 0.54) {
    // Crossing behind a cyclist or already leaving the path? Keep walking.
    const out = -fz * Math.sin(heading) + fx * Math.cos(heading);
    return ahead > 1 && across * out < -0.28 ? 0 : undefined;
  }
  return (across < 0 ? 1 : -1) * Math.sign(alignment) * (warned ? 1.64 : 1.03);
}
