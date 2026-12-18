import { MathUtils } from 'three';
import type { RoamDrop } from '../../../shared/game.ts';

const { lerp, clamp, smoothstep } = MathUtils;
const duration = 0.19;
const anchor = () => ({ x: 0, z: 0, yaw: 0 });
const ankle = () => ({ ...anchor(), y: 0 });
const arc = (delta: number) => Math.atan2(Math.sin(delta), Math.cos(delta));

export type TurnSteps = { feet: (RoamDrop & { y: number })[]; weight: 1; yaw: number };

// Hold the ball of the supporting shoe still in world space. Only the
// unweighted foot can move to a new patch of pavement.
export class GreetingFeet {
  private last?: RoamDrop;
  private balls = [anchor(), anchor()];
  private targets = [anchor(), anchor()];
  private from = anchor();
  private swing = -1;
  private elapsed = 0;
  private frame: TurnSteps = { feet: [ankle(), ankle()], weight: 1, yaw: 0 };

  private advance(x: number, z: number, yaw: number, dt: number) {
    const s = Math.sin(yaw),
      c = Math.cos(yaw);
    let next = -1,
      largest = 0.045;
    for (let i = 0; i < 2; i++) {
      const side = i ? -0.138 : 0.134;
      const goal = this.targets[i],
        ball = this.balls[i];
      goal.x = x + side * c + 0.073 * s;
      goal.z = z - side * s + 0.073 * c;
      goal.yaw = yaw;
      if (!this.last) Object.assign(ball, goal);
      const error = Math.hypot(goal.x - ball.x, goal.z - ball.z);
      if (error > largest) {
        next = i;
        largest = error;
      }
    }
    if (this.swing === -1 && next !== -1) {
      this.swing = next;
      this.elapsed = 0;
      Object.assign(this.from, this.balls[next]);
    }
    this.elapsed += dt;
    for (let i = 0; i < 2; i++) {
      const ball = this.balls[i],
        goal = this.targets[i];
      if (i !== this.swing) {
        ball.yaw += clamp(arc(yaw - ball.yaw), -1.8 * dt, 1.8 * dt);
        continue;
      }
      const blend = smoothstep(this.elapsed, 0, duration);
      ball.x = lerp(this.from.x, goal.x, blend);
      ball.z = lerp(this.from.z, goal.z, blend);
      ball.yaw = this.from.yaw + arc(yaw - this.from.yaw) * blend;
      if (blend === 1) this.swing = -1;
    }
  }

  update(root: RoamDrop, dt: number, floor: (x: number, z: number) => number) {
    // Don't miss a whole footfall on a long frame.
    const prev = this.last ?? root;
    const steps = Math.max(1, Math.ceil(dt * 120 - 1e-8));
    for (let n = 1; n <= steps; n++) {
      const t = n / steps;
      this.advance(
        lerp(prev.x, root.x, t),
        lerp(prev.z, root.z, t),
        prev.yaw + arc(root.yaw - prev.yaw) * t,
        dt / steps,
      );
    }
    this.last ??= anchor();
    this.last.x = root.x;
    this.last.z = root.z;
    this.last.yaw = this.frame.yaw = root.yaw;
    for (let i = 0; i < 2; i++) {
      const ball = this.balls[i],
        foot = this.frame.feet[i];
      const s = Math.sin(ball.yaw),
        c = Math.cos(ball.yaw);
      // The court shoes on Noor's rig put the ball 110 mm ahead of
      // the ankle and 1 mm to its outside. Pivot about that point.
      const side = i ? -0.0011 : 0.0011;
      foot.x = ball.x - side * c - 0.11039 * s;
      foot.z = ball.z + side * s - 0.11039 * c;
      foot.yaw = ball.yaw;
      const lift = this.swing === i ? 0.055 * Math.sin((Math.PI * this.elapsed) / duration) ** 2 : 0;
      foot.y = floor(ball.x, ball.z) + lift;
    }
    return this.frame;
  }
}
