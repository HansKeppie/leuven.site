export type Call = { stop: string; arr: number; dep: number; at: number; pickup: boolean; live: boolean };
export type PathPoint = [x: number, z: number, metres: number];
export type Journey = {
  id: string;
  train: boolean;
  line: string;
  destination: string;
  path: PathPoint[];
  calls: Call[];
};
export const DEPARTURE_FRESHNESS_MS = 5 * 60_000;
export type StationDeparture = {
  time: number;
  line: string;
  destination: string;
  platform: string;
  estimated: boolean;
  // Only an estimate needs a fallback. The observation can be older than
  // Movements.at, which is the time the server assembled the response.
  scheduledTime?: number;
  updatedAt?: number;
};
export type Movements = { at: number; journeys: Journey[]; sources: string[]; station?:StationDeparture[] };

export function positionAt(path: PathPoint[], metres: number) {
  let lo = 0,
    hi = path.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (path[mid][2] < metres) lo = mid;
    else hi = mid;
  }
  const [x, z, start] = path[lo],
    [u, v, end] = path[hi];
  const f = (metres - start) / Math.max(0.001, end - start);
  return { x: x + f * (u - x), z: z + f * (v - z), yaw: Math.atan2(z - v, u - x) };
}

export function progress(calls: Call[], now: number) {
  if (!calls.length || now < calls[0].arr || now > calls[calls.length - 1].dep) return;
  for (let i = 0; i < calls.length; i++) {
    const c = calls[i];
    if (now > c.dep) continue;
    if (now >= c.arr || !i) return { metres: c.at, stop: c, waiting: true };
    const prev = calls[i - 1];
    const t = (now - prev.dep) / (c.arr - prev.dep);
    // Trapezoidal velocity with short ramps for braking and pulling away.
    const r = 0.18;
    const f = t < r ? (t * t) / (2 * r) : t > 1 - r ? 1 - r - (1 - t) ** 2 / (2 * r) : t - r / 2;
    return { metres: prev.at + ((c.at - prev.at) * f) / (1 - r), stop: c, waiting: false };
  }
}
