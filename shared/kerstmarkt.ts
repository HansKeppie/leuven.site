import layout from './kerstmarkt.json' with { type: 'json' };
import type { Fixture, Point } from './game.ts';

// Looking from the upper end of Ladeuzeplein towards the library, +u is
// the Hooverplein side. The Totem and the row of benches are on u = 0.
export const { centre, wheel, tunnel, pyramid } = layout;
const { x, z, yaw } = centre;
const c = Math.cos(yaw),
  s = Math.sin(yaw);
export const marketPoint = (u: number, d: number, turn = 0) => ({
  x: x + u * c + d * s,
  z: z - u * s + d * c,
  yaw: yaw + turn,
});
export const marketLocal = (p: Point) => ({ u: (p.x - x) * c - (p.z - z) * s, d: (p.x - x) * s + (p.z - z) * c });
export function onSquare(p: Point) {
  const { u, d } = marketLocal(p);
  return Math.abs(u) < 34 && d > -58 && d < 32;
}
export const arrival = marketPoint(tunnel.u, 16.3);
export const boarding = marketPoint(wheel.u, wheel.d + 6.65);
export const gate = marketPoint(wheel.u, wheel.d + 4.62);
export const pitch = 0.225;
export const nearGate = (p: Point) => Math.hypot(p.x - gate.x, p.z - gate.z) < 4.4;
export const inLane = (p: Point) => {
  const { u, d } = marketLocal(p);
  return Math.abs(u - tunnel.u) < 3.15 && d > wheel.d + 4.62 && d < 21;
};
export const stalls: { u: number; d: number; turn: number; kind: number }[] = [];
function row(d: number, start: number, count: number, back: boolean, seed: number) {
  for (let i = 0; i < count; i++)
    stalls.push({ u: start + i * 4.82, d, turn: back ? Math.PI : 0, kind: (i + seed) % 6 });
}
row(18, -16, 6, true, 0);
row(9, -16, 6, false, 2);
row(-2, -16, 3, true, 4);
row(-2, 6, 2, true, 1);
row(-11, -25.64, 5, false, 3);
row(-21, -25.64, 5, true, 0);
row(-30, -25.64, 5, false, 4);
row(-42, -25.64, 5, true, 1);
row(-51, -25.64, 5, false, 5);
row(-51, 6, 6, false, 2);
row(-34, 18, 3, false, 5);
export const firs = [
  [10.8, 16, 0.91],
  [28, 14, 0.91],
  [28, 8, 1.34],
  [12.5, 7, 1.06],
  [28, -3, 0.96],
  [28, -11, 1.23],
  [12, -11, 0.86],
  [7, -13, 1.42],
  [3.6, -22, 0.82],
  [4, -33, 1.06],
  [19, -40, 1.05],
  [29.5, -43, 1.61],
  [5.1, -55, 0.92],
  [-3.4, -55, 1.1],
  [-28, -55, 1.23],
  [-29, -34, 0.82],
  [-15, -36, 1.92],
  [-5.3, -36, 1.12],
  [-20.6, 1, 1.53],
  [-22, 14, 0.96],
  [-23, -6, 0.88],
  [4.5, -7, 0.89],
  [11, 1, 1.27],
];
export function winterFixtures() {
  const fixtures: Fixture[] = [];
  function rect(u: number, d: number, w: number, l: number) {
    const r = 0.55,
      n = Math.ceil((w - r * 2) / 0.88),
      m = Math.ceil((l - r * 2) / 0.88);
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const a = marketPoint(u + (i / n - 0.5) * (w - r * 2), d + (j / m - 0.5) * (l - r * 2));
        fixtures.push({ parts: [], x: a.x, z: a.z, radius: r });
      }
  }
  rect(wheel.u, wheel.d, 22.4, 8.35);
  rect(wheel.u, wheel.d + 4.43, 3.8, 1.42);
  for (const { u, d } of stalls) rect(u, d, 4.52, 3.12);
  for (const [u, d, scale] of firs) fixtures.push({ parts: [], ...marketPoint(u, d), radius: scale * 0.83 });
  fixtures.push({ parts: [], ...marketPoint(pyramid.u, pyramid.d), radius: 3.64 });
  for (const side of [-1, 1])
    for (let i = 0; i <= 16; i++)
      fixtures.push({
        parts: [],
        ...marketPoint(tunnel.u + (side * tunnel.width) / 2, tunnel.d + tunnel.span * (i / 16 - 0.5)),
        radius: 0.235,
      });
  return fixtures;
}
// Envelope of the moving ride. The horizontal clearance accounts for the pilot's harness.
export function marketTop(p: Point) {
  const { u, d } = marketLocal(p);
  if (Math.abs(u) > 36 || d > 26 || d < -59) return -Infinity;
  const delta = Math.max(0, Math.abs(u - wheel.u) - 1.9);
  if (delta <= wheel.radius && Math.abs(d - wheel.d) < 5)
    return wheel.height + 1 + Math.sqrt(wheel.radius ** 2 - delta ** 2);
  if (Math.hypot(u - pyramid.u, d - pyramid.d) < 4.4) return 13;
  if (Math.abs(u - tunnel.u) < 3 && Math.abs(d - tunnel.d) < 6) return 6;
  for (const [a, b, size] of firs) if (Math.hypot(u - a, d - b) < size * 1.6) return size * 5.2;
  if (stalls.some((a) => Math.abs(u - a.u) < 2.78 && Math.abs(d - a.d) < 2.25)) return 5.18;
  return -Infinity;
}

