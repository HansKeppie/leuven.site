import { engelsLocal, engelsPoint } from '../../../shared/engelsPlein.ts';
import { rectorLane } from '../../../shared/rector.ts';
import type { Point } from '../../../shared/game.ts';
import { approach, Path, type BusRoute } from './routes.ts';

export interface Boarding {
  route: BusRoute;
  index: number;
}

// Some shapes go from a lane to a platform coordinate and straight back
// along the same segment. Keep the call at the junction, and subtract
// exactly that excursion from the distances of subsequent calls.
export function streetRoute(source: BusRoute): BusRoute {
  const path = new Path(source.points);
  const omit = new Set<number>();
  const stops = source.stops.map(([s, name]): [number, string] => [s, name]);
  for (let i = source.points.length - 1; i >= 2; i--) {
    const [x, z] = source.points[i - 2];
    const a = path.distances[i - 2],
      b = path.distances[i];
    if (b - a > 20 || source.points[i][0] !== x || source.points[i][1] !== z) continue;
    omit.add(i);
    omit.add(i - 1);
    for (const call of stops) if (call[0] > a) call[0] = Math.max(a, call[0] - (b - a));
  }
  const points = source.points.filter((_, i) => !omit.has(i));
  // The straight chord past Diestsestraat swings the rear of a 12 m bus
  // onto the north pavement. Move the bend 1.32 m towards the wide side
  // of Margarethaplein and preserve each call's fraction along its segment.
  const bend = points.findIndex(([x, z]) => x === 90.16 && z === 22.14);
  // Keep the relative location of every call when moving an interior
  // vertex. Line 2 used to run through the tables outside Tafelrond.
  function move(index: number, x: number, z: number) {
    if (index <= 0 || index >= points.length - 1) return;
    const before = new Path(points).distances;
    points[index] = [x, z];
    const after = new Path(points).distances;
    for (const call of stops) {
      if (call[0] <= before[index - 1]) continue;
      if (call[0] >= before[index + 1]) {
        call[0] += after[index + 1] - before[index + 1];
        continue;
      }
      const i = call[0] <= before[index] ? index : index + 1;
      const t = (call[0] - before[i - 1]) / (before[i] - before[i - 1]);
      call[0] = after[i - 1] + t * (after[i] - after[i - 1]);
    }
  }
  move(bend, 89.39, 23.21);
  const corner = points.findIndex(([x, z]) => x === 91.63 && z === 92.11);
  if (corner > 0) {
    move(corner, 87.6, 75.63);
    move(
      points.findIndex(([x, z]) => x === 98.6 && z === 75.54),
      99.26,
      72.55,
    );
  }
  // The return lane runs north of the two outer piers at Engels Plein.
  // Leave the stop itself in place and keep the rear clear on both turns.
  if (source.line === '2') {
    for (const [x, z, v] of [
      [376.6, -912.33, -11.9],
      [367.45, -917.89, -12],
      [296.37, -956.83, -11.65],
    ]) {
      const i = points.findIndex(([a, b]) => a === x && b === z);
      const next = engelsPoint(engelsLocal(x, z).u, v);
      move(i, next.x, next.z);
    }
  }
  // Kolonel Begaultlaan splits over two decks. Put the line 4a lane
  // through the centre of its own bridge, allowing for Path.at's offset.
  if (source.line === '4a') {
    const index = points.findIndex(([x, z]) => x === 558.17 && z === -2673.35);
    const [x, z, u, v] = source.destination === 'Bierbeek De Borre'
      ? [568.65625, -2683.8125, 541.09375, -2667.90625]
      : [545.15625, -2660.59375, 571.96875, -2676.375];
    const scale = 1.42 / Math.hypot(u - x, v - z);
    move(index, (x + u) / 2 + scale * (v - z), (z + v) / 2 - scale * (u - x));
  }
  // Line 11 ends under the solid station canopy. End service at the
  // open end of perron 1, including the empty bus after alighting.
  if (source.line === '11' && stops.at(-1)?.[1] === 'Station perron 1') {
    const path = new Path(points);
    const end = path.length - 35.5;
    const { x, z } = path.at(end);
    points.splice(path.distances.findIndex((s) => s >= end), points.length, [x, z]);
    stops[stops.length - 1][0] = end;
  }
  return { ...source, points, stops };
}

