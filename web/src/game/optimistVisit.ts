import { bakery, marketSpot, vismarktLocal } from '../../../shared/vismarkt.ts';
import type { Point, RoamDrop } from '../../../shared/game.ts';
import { Path } from './routes.ts';

type Activity = 'walking' | 'waiting' | 'seated';
export function visitAt(index: number, hour: number, lamps: number): Activity {
  // Dusk falls earlier in winter. Use the same lighting cue as the
  // shopfronts instead of waiting for a fixed summer dinner hour.
  if (hour >= 18 || (hour >= 15 && lamps > 0.6)) return index === 3 ? 'waiting' : 'seated';
  if (hour < 11) return index === 1 ? 'seated' : index === 2 ? 'waiting' : 'walking';
  return index === 1 || index === 2 ? 'waiting' : 'walking';
}

const queue = 1.43;
export class OptimistVisit {
  private path: Path;
  private at: number;
  private activity: Activity;
  private next: Activity;
  private delay = 0;
  private out: boolean;
  private yaw: number;

  constructor(private seat: RoamDrop, private index: number, hour: number, lamps: number) {
    const { u, d } = vismarktLocal(seat);
    const side = index < 2 ? -1 : 1;
    this.path = new Path([[u, d], [u, d + queue], [u + side * 0.5, 5.19], [u + side * 12.5, 5.35]]
      .map(([a, b]) => {
        const q = marketSpot(a, b);
        return [q.x, q.z];
      }));
    this.activity = this.next = visitAt(index, hour, lamps);
    this.at = this.activity === 'seated' ? 0 : this.activity === 'waiting' ? queue : index === 0 ? 6.2 : 8.6;
    this.out = index === 3;
    this.yaw = this.activity === 'seated' ? seat.yaw : this.activity === 'waiting' ? bakery.yaw + Math.PI :
      this.path.at(this.at, 0, this.out ? 1 : -1).heading;
  }

  get seated() {
    return this.at < 0.01;
  }

  update(dt: number, p: Point, hour: number, lamps: number) {
    const request = visitAt(this.index, hour, lamps);
    if (request !== this.next) {
      this.next = request;
      this.delay = [3.7, 0.7, 2.45, 5.6][this.index];
    }
    if (this.delay > 0) this.delay -= dt;
    if (this.delay <= 0) this.activity = this.next;
    if (this.at >= this.path.length - 0.001) this.out = false;
    if (this.at <= queue + 0.001) this.out = true;
    const goal = this.activity === 'seated' ? 0 : this.activity === 'walking' && this.out ? this.path.length : queue;
    const speed = this.at < queue ? 0.87 : 1.07 + 0.075 * this.index;
    const change = Math.sign(goal - this.at) * Math.min(dt * speed, Math.abs(goal - this.at));
    const before = this.path.at(this.at), after = this.path.at(this.at + change);
    const distance = (q: Point) => Math.hypot(q.x - p.x, q.z - p.z);
    const old = this.at;
    if (distance(after) > 0.86 || distance(after) >= distance(before)) this.at += change;
    const stride = this.at - old;
    const pos = this.path.at(this.at, 0, stride > 0 ? 1 : -1);
    const target = this.at < 0.54 ? this.seat.yaw :
      !stride ? bakery.yaw + Math.PI : this.at < queue ? bakery.yaw + (stride < 0 ? Math.PI : 0) : pos.heading;
    const angle = Math.atan2(Math.sin(target - this.yaw), Math.cos(target - this.yaw));
    this.yaw += Math.sign(angle) * Math.min(Math.abs(angle), 4.3 * dt);
    return { x: pos.x, z: pos.z, yaw: this.yaw, speed: dt ? Math.abs(stride) / dt : 0 };
  }
}
