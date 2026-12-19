import type { Point } from '../../../shared/game.ts';
import { garages } from './motorcycles.ts';

export type Direction = 1 | -1;
const start = garages.find((b) => b.square === 'Grote Markt')!;
// Garage yaw is the riding direction. The parked frame points along local +X.
const c = -Math.sin(start.yaw),
  s = Math.cos(start.yaw);
const length = 14;
export const stripe = length + 0.7;

// Both ends are bike frame positions. The stripe sits one front axle
// offset beyond the far end, so turning around leaves room to start again.
export function chalkPoint(d: number, side: number, dir: Direction) {
  const u = dir === 1 ? d : length - d,
    v = dir * side;
  return { x: start.x + u * c + v * s, z: start.z - u * s + v * c };
}
export function chalkAt(p: Point, dir: Direction) {
  const x = p.x - start.x,
    z = p.z - start.z;
  const u = x * c - z * s;
  return { along: dir === 1 ? u : length - u, side: dir * (x * s + z * c) };
}
export function launchSide(p: Point): Direction | undefined {
  const { along, side } = chalkAt(p, 1);
  if (Math.abs(side) > 1.12) return;
  if (Math.abs(along) < 1.9) return 1;
  if (Math.abs(length - along) < 1.9) return -1;
}
export function chalkLane(p: Point, radius: number) {
  const x = p.x - start.x,
    z = p.z - start.z;
  const along = x * c - z * s;
  return along >= -2 - radius && along <= length + 2 + radius && Math.abs(x * s + z * c) < 1.02 + radius;
}
export function laneClear(grid: { positionOpen: (p: Point) => boolean }) {
  for (let d = -2; d <= length + 2; d += 0.3)
    for (const side of [-0.84, -0.42, 0, 0.42, 0.84]) {
      if (!grid.positionOpen(chalkPoint(d, side, 1))) return false;
    }
  return true;
}

export type GateRecord = { offsets: number[]; stop: number };

export class ChalkRun {
  readonly offsets: number[] = [];
  private completed = false;
  comparison(dir: Direction): GateRecord | undefined {
    if (!this.completed || !this.result) return;
    // The opposite approach meets the last gate first. Mirror the signed
    // distance from its arrow, which also changes side on the return leg.
    const offsets = this.offsets.slice();
    if (dir !== this.dir) {
      offsets.reverse();
      for (let i = 0; i < offsets.length; i++) offsets[i] = -offsets[i] || 0;
    }
    return { offsets, stop: this.result.cm };
  }

  readonly gates = [
    { d: 3.4, side: -0.26 },
    { d: 7, side: 0.26 },
    { d: 10.6, side: -0.26 },
  ];
  previous?: ReturnType<typeof chalkAt>;
  result?: { steering: number; stop: number; cm: number };
  passed = 0;
  crossed = 0;
  private points = 0;
  distance = stripe;
  constructor(readonly dir: Direction) {}
  update(tyre: Point, speed: number) {
    if (this.result) return;
    const here = chalkAt(tyre, this.dir),
      last = this.previous;
    this.previous = here;
    this.distance = stripe - here.along;
    // Interpolate at the gate plane so the score survives a long frame.
    while (last && this.crossed < this.gates.length) {
      const gate = this.gates[this.crossed];
      if (last.along >= gate.d || here.along < gate.d) break;
      const t = (gate.d - last.along) / (here.along - last.along);
      const offset = last.side + t * (here.side - last.side) - gate.side;
      this.offsets.push(Math.round(100 * offset) || 0);
      const error = Math.abs(offset);
      if (error <= 0.72) {
        this.passed++;
        this.points += Math.round(20 * (1 - error / 0.82));
      }
      this.crossed++;
    }
    const off = Math.abs(here.side) > 2.24 || here.along < -3 || this.distance < -2.35;
    if (off || (this.crossed === this.gates.length && Math.abs(speed) < 0.06)) {
      const cm = Math.round(-100 * this.distance) || 0;
      const stop = off || Math.abs(here.side) > 1.2 ? 0 : Math.max(0, 40 - Math.round(Math.abs(cm) * 0.25));
      this.completed = !off;
      this.result = { steering: this.points, stop, cm };
    }
  }
}