// The line 2 shapes project the two De Lijn platforms onto the road
// centre. Bring the front door level with each pin. The right-hand
// distances from the bus lane are 4.24 m (303113) and 3.75 m (303114).
const frontDoor = 4.49;
function churchKerb(route: BusRoute, name?: string) {
  if (route.line !== '2' || name !== 'Sint-Michielskerk') return;
  if (route.destination === 'Heverlee Campus Arenberg III') return 4.24;
  if (route.destination === 'Leuven Engels Plein') return 3.75;
}

// The station canopy is solid on the walking grid. Meet each bus at the
// open end of its platform so a passenger can step onto the square.
function platformDistance(route: BusRoute, index: number) {
  const [s, name] = route.stops[index];
  if (churchKerb(route, name)) return s - frontDoor;
  // Two narrow Kessel-Lo pavements have no usable landing at the pin.
  if (route.destination === 'Heverlee Toverberg') {
    if (name === 'Kessel-Lo L.Ruelensstraat') return s - 21;
    if (name === 'Kessel-Lo Kerkstraat') return s - 14;
  }
  // The door fits here but the parked bus cuts off the only way out.
  // Stop a few metres earlier on the same lane, clear of the pinch point.
  if (route.destination === 'Kessel-Lo Sparrenboslaan' && name === 'Kessel-Lo L.Ruelensstraat') return s - 3.5;
  if (route.destination === 'Wijgmaal Wijveld' && name === 'Wilsele Sint-Martinuskerk') return s - 3;
  // At Abdij van Park the front panel would slide into the rising road.
  // Stop before the change of grade, on the same lane as the route pin.
  if (route.destination === 'Wijgmaal Wijveld' && name === 'Heverlee Abdij van Park') return s - 1.5;
  if (!name.startsWith('Station perron') || index === route.stops.length - 1) return s;
  if (route.line === '11' && name === 'Station perron 13') return s + 1;
  if (route.line === '10') return s + 13;
  return s + (/perron (4|6|8)$/.test(name) ? 24 : 14);
}

