import type { Point } from '../../../shared/game.ts';

export type StreetRoute = ['road' | 'plaza' | 'path' | 'cycle', 0 | 1, string, [number, number][]];
export interface BusRoute {
  points: [number, number][];
  stops: [number, string][];
  line: string;
  destination: string;
}

/** Arc length, in metres, shared by walking, cycling, driving and bus stops. */
export class Path {
  distances = [0];
  length = 0;
  constructor(readonly points: [number, number][]) {
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i],
        [a, b] = points[i - 1];
      this.length += Math.hypot(x - a, z - b);
      this.distances.push(this.length);
    }
  }
  at(distance: number, side = 0, direction = 1) {
    const sample = (s: number) => {
      let l = 0,
        h = this.distances.length - 1;
      while (h - l > 1) {
        const m = (l + h) >> 1;
        if (this.distances[m] > s) h = m;
        else l = m;
      }
      const [x, z] = this.points[l],
        [a, b] = this.points[h];
      const t = Math.max(0, Math.min(1, (s - this.distances[l]) / (this.distances[h] - this.distances[l] || 1)));
      return { x: x + (a - x) * t, z: z + (b - z) * t };
    };
    const p = sample(distance),
      back = sample(distance - 2.6),
      ahead = sample(distance + 2.6);
    const heading = Math.atan2(direction * (ahead.x - back.x), direction * (ahead.z - back.z));
    return { x: p.x - side * Math.cos(heading), z: p.z + side * Math.sin(heading), heading };
  }
  nearest(p: Point) {
    let best = Infinity,
      at = 0;
    for (let i = 1; i < this.points.length; i++) {
      const [x, z] = this.points[i - 1],
        [x1, z1] = this.points[i];
      const dx = x1 - x,
        dz = z1 - z;
      const t = Math.max(0, Math.min(1, ((p.x - x) * dx + (p.z - z) * dz) / (dx * dx + dz * dz || 1)));
      const d = (x + dx * t - p.x) ** 2 + (z + dz * t - p.z) ** 2;
      if (d < best) {
        best = d;
        at = this.distances[i - 1] + t * (this.distances[i] - this.distances[i - 1]);
      }
    }
    return { at, distance: Math.sqrt(best) };
  }
}

export function approach(distance: number, speed: number, dt: number) {
  // Ease down to each platform, then accelerate once doors have closed.
  const target = Math.min(9.4, Math.sqrt(Math.max(0, 4.2 * distance)));
  const velocity = Math.min(target, speed + dt * 1.65);
  return { speed: velocity, travel: Math.min(distance, velocity * dt) };
}
