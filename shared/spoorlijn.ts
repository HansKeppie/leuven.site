import bed from './spoorbed.json' with { type: 'json' };
import survey from './spoorlijn.json' with { type: 'json' };
import type { Point } from './game.ts';

export const stops = [
  {
    name: 'Leuven',
    street: 'Martelarenplein',
    track: 1,
    x: 1085.8,
    z: -174.33,
    y: 30.36,
    yaw: -1.3258,
    side: 1,
    exit: { x: 1062.21, z: -170.765, yaw: 1.82 },
  },
  {
    name: 'Heverlee',
    street: 'Naamsesteenweg',
    track: 2,
    x: -385.87,
    z: 1943.52,
    y: 35.394,
    yaw: -3.007,
    side: -1,
    exit: { x: -372.724, z: 1910.364, yaw: -3.007 },
  },
];
export const stationDoor = { ...stops[0].exit, yaw: -1.3214 };
export const heverleeDoor = { ...stops[1].exit };
export function atStation(p: Point) {
  if (Math.hypot(p.x - 1063.54, p.z + 171.1) < 4.96) return 0;
  if (Math.hypot(p.x - heverleeDoor.x, p.z - heverleeDoor.z) < 9.28 || Math.hypot(p.x + 380, p.z - 1956) < 9) return 1;
  return -1;
}

export function railPoint(i: number, u: number, d: number) {
  const { x, z, yaw } = stops[i];
  return { x: x + u * Math.cos(yaw) + d * Math.sin(yaw), z: z - u * Math.sin(yaw) + d * Math.cos(yaw) };
}
export function localRail(i: number, p: Point) {
  const { x, z, yaw } = stops[i];
  return {
    u: (p.x - x) * Math.cos(yaw) - (p.z - z) * Math.sin(yaw),
    d: (p.x - x) * Math.sin(yaw) + (p.z - z) * Math.cos(yaw),
  };
}
// The southern platform crosses otherwise open cells on the city map.
export function platformFixtures() {
  return Array.from({ length: 51 }, (_, i) => ({
    ...railPoint(1, -39 + i * 1.76, -4.331),
    radius: 2.398,
    parts: [{ radius: 2.398, bottom: 0, top: 1.324 }],
  }));
}

export function aisleStep(u: number, yaw: number, forward: number, strafe: number, dt: number) {
  const step = Math.min(1, Math.max(-1, -Math.sin(yaw) * forward + Math.cos(yaw) * strafe));
  return Math.max(-11.29, Math.min(11.29, u + step * 1.654 * dt));
}
export function platformWalk(i: number, p: Point, dx: number, dz: number, rampOpen = false) {
  const { side } = stops[i];
  let { u, d } = localRail(i, p);
  d *= side;
  const goal = localRail(i, { x: p.x + dx, z: p.z + dz });
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.14)),
    du = (goal.u - u) / steps,
    dd = (goal.d * side - d) / steps;
  function open(x: number, w: number) {
    if (i===1 && rampOpen && x< -39.25) return x>= -43 && w>=3.22 && w<=5.44;
    if (w < 2.31 || w > (i === 0 ? 6.86 : 5.94)) return false;
    if (x < (i === 0 ? -79.63 : -39.25) || x > (i === 0 ? 69.18 : 18.5)) return false;
    if (
      i === 0 &&
      w > 5.016 &&
      (Math.abs(x - Math.round(x / 40) * 40) < 1.995 || Math.abs(x - 20 - 40 * Math.round((x - 20) / 40)) < 2.35)
    )
      return false;
    if (i === 1 && w > 4.65 && (Math.abs(x + 25) < 2.36 || Math.abs(x + 6) < 2.36)) return false;
    return true;
  }
  for (let k = 0; k < steps; k++) {
    if (open(u + du, d)) u += du;
    if (open(u, d + dd)) d += dd;
  }
  Object.assign(p, railPoint(i, u, d * side));
}

const length = [0];
for (let i = 1; i < survey.length; i++) {
  const [x, z] = survey[i],
    a = survey[i - 1];
  length.push(length[i - 1] + Math.hypot(x - a[0], z - a[1]));
}
function location(i: number) {
  const n = survey.findIndex(([x, z]) => x === stops[i].x && z === stops[i].z);
  if (n < 0) throw Error('Missing stop ' + stops[i].name);
  return length[n];
}
const start = location(0),
  end = location(1);
export const approach = 288;
export const journeyLength = end - start;
export const coachSpacing = 24.56;

