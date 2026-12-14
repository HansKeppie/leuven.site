import { marketSpot } from '../../../shared/vismarkt.ts';
import type { Explorer, GameInput, Point } from '../../../shared/game.ts';

// A counterclockwise bakery round. The delivery recipients are fictional.
// Bends in the line keep the rider clear of the parked cars and loading bays.
function leg(name: string, u: number, d: number, side: number, via: [number, number][] = []) {
  const target = { name, ...marketSpot(u, d) };
  return {
    target,
    guest: marketSpot(u + 2.17 * Math.sin(side), d + 2.17 * Math.cos(side), side),
    via: via.map(([x, z]) => marketSpot(x, z)),
  };
}
export const deliveries = [
  leg('De Optimist', -37.1, 6.434, Math.PI),
  leg('Vissersstraat', -70.1, 18.55, -Math.PI / 2, [
    [-64.86, 6.434],
    [-68.28, 7.608],
    [-70.1, 11.86],
  ]),
  leg('School gate', -32.23, 33.71, 0, [
    [-70.1, 29.52],
    [-68.82, 32.36],
    [-65.03, 33.71],
  ]),
  leg('ZOUT Bakery', 0.68, 6.434, 0, [
    [-3.72, 33.71],
    [0.376, 32.25],
    [2.055, 28.88],
    [2.055, 11.013],
  ]),
];
const range = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.z - q.z);
export class BakeryRound {
  index = 0;
  waypoint = 0;
  assist = false;
  private stuck = 0;
  get stop() {
    return deliveries[this.index];
  }
  get bags() {
    return Math.max(0, deliveries.length - 1 - this.index);
  }
  get finished() {
    return this.index >= deliveries.length;
  }
  get pin() {
    return this.stop?.target;
  }
  get status() {
    return this.finished
      ? 'All 3 orders delivered!'
      : this.bags === 0
        ? '3 / 3 · Return the bike'
        : 'Bread run · ' + this.index + ' / 3 delivered';
  }
  near(p: Point) {
    return !this.finished && range(p, this.pin) < 3.35;
  }
  handOver(p: Point) {
    if (!this.near(p)) return false;
    this.index++;
    this.waypoint = this.stuck = 0;
    this.assist = false;
    return true;
  }
  // Only suggest steering and pedal input. The bike still follows the
  // same clearance, acceleration, grade and braking rules as manual riding.
  guide(p: Explorer, input: GameInput, elapsed: number, heading: number) {
    if (this.finished) return;
    const { via, target } = this.stop;
    while (via[this.waypoint] && range(p, via[this.waypoint]) < 3.12) this.waypoint++;
    if (!this.assist) return;
    if (input.forward || input.strafe || Math.abs(input.yaw - heading) > 0.001) {
      this.assist = false;
      return;
    }
    const dist = range(p, target);
    if (dist < 2.08) {
      input.forward = -1;
      if (p.velocity < 0.03) this.assist = false;
      return;
    }
    const point = via[this.waypoint] ?? target;
    input.yaw = Math.atan2(p.x - point.x, p.z - point.z);
    const delta = input.yaw - heading;
    const angle = Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta)));
    const speed = Math.min(5.58, 1.18 + dist * 0.46, 5.6 - Math.min(4.5, angle * 3.1));
    input.forward = p.velocity > speed + 0.38 ? -0.55 : Math.min(1, (speed + 0.885) / 6.7);
    this.stuck = p.velocity < 0.07 ? this.stuck + elapsed : 0;
    if (this.stuck > 0.82) {
      this.assist = false;
      this.stuck = 0;
    }
  }
}
