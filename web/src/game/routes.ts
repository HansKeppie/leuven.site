import type { Point } from '../../../shared/game.ts';

export type StreetRoute = ['road' | 'plaza' | 'path' | 'cycle', 0 | 1, string, [number, number][]];
export interface BusRoute {
  points: [number, number][];
  stops: [number, string][];
  line: string;
  destination: string;
}

function sample(path: Path, s: number, point: Point) {
  const distances = path.distances;
  let l = 0,
    h = distances.length - 1;
  while (h - l > 1) {
    const m = (l + h) >> 1;
    if (distances[m] > s) h = m;
    else l = m;
  }
  const a = path.points[l],
    b = path.points[h];
  const t = Math.max(0, Math.min(1, (s - distances[l]) / (distances[h] - distances[l] || 1)));
  point.x = a[0] + (b[0] - a[0]) * t;
  point.z = a[1] + (b[1] - a[1]) * t;
}

// Cell indexing needs one centreline sample, without the two extra
// samples and trigonometry for lane heading. Keep the corrected path
// on streets that divert traffic away from a kerb.
export function routeCentre(path: Path, distance: number, point: Point) {
  if (path.at !== Path.prototype.at) return path.at(distance);
  sample(path, distance, point);
  return point;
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
    // Each caller can keep its own result. Use that same object for the
    // two temporary heading samples before filling in the lane position.
    const point = { x: 0, z: 0, heading: 0 };
    sample(this, distance - 2.6, point);
    const backX = point.x,
      backZ = point.z;
    sample(this, distance + 2.6, point);
    point.heading = Math.atan2(direction * (point.x - backX), direction * (point.z - backZ));
    sample(this, distance, point);
    point.x -= side * Math.cos(point.heading);
    point.z += side * Math.sin(point.heading);
    return point;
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