// Cubic Hermite interpolation with unit tangent vectors keeps the train
// continuous through the long survey segments and the short turnouts.
const tangent = survey.map((_, i) => {
  const a = survey[Math.max(0, i - 1)],
    b = survey[Math.min(i + 1, survey.length - 1)];
  const n = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [(b[0] - a[0]) / n, (b[1] - a[1]) / n];
});
export function alignment(distance: number) {
  const pos = Math.max(0, Math.min(length[length.length - 1], distance + start));
  let i = 1;
  while (i < survey.length - 1 && length[i] < pos) i++;
  const span = length[i] - length[i - 1],
    t = (pos - length[i - 1]) / span;
  const w = t * t * (3 - 2 * t);
  function axis(k: number) {
    return (
      survey[i - 1][k] * (1 - w) +
      survey[i][k] * w +
      span * t * (1 - t) * ((1 - t) * tangent[i - 1][k] - t * tangent[i][k])
    );
  }
  return { x: axis(0), z: axis(1) };
}
export function railProfile(terrain: (x: number, z: number) => number) {
  const points: { x: number; y: number; z: number; yaw: number }[] = [];
  for (let m = -approach; m <= journeyLength + 535; m += 3) {
    const p = alignment(m),
      a = alignment(m - 1),
      b = alignment(m + 1);
    const yaw = Math.atan2(a.z - b.z, b.x - a.x);
    const surface = bed[Math.round(m / 6)];
    const y = Math.max(terrain(p.x, p.z), surface === undefined ? -Infinity : surface / 16);
    points.push({ ...p, y, yaw });
  }
  // Support the rail bed over gullies and ease into the level platforms.
  const beds = points.map(({ y }) => y);
  const slope = 0.104;
  for (let i = 1; i < beds.length; i++) beds[i] = Math.max(beds[i], beds[i - 1] - slope);
  for (let i = beds.length - 2; i >= 0; i--) beds[i] = Math.max(beds[i], beds[i + 1] - slope);
  const path = points.map((p, i) => {
    const m = i * 3 - approach;
    const dest = m > journeyLength * 0.5 ? 1 : 0;
    const diff = Math.abs(dest ? journeyLength - m : m);
    // Hold the entire consist level, including the axles beyond the
    // last doorway and the three-metre interpolation interval.
    const t = Math.max(0, Math.min(1, (diff - (dest ? 39 : 74)) / 32));
    let y = 0;
    for (let j = -5; j <= 5; j++) y += beds[Math.max(0, Math.min(points.length - 1, i + j))] / 11;
    const base = stops[dest].y;
    const top = base + (y + 0.464 - base) * t * t * (3 - 2 * t);
    // Road decks on Tiensesteenweg and Norbertijnerweg must clear the
    // overhead wires. Ease the grades into level sections under the spans.
    const underpass = (centre: number, level: number) => {
      const d = Math.max(0, Math.abs(m - centre) - 13);
      return level + (d < 32 ? (d * d) / 64 : d - 16) * 0.045;
    };
    const limit = Math.min(underpass(972, 27.87), underpass(1722, 32.06));
    const blend = Math.max(0, 0.756 - Math.abs(limit - top));
    return { ...p, top, y: Math.min(top, limit) - (blend * blend) / (4 * 0.756) };
  });
  function at(m: number) {
    const u = (m + approach) / 3,
      i = Math.floor(u),
      a = path[i],
      b = path[i + 1],
      t = u - i;
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      z: a.z + (b.z - a.z) * t,
      yaw: a.yaw + (b.yaw - a.yaw) * t,
    };
  }
  return { at, path };
}

export const doorDelay = 2.2;
export const cruise = 31;
const ramp = 18;
export const rideDuration = doorDelay + journeyLength / cruise + ramp;
export function motion(origin: number, time: number) {
  const direction = origin === 0 ? 1 : -1;
  const elapsed = Math.max(0, time - doorDelay),
    left = Math.max(0, rideDuration - time);
  const speed = cruise * Math.min(1, elapsed / ramp, left / ramp);
  const travelled =
    elapsed < ramp
      ? 0.5 * elapsed * speed
      : left < ramp
        ? journeyLength - 0.5 * left * speed
        : (elapsed - ramp * 0.5) * cruise;
  const doors = Math.max(0, Math.min(1, (doorDelay - 0.34 - time) / 1.28), Math.min(1, (time - rideDuration) / 1.28));
  return {
    metres: origin === 0 ? travelled : journeyLength - travelled,
    remaining: journeyLength - travelled,
    arrived: time >= rideDuration + 1.28,
    speed,
    doors,
    direction,
  };
}
