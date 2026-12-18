import { MathUtils } from 'three';
import { clearPath, type RoamDrop, type WalkGrid } from '../../../shared/game.ts';
import { noor } from './friesDelivery.ts';
import type { Greeting } from './greeting.ts';

const { smoothstep } = MathUtils;

// Give the courier time to notice Noor before the approach turns into
// a handoff. No input here affects the heat, destination or result.
export class WaveBack {
  private seen = 0;
  private since = -1;
  private readonly pose: Greeting = { kind: 'greeting', reply: true, look: 0, wave: 0, sweep: 0, reach: 0 };
  offered = false;
  guide = 0;
  get acknowledged() {
    return this.since >= 0 && this.since < 2.8;
  }
  get hand() {
    return this.pose.wave > 0.005 ? this.pose : undefined;
  }
  answer() {
    if (!this.offered) return false;
    this.since = 0;
    this.offered = false;
    return true;
  }
  update(nav: Pick<WalkGrid, 'positionOpen'>, p: RoamDrop, dt: number, reduced: boolean) {
    const dx = p.x - noor.x,
      dz = p.z - noor.z;
    const distance = Math.hypot(dx, dz);
    if (this.since < 0) {
      const inSight =
        distance > 4.5 && distance < 12.5 && dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw) > 0.76 * distance;
      const visible = inSight && (this.seen < 4.2 || reduced) && clearPath(nav, p, noor);
      if (this.seen || visible) this.seen += dt;
      this.offered = visible && (this.seen < 4.2 || reduced);
      return;
    }
    const t = (this.since += dt);
    const space = reduced ? 0 : smoothstep(distance, 2.4, 4.4);
    this.pose.wave = (smoothstep(t, 0, 0.24) - smoothstep(t, 0.88, 1.22)) * space;
    this.pose.sweep = 0.091 * Math.sin((t - 0.21) * 12.6);
    this.guide = (smoothstep(t, 0.4, 1.03) - smoothstep(t, 2.18, 2.72)) * space;
  }
}
