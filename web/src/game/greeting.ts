import type { MusselPot } from './musselPot.ts';
import type { ConeCarry } from './coneCarry.ts';
import type { TurnSteps } from './greetingFeet.ts';
import { MathUtils } from 'three';
import type { Point } from '../../../shared/game.ts';
import { deWerf } from '../../../shared/werf.ts';
import { noor } from './friesDelivery.ts';

const { smoothstep, clamp, lerp } = MathUtils;
const home = deWerf.point(2, 0.92);
const dryEnd = deWerf.point(-1.35, 1.12);
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export type Greeting = {
  kind: 'greeting';
  look: number;
  wave: number;
  feet?: TurnSteps;
  sweep: number;
  reach: number;
  reply?: boolean;
  carry?: ConeCarry;
  twoHands?: Pick<MusselPot, 'grip' | 'palm' | 'update'>;
  span?: number;
  guide?: number;
  direction?: number;
};

// Keep the delivery destination fixed. The last half metre is Noor's
// to walk, entirely under the canvas and well clear of the doorway.
export class GreetingMotion {
  x = home.x;
  z = home.z;
  yaw = home.yaw;
  speed = 0;
  step = 0;
  private gaze = home.yaw;
  private elapsed = 0;
  private noticed = false;
  private transfer = 0;
  get passed() {
    return smoothstep(this.transfer, 0, 0.54);
  }
  readonly pose: Greeting = { kind: 'greeting', look: 0, wave: 0, sweep: 0, reach: 0 };

  update(person: Point, dt: number, occupied: (p: Point) => boolean, received: boolean, reduced: boolean, guide = 0) {
    const distance = Math.hypot(person.x - noor.x, person.z - noor.z);
    const outside = deWerf.local(person).d > 0.42;
    if (!this.noticed && outside && distance < 13) {
      this.noticed = true;
      this.elapsed = 0;
    }
    if (!received && (distance > 16 || !outside)) this.noticed = false;
    const visitor = this.noticed || received ? Math.atan2(person.x - this.x, person.z - this.z) : home.yaw;
    // Look along the dry side of the canopy. Turn the shoulders just
    // enough to keep the gesture in front of the body.
    if (reduced || received || !this.noticed) guide = 0;
    const shelter = Math.atan2(dryEnd.x - this.x, dryEnd.z - this.z);
    const target = visitor + turn(shelter - visitor) * 0.49 * guide;
    // The head finds the player before the shoulders follow. Always
    // take the shorter arc when the heading crosses north.
    this.gaze += turn(target - this.gaze) * -Math.expm1(-12 * dt);
    this.yaw += clamp(turn(target - this.yaw) * -Math.expm1(-4.3 * dt), -3.1 * dt, 3.1 * dt);
    if (this.noticed) this.elapsed += dt;
    const advance = received || (this.noticed && distance < 5.6);
    const previous = this.step;
    if (advance && this.step < 1) {
      if (!occupied(noor)) this.step = Math.min(1, this.step + dt / 0.61);
    } else if (!advance && this.step > 0 && (!this.noticed || distance > 6.7) && !occupied(home)) {
      this.step = Math.max(0, this.step - dt / 0.81);
    }
    const s = smoothstep(this.step, 0, 1);
    const x = lerp(home.x, noor.x, s),
      z = lerp(home.z, noor.z, s);
    this.speed = dt ? Math.hypot(x - this.x, z - this.z) / dt : 0;
    if (previous > this.step) this.speed *= -1;
    this.x = x;
    this.z = z;
    const pose = this.pose;
    if (received) this.transfer += dt;
    const hello = smoothstep(this.elapsed, 0.12, 0.43) * (1 - smoothstep(this.elapsed, 1.18, 1.59));
    const wave = this.noticed && !reduced ? hello * (1 - smoothstep(s, 0.1, 0.76)) : 0;
    pose.wave += (wave - pose.wave) * -Math.expm1(-17 * dt);
    pose.sweep = 0.115 * Math.sin(10.3 * (this.elapsed - 0.48));
    pose.guide = guide;
    pose.direction = turn(shelter - this.yaw);
    pose.look = reduced ? 0 : clamp(turn(this.gaze - this.yaw) + pose.direction * guide * 0.61, -0.82, 0.82);
    // If someone stops in the way, accept from the original spot.
    // The player's time and score have already been recorded on arrival.
    const handoff = received ? smoothstep(this.transfer, 0.06, 0.5) : 0;
    const reach = advance ? smoothstep(s, 0.48, 1) * (1 - smoothstep(distance, 2.2, 4.7)) : 0;
    pose.reach += (Math.max(handoff, reach) - pose.reach) * -Math.expm1(-13 * dt);
    if (reduced && received) {
      this.transfer = 0.84;
      pose.reach = 1;
    }
    return received && (reduced || this.transfer >= 0.84);
  }
}
