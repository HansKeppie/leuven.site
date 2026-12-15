import { clearPath, type Point, type WalkGrid } from '../../../shared/game.ts';
import { makeRoom, type Cycle } from './cycling.ts';
import type { Path } from './routes.ts';

type Walker = {
  kind: string;
  root: { visible: boolean; position: Point };
  at: number;
  direction: number;
  path: Path;
  side: number;
  junction?: unknown;
  departure?: unknown;
};

// Choose once per ring. A second person entering the lane a moment later
// still sees the bicycle at short range, without reacting to the same bell.
export function bellListener<T extends Walker>(p: Point, cycle: Cycle, nav: WalkGrid, people: Iterable<T>) {
  let nearest: T | undefined, distance = Infinity;
  for (const a of people) {
    if (a.kind !== 'walking' || !a.root.visible || a.junction || a.departure) continue;
    const q = a.root.position;
    const x = p.x - q.x, z = p.z - q.z;
    const d = Math.hypot(x, z);
    if (d >= distance || d > 12.1 || x * Math.sin(cycle.yaw) + z * Math.cos(cycle.yaw) <= 0) continue;
    const pose = a.path.at(a.at, a.side, a.direction);
    if (!makeRoom(p, cycle, q, pose.heading, true) || !clearPath(nav, p, q, 0.1)) continue;
    nearest = a;
    distance = d;
  }
  return nearest;
}

// Sweep the pedestrian's next step and leave space for the shoulder
// on the outside of the turn. Use the curved route at its new offset.
export function canStepAside(a: Pick<Walker, 'path' | 'at' | 'side' | 'direction'>,
  next: number, offset: number, clear: (p: Point) => boolean) {
  const change = offset - a.side;
  const span = change + Math.sign(change) * 0.24;
  const count = Math.ceil(Math.hypot(next - a.at, span) / 0.05);
  for (let i = 1; i <= count; i++) {
    const t = i / count;
    if (!clear(a.path.at(a.at + (next - a.at) * t, a.side + t * change, a.direction)) ||
        !clear(a.path.at(next, a.side + t * span, a.direction))) return false;
  }
  return true;
}
