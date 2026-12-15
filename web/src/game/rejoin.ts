import { clearPath, type Point, type WalkGrid } from '../../../shared/game.ts';
import { Path, type StreetRoute } from './routes.ts';
import type { Lane } from './stationTraffic.ts';

// Start exactly where the last recovery step landed. Join the pavement
// in the same lane coordinates used by ordinary route-following walkers.
export function pavement(
  from: Point,
  heading: number,
  routes: Iterable<{ path: Path; mode: StreetRoute[0] }>,
  nav: WalkGrid,
  blocked: (p: Point) => boolean,
) {
  function open(p: Point) {
    if (!clearPath(nav, from, p)) return false;
    const steps = Math.ceil(Math.hypot(p.x - from.x, p.z - from.z) / 0.26);
    for (let i = 1; i <= steps; i++) {
      if (blocked({ x: from.x + ((p.x - from.x) * i) / steps, z: from.z + ((p.z - from.z) * i) / steps })) return false;
    }
    return true;
  }
  let best = Infinity,
    junction: Lane | undefined;
  let goal: Point | undefined;
  for (const { path, mode } of routes) {
    if (mode === 'cycle') continue;
    const nearest = path.nearest(from);
    if (nearest.distance > 13) continue;
    for (const direction of [1, -1]) {
      const sides = mode === 'road' ? [4.75, -4.75, 4.12, -4.12] : [0.42, -0.42, 0];
      for (const side of sides) {
        for (const advance of [1.32, 2.67, 4.24]) {
          const at = nearest.at + direction * advance;
          if (at < 0.4 || at >= path.length - 0.4) continue;
          const p = path.at(at, side, direction);
          const distance = Math.hypot(p.x - from.x, p.z - from.z);
          if (distance < 0.52 || distance > 10) continue;
          const angle = Math.atan2(p.x - from.x, p.z - from.z);
          const score = distance - 0.72 * Math.cos(angle - heading) - 0.46 * Math.cos(angle - p.heading);
          if (score >= best || !open(p)) continue;
          const ahead = path.at(at + 1.4 * direction, side, direction);
          if (!clearPath(nav, p, ahead) || blocked(ahead)) continue;
          goal = p;
          best = score;
          junction = { path, at, direction, side };
        }
      }
    }
  }
  // Isolated paths can end against a wall. Stay on open ground nearby
  // until the regular junction search picks up another walkable way.
  if (!goal) {
    for (const d of [4, 2, 1]) {
      for (let i = 0; i < 12; i++) {
        const a = heading + ((i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI) / 6;
        const p = { x: from.x + Math.sin(a) * d, z: from.z + Math.cos(a) * d };
        if (open(p)) {
          goal = p;
          break;
        }
      }
      if (goal) break;
    }
  }
  goal ??= from;
  return {
    path: new Path([
      [from.x, from.z],
      [goal.x, goal.z],
    ]),
    junction,
  };
}