export class BusTrip {
  s: number;
  speed = 7;
  wait = 0;
  stop: number;
  position: ReturnType<Path['at']>;
  constructor(
    readonly route: BusRoute,
    readonly path: Path,
    start: number,
  ) {
    this.s = start;
    this.stop = route.stops.filter((_, i) => platformDistance(route, i) < start).length;
    this.position = this.pose();
  }
  private lane(distance: number) {
    const p = this.path.at(distance, 1.42);
    p.z += rectorLane(p.x, p.z, p.heading);
    return p;
  }
  steeringHeading() {
    const p = this.path.at(this.s + 4.8, 1.42);
    if (!rectorLane(p.x, p.z, p.heading)) return p.heading;
    const a = this.lane(this.s + 2.2),
      b = this.lane(this.s + 7.4);
    return Math.atan2(b.x - a.x, b.z - a.z);
  }
  private pose() {
    // Look along the wheelbase so that a corner is one turn instead of
    // a series of jolts at each sample in the route shape.
    const a = this.lane(this.s - 4.8),
      b = this.lane(this.s + 4.8);
    // Centre the chassis between the same two samples. Pivoting at the
    // vertex instead swings the tail across the cycle lane at the station.
    // Taper the correction near a terminus where at() clips one sample.
    const span = Math.min(4.8, this.s, this.path.length - this.s);
    const rear = span < 4.8 ? this.lane(this.s - span) : a;
    const front = span < 4.8 ? this.lane(this.s + span) : b;
    return { x: (rear.x + front.x) / 2, z: (rear.z + front.z) / 2, heading: Math.atan2(b.x - a.x, b.z - a.z) };
  }
  get next() {
    return this.route.stops[this.stop]?.[1];
  }
  get here() {
    return this.wait > 0 ? this.route.stops[this.stop - 1]?.[1] : undefined;
  }
  get remaining() {
    return (this.next ? platformDistance(this.route, this.stop) : this.path.length) - this.s;
  }
  arrive(index: number, express = false) {
    this.stop = index + 1;
    this.s = platformDistance(this.route, index);
    // The one-click sightseeing ride departs in motion, past the office.
    if (express) this.s += 72;
    this.speed = express ? 3 : 0;
    this.wait = express ? 0 : 7;
    this.position = this.pose();
  }
  step(dt: number, occupied: boolean, blocked = false, room = Infinity) {
    if (occupied && !this.next) return false;
    if (this.wait > 0) {
      this.wait = Math.max(0, this.wait - dt);
      return false;
    }
    if (blocked || dt <= 0) return false;
    const { speed, travel } = approach(Math.min(this.remaining, room), this.speed, dt);
    this.s += travel;
    this.speed = speed;
    if (this.remaining < 0.04) {
      if (this.next) {
        this.arrive(this.stop);
        return true;
      }
      this.s = 0;
      this.stop = 0;
    }
    this.position = this.pose();
    return false;
  }
  covers(p: Point, margin = 0.25) {
    const { x, z, heading } = this.position;
    const dx = p.x - x,
      dz = p.z - z;
    if (Math.abs(dx) > 7 + margin || Math.abs(dz) > 7 + margin) return false;
    const f = Math.sin(heading),
      g = Math.cos(heading);
    return Math.abs(dx * f + dz * g) < 6.05 + margin && Math.abs(dx * g - dz * f) < 1.32 + margin;
  }
  // Wait at a crossing or drift to the side when travelling along the bus lane.
  makeRoom(p: Point, heading: number, speed: number) {
    const { x, z, heading: direction } = this.position;
    const f = Math.sin(direction),
      g = Math.cos(direction);
    const along = (p.x - x) * f + (p.z - z) * g,
      side = -(p.x - x) * g + (p.z - z) * f;
    if (along < -6.5 || along > 8 + (this.speed + speed) * 1.6 || Math.abs(side) > 3.8) return;
    const across = Math.sin(direction - heading);
    if (Math.abs(across) > 0.56) {
      if (Math.abs(side) > 1.65 && side * across < 0 && along < 7.7 + this.speed * 0.84) return 0;
      return;
    }
    if (Math.abs(side) > 2.05) return;
    return (side < 0 ? -1 : 1) * Math.sign(Math.cos(direction - heading)) * 1.68;
  }
  exit(open: (p: Point) => boolean) {
    const { x, z, heading } = this.position;
    const sin = Math.sin(heading),
      cos = Math.cos(heading);
    // A landing can be open behind a wall or a tree. Trace the full
    // step from each door before offering it to the walker.
    function at(forward: number, side: number) {
      return { x: x + sin * forward - cos * side, z: z + cos * forward + sin * side, yaw: heading + Math.PI };
    }
    const offsets = [2.95, 2.4, 3.8, 1.92, 4.7, 5.6];
    const kerb = churchKerb(this.route, this.here);
    if (kerb) offsets.unshift(kerb);
    let fallback;
    for (const forward of [frontDoor, -0.47]) {
      for (const side of offsets) {
        const p = at(forward, side);
        if (!open(p)) continue;
        fallback ??= p;
        let clear = true;
        for (let d = 1.236; d < side; d += 0.05) {
          if (!open(at(forward, d))) {
            clear = false;
            break;
          }
        }
        if (clear) return p;
      }
    }
    // Preserve the ability to get off between stops on narrow roads.
    if (fallback) return fallback;
    for (const forward of [2, -3, 6, -6]) {
      for (const side of offsets) {
        const p = at(forward, side);
        if (open(p)) return p;
      }
    }
    return at(0, 3);
  }
}

// Preview the right-hand door on a separate trip, leaving the in-service
// bus at its real position until the passenger chooses to board.
export function boardingPoint({ route, index }: Boarding, open: (p: Point) => boolean) {
  const preview = new BusTrip(route, new Path(route.points), 0);
  preview.arrive(index);
  const { x, z } = preview.exit(open);
  if (!open({ x, z })) return;
  return { x, z, name: route.stops[index][1], radius: 1.75 };
}
