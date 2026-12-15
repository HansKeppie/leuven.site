import { MathUtils } from 'three';
import type { Explorer, Point, RoamDrop } from '../../../shared/game.ts';
import { canalAngle, localQuay, quay, waterline } from '../../../shared/vaartkom.ts';
import { school, boarding, ashore, atLesson } from './lesson.ts';
import type { Marina, Yacht } from './marina.ts';
import type { Cruise } from './boating.ts';

export interface Pose {
  u: number;
  d: number;
  heading: number;
}
export interface Berth {
  berth: Pose;
  approach: Pose & Point;
  step: RoamDrop & { height: number };
}
export interface Vessel extends Berth {
  name: string;
  style?: Yacht;
  marina?: Marina;
}
export const dijle: Vessel = {
  name: 'Dijle',
  berth: { u: 13.6, d: 4.54, heading: 0 },
  approach: { u: 13.6, d: 10.45, heading: 0, ...quay(13.6, 10.45) },
  step: { ...quay(13.13, 2.52), yaw: -Math.PI - canalAngle, height: waterline + 0.5295 },
};
export interface Transfer {
  destination: Berth;
  aboard: number;
  slide: number;
  boarding: boolean;
  time: number;
  shore: RoamDrop & { height: number };
  start: Pose;
  duration: number;
}

export function launchAt(p: Point) {
  if (atLesson(p)) return school;
  const { u, d } = localQuay(p.x, p.z);
  if (u > 12.48 && u < 14.98 && d > 1.45 && d < 2.7) return dijle;
}

const distance = (boat: Cruise, { approach }: Berth) => Math.hypot(approach.u - boat.u, approach.d - boat.d);
export function destination(boat: Cruise): Berth {
  if (boat.transfer) return boat.transfer.destination;
  let nearest: Berth = boat.vessel!;
  if (boat.vessel?.marina)
    for (const spare of boat.vessel.marina.empty) if (distance(boat, spare) < distance(boat, nearest)) nearest = spare;
  return nearest;
}
export const berthDistance = (boat: Cruise) => distance(boat, destination(boat));

const crossing = (boat: Cruise) => boat.vessel?.style && boat.marina?.practice?.crossing(destination(boat).approach.u);
export const inReach = (boat: Cruise) => berthDistance(boat) <= 2.23 && Math.abs(boat.speed) < 3.2 && !crossing(boat);

export function dockLabel(boat: Cruise) {
  if (!boat.vessel) return 'Return to quay (E)';
  const where = boat.vessel.style ? (destination(boat).berth.d < 10 ? 'North bank' : 'South bank') : 'Pier';
  if (inReach(boat)) return boat.vessel.style ? where + ' · Moor (E)' : 'Moor (E)';
  const metres = berthDistance(boat);
  if (metres <= 2.23 && crossing(boat)) return 'Waiting for rowers';
  return metres <= 2.23 ? 'Slow to moor' : where + ' · ' + Math.round(metres) + ' m';
}

export function crossDeck(boat: Cruise, p?: Explorer) {
  const berth = p ? boat.vessel! : destination(boat);
  const { step } = berth;
  const style = boat.vessel!.style;
  const aboard = boat.lesson
    ? p
      ? boarding + (boat.lesson.solo ? 1.66 : 0)
      : ashore
    : style
      ? 4.6 + 0.27 * style.steps
      : 2.3;
  const slide = boat.lesson ? 4.37 : style ? 4.75 : 3.15;
  const shore = p ? { ...step, x: p.x, z: p.z, yaw: p.yaw } : step;
  boat.transfer = {
    destination: berth,
    aboard,
    slide,
    boarding: !!p,
    time: 0,
    shore,
    start: { u: boat.u, d: boat.d, heading: boat.heading },
    duration: aboard + slide + (p ? 0 : style ? 3.5 : 1.75),
  };
  boat.speed = boat.turn = boat.throttle = boat.blocked = 0;
}

export function boardingTime({ time, boarding, duration, aboard }: Transfer) {
  return Math.min(aboard, boarding ? time : duration - time);
}

// The last few metres use the launch's lateral thruster. Line up in
// open water first so neither end sweeps through the neighbouring boat.
export function transferBoat(boat: Cruise, p: Explorer, dt: number) {
  const t = boat.transfer!;
  const { berth, approach } = t.destination;
  const { aboard, slide } = t;
  const wait = t.boarding && t.time <= aboard && crossing(boat);
  t.time = Math.min(wait ? aboard : t.duration, t.time + dt);
  const way = t.boarding ? t.time : t.duration - t.time;
  const { lerp, smoothstep } = MathUtils;
  const clear = smoothstep(way, aboard, aboard + slide);
  const turn = smoothstep(way, aboard + slide, t.duration);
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
  if (!t.boarding) {
    const ship = boat.vessel!;
    ship.marina?.move(ship, t.destination);
    return t.shore;
  }
}
