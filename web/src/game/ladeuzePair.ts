import { MathUtils } from 'three';
import type { Point, WalkGrid } from '../../../shared/game.ts';
import { centre, marketLocal, marketPoint, tunnel } from '../../../shared/kerstmarkt.ts';
import { Path } from './routes.ts';

const extent = 28;
const route = [-extent, extent].map((u) => marketPoint(u, 0));
export const acrossLadeuze = new Path(route.map((p) => [p.x, p.z]));

// Use the square's own axes. Both people have their own stride and
// heading but share progress along the line crossing in front of Totem.
export class LadeuzePair {
  u: number;
  direction: number;
  private shift = 0;
  private rest = 0;
  private speed = 1.29;
  private winter: boolean;
  constructor(viewer: Point, nav: Pick<WalkGrid, 'positionOpen'>) {
    this.winter = !nav.positionOpen(marketPoint(tunnel.u - tunnel.width / 2, tunnel.d));
    this.direction = marketLocal(viewer).u < -8 ? -1 : 1;
    this.u = -14 * this.direction;
  }
  positions(u = this.u, shift = this.shift) {
    // One walker eases ahead as the other falls in behind. The arcs
    // retain arm room even halfway between abreast and single file.
    const fold = 1 - MathUtils.smoothstep(Math.abs(u), 2.1, 6.6);
    // During the market the two firs occupy the ends of the crossing.
    const curve = this.winter ? 2.15 * MathUtils.smoothstep(Math.abs(u), 6.6, 10.6) : 0;
    return [-1, 1].map((side) => {
      const at = extent + u + side * this.direction * 0.64 * fold;
      const d = shift + curve + 1.98 - (side < 0 ? 1.12 * (1 - fold) : 0);
      return { at, side: this.direction * d, direction: this.direction };
    });
  }
  advance(
    dt: number,
    viewer: Point,
    riding: boolean,
    bell: boolean,
    traffic: Point[],
    open: (p: Point) => boolean,
    paused = false,
  ) {
    if (paused) return;
    if (this.rest > 0) {
      this.rest -= dt;
      return;
    }
    let offset = 0;
    const pass = (p: Point, reach: number, radius: number) => {
      const { u, d } = marketLocal(p);
      const along = Math.abs(u - this.u);
      // Move together towards the open side of the square. A rider
      // passing either way gets a continuous lane beside the Totem.
      if (along >= reach || d < 0.86 - radius || d > 1.98 + radius) return;
      offset = Math.max(offset, d + radius - 0.86);
      if (along < 1.5 && offset > this.shift + 0.14) paused = true;
    };
    pass(viewer, riding ? (bell ? 12 : 9) : 3.8, riding ? 1.18 : 0.82);
    for (const p of traffic) pass(p, 3.3, 0.79);
    const end = this.winter && this.direction > 0 ? tunnel.u - tunnel.width / 2 - 1.65 : 25;
    const available = (u: number, d: number) =>
      this.positions(u, d).every((s) => open(acrossLadeuze.at(s.at, s.side, s.direction)));
    // Ease around a parked bicycle as a pair. Probe through the turn
    // before returning to the preferred line on its far side.
    for (let i = 0; i < 6; i++) {
      if (
        [0, 0.6, 1.2, 1.8, 2.4].every((a) =>
          available(this.u + Math.min(a, end - this.direction * this.u) * this.direction, offset),
        )
      )
        break;
      offset += 0.46;
    }
    const shift = this.shift + MathUtils.clamp((offset - this.shift) * 5, -1.23, riding ? 2.45 : 1.55) * dt;
    const target = paused ? 0 : Math.min(1.29, Math.sqrt(Math.max(0, 3.2 * (end - this.direction * this.u))));
    this.speed = MathUtils.damp(this.speed, target, 8, dt);
    const u = this.u + this.direction * this.speed * dt;
    if (available(u, shift)) {
      this.u = u;
      this.shift = shift;
    } else if (available(u, this.shift)) this.u = u;
    else if (available(this.u, shift)) this.shift = shift;
    if (this.u * this.direction >= end - 0.01) {
      this.direction *= -1;
      this.rest = 0.63;
      this.speed = 0;
    }
  }
}

export const nearLadeuze = (p: Point) => Math.hypot(centre.x - p.x, centre.z - p.z);