export const step = (Math.PI * 2) / wheel.seats;
export const angularSpeed = (2 * Math.PI) / 40;
// A start or stop takes one interval between successive cabins at full speed.
// Each pivot accelerates along the rim as well as towards the hub.
const driveRate = angularSpeed ** 2 / step;
const turn = Math.PI * 2;
export class WheelMotion {
  angle = 0;
  speed = 0;
  readonly cabins = Array.from({ length: wheel.seats }, (_, i) => ({
    u: wheel.u + wheel.radius * Math.sin(i * step),
    y: wheel.height - wheel.radius * Math.cos(i * step),
    roll: 0,
    rate: 0,
  }));
  constructor(private readonly still = false) {}
  board() {
    // With reduced motion, line up the overlook even after a partial turn.
    if (this.still) {
      this.angle = (Math.round(this.angle / step) * step) % turn;
      this.speed = 0;
      this.update(0, false);
    }
    const i = (wheel.seats - Math.round(this.angle / step) + (this.still ? wheel.seats / 2 : 0)) % wheel.seats;
    // The rider steps in on one side. Only this suspension feels the load.
    if (!this.still) this.cabins[i].rate = Math.min(0.14, this.cabins[i].rate + 0.095);
    return i;
  }
  update(dt: number, running: boolean) {
    const target = running ? angularSpeed : 0;
    if (this.still) this.speed = target;
    const steps = Math.max(1, Math.ceil(dt * 120));
    const h = dt / steps;
    for (let k = 0; k < steps; k++) {
      const delta = Math.min(driveRate * h, Math.max(-driveRate * h, target - this.speed));
      const accel = h > 0 ? delta / h : 0;
      this.angle = (this.angle + (this.speed + delta * 0.5) * h) % turn;
      this.speed += delta;
      for (let i = 0; i < this.cabins.length; i++) {
        const tub = this.cabins[i];
        const a = this.angle + i * step;
        const x = wheel.radius * Math.sin(a);
        const down = wheel.radius * Math.cos(a);
        tub.u = wheel.u + x;
        tub.y = wheel.height - down;
        if (this.still) continue;
        // Project apparent gravity onto the pendulum tangent. A damper
        // at the hinge lets it swing back through vertical before settling.
        const lateral = x * this.speed ** 2 - down * accel;
        const vertical = 9.81 + down * this.speed ** 2 + x * accel;
        const torque = lateral * Math.cos(tub.roll) - vertical * Math.sin(tub.roll);
        tub.rate += (torque / 1.7 - 1.68 * tub.rate) * h;
        tub.roll += tub.rate * h;
      }
    }
  }
}

// Short paths between the backs of stalls are kept clear for visitors.
// The two groups in the tunnel pass on opposite sides of its centreline.
export const winterWalks: [number, number][][] = [
  [
    [18.91, 13.43],
    [18.91, -8.6],
    [18.4, -12],
    [16.4, -13.2],
    [15.1, -11.4],
    [15.17, 10.72],
    [13, 13.32],
    [-17.42, 13.32],
    [-19.8, 11.76],
    [-20.2, 6.53],
    [-18, 4.78],
    [12.4, 4.78],
    [14.5, 6.14],
    [14.6, 13.68],
    [16.1, 15],
    [18.25, 14.78],
    [18.91, 13.43],
  ],
  [
    [21.1, -9],
    [21.1, 12],
    [22.36, 16.3],
    [24.3, 17.4],
    [25.6, 15.7],
    [25.4, -11.9],
    [24.3, -13.8],
    [22, -13.2],
    [21.1, -9],
  ],
  [
    [-27.9, -25.5],
    [-5.66, -25.5],
    [-3.4, -23.32],
    [-3.4, -17.85],
    [-5.8, -15.88],
    [-28, -15.88],
    [-30.2, -17.76],
    [-30.2, -23.7],
    [-27.9, -25.5],
  ],
  [
    [5.2, -46.48],
    [27.5, -46.48],
    [31.68, -46.23],
    [32, -44.6],
    [31.8, -33],
    [29, -30.33],
    [8.17, -30.28],
    [5.16, -28.76],
    [1.95, -30.51],
    [1.97, -44.12],
    [5.2, -46.48],
  ],
].map((loop) =>
  loop.map(([u, d]) => {
    const p = marketPoint(u, d);
    return [p.x, p.z];
  }),
);
