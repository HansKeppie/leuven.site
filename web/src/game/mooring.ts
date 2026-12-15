import { MathUtils } from 'three';
import type { Explorer, Point, RoamDrop } from '../../../shared/game.ts';
import { canalAngle, localQuay, quay, waterline } from '../../../shared/vaartkom.ts';
import type { Cruise } from './boating.ts';

export interface Pose {
  u: number;
  d: number;
  heading: number;
}
export const dijle = {
  name: 'Dijle',
  berth: { u: 13.6, d: 4.54, heading: 0 },
  approach: { u: 13.6, d: 10.45, heading: 0, ...quay(13.6, 10.45) },
  step: { ...quay(13.13, 2.52), yaw: -Math.PI - canalAngle, height: waterline + 0.5295 },
};
export type Vessel = typeof dijle;
export interface Transfer {
  boarding: boolean;
  time: number;
  shore: RoamDrop & { height: number };
  start: Pose;
  duration: number;
}

export function launchAt(p: Point) {
  const { u, d } = localQuay(p.x, p.z);
  if (u > 12.48 && u < 14.98 && d > 1.45 && d < 2.7) return dijle;
}

export function berthDistance(boat: Cruise) {
  const { u, d } = boat.vessel!.approach;
  return Math.hypot(u - boat.u, d - boat.d);
}

export const inReach = (boat: Cruise) => berthDistance(boat) <= 2.23 && Math.abs(boat.speed) < 3.2;

const aboard = 2.3;
export function crossDeck(boat: Cruise, p?: Explorer) {
  const { step } = boat.vessel!;
  const shore = p ? { ...step, x: p.x, z: p.z, yaw: p.yaw } : step;
  boat.transfer = {
    boarding: !!p,
    time: 0,
    shore,
    start: { u: boat.u, d: boat.d, heading: boat.heading },
    duration: aboard + 3.15 + (p ? 0 : 1.75),
  };
  boat.speed = boat.turn = boat.throttle = boat.blocked = 0;
}

export function boardingTime({ time, boarding, duration }: Transfer) {
  return Math.min(aboard, boarding ? time : duration - time);
}

// The last few metres use the launch's lateral thruster. Line up in
// open water first so neither end sweeps through the neighbouring boat.
export function transferBoat(boat: Cruise, p: Explorer, dt: number) {
  const t = boat.transfer!;
  const { berth, approach } = boat.vessel!;
  t.time = Math.min(t.duration, t.time + dt);
  const way = t.boarding ? t.time : t.duration - t.time;
  const { lerp, smoothstep } = MathUtils;
  const clear = smoothstep(way, aboard, aboard + 3.15);
  const turn = smoothstep(way, aboard + 3.15, t.duration);
  const mix = (a: number, b: number, c: number) => lerp(lerp(a, b, clear), c, turn);
  const angle = t.start.heading - approach.heading;
  const heading = approach.heading + Math.atan2(Math.sin(angle), Math.cos(angle));
  const previous = boat.heading;
  boat.u = mix(berth.u, approach.u, t.start.u);
  boat.d = mix(berth.d, approach.d, t.start.d);
  boat.heading = mix(berth.heading, approach.heading, heading);
  const point = quay(boat.u, boat.d);
  const walk = smoothstep(way, 0, aboard);
  p.x = lerp(t.shore.x, point.x, walk);
  p.z = lerp(t.shore.z, point.z, walk);
  const delta = -Math.PI / 2 - canalAngle - boat.heading - t.shore.yaw;
  if (way <= aboard || t.boarding) p.yaw = t.shore.yaw + Math.atan2(Math.sin(delta), Math.cos(delta)) * walk;
  else {
    p.yaw += Math.atan2(Math.sin(previous - boat.heading), Math.cos(previous - boat.heading));
    const look = t.shore.yaw + delta - p.yaw;
    p.yaw += Math.atan2(Math.sin(look), Math.cos(look)) * Math.min(1, dt * 3);
  }
  if (t.time < t.duration) return;
  boat.transfer = undefined;
  if (!t.boarding) return t.shore;
}
