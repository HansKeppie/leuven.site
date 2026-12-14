import { ground, localPitch, penaltySpot, pitchWalk, tunnel } from '../../../shared/denDreef.ts';
import { moveRunner, type Explorer, type GameInput } from '../../../shared/game.ts';

export const ballRadius = 0.11;
const post = 0.06,
  half = 3.66,
  bar = 2.44,
  line = 52.5,
  drag = 0.213;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const ease = (t: number) => {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
};
export type Result = 'Goal' | 'Saved' | 'Post' | 'Crossbar' | 'Wide' | 'Over';
export type Sound = 'kick' | 'goal' | 'save' | 'post' | 'bounce';
const ballAt = (u: number, d: number) => ({ u, d, y: ballRadius, vu: 0, vd: 0, vy: 0, spin: 0 });
type Ball = ReturnType<typeof ballAt>;
export const keeperLine = 51.76,
  windup = 0.288,
  kickDuration = 0.66;
export const scoreKey = 'leuven.denDreef';

export class Football {
  active = false;
  challenge = false;
  attempts = 0;
  goals = 0;
  best = 0;
  elapsed = 0;
  ball = ballAt(0, 0);
  possession = false;
  moving = false;
  result: Result | undefined;
  net: { age: number; d: number; y: number; side: number } | undefined;
  target = { d: 0, y: 1.04 };
  private dribble = 0;
  private lateral = 0;
  private reach = 0;
  private eta = 0.45;
  private intercept = 0;
  private height = 1;
  strikeYaw = 0;
  private pickup = ballAt(0, 0);
  private launch = ballAt(0, 0);
  private checked = false;
  private diving = false;
  private seed = 0;
  constructor(
    private sound: (cue: Sound) => void = () => {},
    private record: (goals: number) => void = () => {},
  ) {}

  start(p: Explorer, challenge: boolean) {
    const onField = this.active && this.challenge && !challenge;
    this.active = true;
    this.challenge = challenge;
    this.attempts = this.goals = 0;
    Object.assign(p, challenge || onField ? penaltySpot : tunnel, {
      velocity: 0,
      riding: false,
      pitch: challenge ? -0.075 : -0.089,
    });
    this.reset(p);
  }
  leave() {
    this.active = false;
    this.challenge = false;
    this.moving = false;
    this.net = undefined;
    this.result = undefined;
  }
  private reset(p: Explorer) {
    this.net = undefined;
    this.result = undefined;
    this.elapsed = 0;
    this.moving = false;
    this.diving = false;
    this.checked = false;
    this.possession = true;
    this.reach = 0;
    this.target = { d: 0, y: 1.04 };
    if (this.challenge) {
      Object.assign(p, penaltySpot, { pitch: -0.075 });
      this.ball = ballAt(41.5, 0);
    } else this.carry(p, 0);
  }
  get complete() {
    return this.challenge && this.attempts >= 5 && !this.moving;
  }
  get busy() {
    return this.active && this.moving && (this.challenge || this.elapsed < 0.65);
  }
  get label() {
    if (this.busy) return this.result || 'In play';
    if (this.complete) return 'Play again (E)';
    if (!this.possession && !this.challenge) return 'Call ball (E)';
    return 'Kick (E)';
  }
  get status() {
    const tally = this.goals + ' / ' + (this.challenge ? 5 : this.attempts) + ' goals';
    if (this.complete) return tally + ' · Best ' + this.best + ' / 5';
    if (this.result) return this.result + ' · ' + tally;
    if (this.challenge)
      return 'Penalty ' + Math.min(5, this.attempts + (this.moving ? 0 : 1)) + ' / 5 · ' + this.goals + ' scored';
    return this.attempts ? 'Free play · ' + tally : 'Free play · Dribble and kick';
  }
  // Screen right is local +d when looking towards the goalkeeper.
  private aim(p: Explorer) {
    const yaw = penaltySpot.yaw + clamp(p.yaw - penaltySpot.yaw, -0.425, 0.425);
    const pitch = clamp(p.pitch, -0.242, 0.225);
    p.yaw = yaw;
    p.pitch = pitch;
    this.target.d = (penaltySpot.yaw - yaw) * 10;
    this.target.y = 1.04 + (pitch + 0.075) * 6.82;
  }
  private carry(p: Explorer, speed: number, b = this.ball) {
    const { u, d } = localPitch(p);
    const yaw = p.yaw - ground.yaw;
    const reach = 0.68 + Math.min(0.235, speed * 0.032) * (1 + 0.57 * Math.sin(this.dribble));
    b.u = u - Math.sin(yaw) * reach + Math.cos(yaw) * 0.143;
    b.d = d - Math.cos(yaw) * reach - Math.sin(yaw) * 0.143;
    // Keep a dribbled ball in front of the goal line. Only a kick can score.
    if (Math.abs(u) < line && Math.abs(b.d) < half + ballRadius)
      b.u = clamp(b.u, -line + ballRadius, line - ballRadius);
    b.y = ballRadius + 0.016 * Math.max(0, Math.sin(this.dribble)) * Math.min(1, speed);
    b.vu = b.vd = b.vy = b.spin = 0;
  }
  kick(p: Explorer) {
    if (!this.active) return;
    if (this.complete) {
      this.start(p, true);
      return;
    }
    if (this.busy) return;
    if (!this.possession) {
      this.reset(p);
      return;
    }
    const b = this.ball;
    if (!this.challenge && localPitch(p).d > 35.61) {
      p.yaw = ground.yaw;
      this.carry(p, 0);
    }
    this.strikeYaw = p.yaw;
    const yaw = p.yaw - ground.yaw;
    const t = 0.469;
    const forward = (1 - Math.exp(-drag * t)) / drag;
    const spin = this.challenge ? -2.8 * Math.sin(2.8 * (penaltySpot.yaw - p.yaw)) : 0;
    const speed = 22.65,
      angle = clamp(p.pitch + 0.258, 0.067, 0.803);
    const launch = (this.launch = { ...b });
    if (this.challenge) {
      this.aim(p);
      launch.vu = (line + ballRadius - b.u) / forward;
      launch.spin = spin;
      launch.vd = (this.target.d - (spin * (t - forward)) / drag) / forward;
      launch.vy = (this.target.y - ballRadius + 4.905 * t * t) / t;
    } else {
      // Let a rolling ball settle within striking distance during the
      // backswing. Use this same position to predict the keeper's reach.
      Object.assign(this.pickup, b);
      this.carry(p, 0, launch);
      launch.vu = -speed * Math.cos(angle) * Math.sin(yaw);
      launch.vd = -speed * Math.cos(angle) * Math.cos(yaw);
      launch.vy = speed * Math.sin(angle);
    }
    this.lateral = this.keeper.d;
    const until = launch.vu > 0 ? (keeperLine - launch.u) / launch.vu : Infinity;
    this.diving = until > 0 && until < 2.61;
    if (this.diving) {
      this.eta = -Math.log(1 - drag * until) / drag;
      const intercept = launch.d + launch.vd * until + (spin * (this.eta - until)) / drag;
      this.intercept = intercept;
      this.height = Math.max(ballRadius, launch.y + launch.vy * this.eta - 4.905 * this.eta ** 2);
      const prediction = [0, 0.47, -0.56, 0.171, -0.221, 0.758, -0.37][this.seed++ % 7];
      this.reach = clamp(intercept * 0.816 + prediction, -2.16, 2.16);
    }
    this.moving = true;
    this.possession = false;
    this.elapsed = 0;
    this.result = undefined;
    this.checked = false;
    this.net = undefined;
    this.attempts++;
  }
  get keeper() {
    const at = this.elapsed - windup - this.eta;
    const action = this.moving && this.diving;
    const push = action ? ease((at + 0.337) / 0.338) : 0;
    const dive = push * (1 - ease((at - 0.096) / 0.404));
    const start = this.challenge ? 0 : clamp(this.ball.d * 0.29, -2.44, 2.44);
    const from = action ? this.lateral : start;
    const delta = this.reach - from;
    const lean = clamp(delta * 0.55, -1.112, 1.112);
    // Gather the legs before shuffling back. The two feet alternate so
    // the planted one stays on the grass as the hips move over it.
    // Begin and end on half steps. Otherwise a 65 cm shuffle would
    // require spreading the legs by the entire stride on every step.
    const steps = Math.max(1, Math.ceil(Math.abs(delta) / 0.695));
    const phase = action ? clamp((at - 0.5) / 0.965, 0, 1) * (2 * steps + 1) : 0;
    const stride = Math.floor(phase),
      progress = ease(phase - stride);
    const travel = (n: number) => clamp(Math.ceil(n / 2) - 0.5, 0, steps);
    const near = travel(stride) + (travel(stride + 1) - travel(stride)) * progress;
    const far = Math.floor(stride / 2) + (stride % 2 ? progress : 0);
    const width = Math.abs(delta) / steps;
    const spring = clamp(Math.abs(lean) * 1.45, 0, 1);
    return {
      d: from + delta * (push - (0.5 * (near + far)) / steps),
      lean: lean * dive,
      dive,
      side: Math.sign(lean),
      spread: 0.5 * width * (near - far),
      step: (stride % 2 ? 1 : -1) * Math.sin(Math.PI * progress) * Math.min(1, width / 0.32),
      ballD: this.intercept,
      ballY: this.height,
      prepare: action ? ease((at + 0.54) / 0.2) * (1 - push) : 0,
      recover: action ? ease((at - 0.028) / 0.14) * (1 - ease((at - 0.37) / 0.29)) : 0,
      tuck: dive * spring,
      lift: 0.209 * Math.sin(dive * Math.PI) * spring * (at < 0 ? 1 : 0.42) - 0.31 * dive * Math.abs(lean),
    };
  }
  get kickPhase() {
    return this.moving ? clamp(this.elapsed / kickDuration, 0, 1) : 1;
  }
  private finish(value: Result, side = 1) {
    if (this.result) return;
    this.result = value;
    if (value === 'Goal') {
      this.goals++;
      this.net = { d: this.ball.d, y: this.ball.y, age: 0, side };
      this.sound('goal');
    } else if (value === 'Saved') this.sound('save');
    else if (value === 'Post' || value === 'Crossbar') this.sound('post');
    if (this.challenge && this.attempts === 5 && this.goals > this.best) {
      this.best = this.goals;
      this.record(this.best);
    }
  }
  private advance(b: Ball, dt: number) {
    const old = b.u,
      decay = Math.exp(-drag * dt),
      dist = (1 - decay) / drag;
    b.u += b.vu * dist;
    b.d += b.vd * dist + (b.spin * (dt - dist)) / drag;
    b.y += b.vy * dt - 4.905 * dt * dt;
    b.vy -= 9.81 * dt;
    b.vu *= decay;
    b.vd = b.vd * decay + b.spin * dist;
    if (b.y < ballRadius) {
      if (b.vy < -1.62) this.sound('bounce');
      b.vy = b.vy < -0.7 ? -b.vy * 0.547 : 0;
      b.y = ballRadius;
      b.spin = 0;
      const roll = b.vy === 0 ? Math.exp(-dt * 1.16) : 0.837;
      b.vu *= roll;
      b.vd *= roll;
    }
    if (!this.checked && old <= keeperLine && b.u > keeperLine) {
      this.checked = true;
      const { d, lean, lift } = this.keeper;
      const hand = d + Math.sin(lean) * 0.444;
      if (
        ((b.d - d) / 0.752) ** 2 + ((b.y - 1 - lift) / 1.16) ** 2 < 1 ||
        Math.hypot(b.d - hand, b.y - 1.19 - lift) < 0.68
      ) {
        b.vu *= -0.39;
        b.vd += Math.sign(b.d - d) * 3.54;
        b.vy = 2.66;
        this.finish('Saved');
      }
    }
    const side = Math.sign(b.u);
    const along = Math.abs(b.u) - line;
    if (!this.result && along > -0.2 && Math.abs(old) < line + ballRadius) {
      const depth = Math.abs(b.d);
      if (
        (b.y < bar + post && Math.hypot(along, depth - half) <= ballRadius + post) ||
        (depth < half + post && Math.hypot(along, b.y - bar) <= ballRadius + post)
      ) {
        b.vu *= -0.59;
        b.vd *= -0.383;
        this.finish(b.y > bar - 0.172 ? 'Crossbar' : 'Post');
      } else if (along >= ballRadius) {
        this.finish(depth >= half ? 'Wide' : b.y >= bar ? 'Over' : 'Goal', side);
      }
    }
    if (this.net) {
      if (along > 2.065) {
        b.u = side * (line + 2.065);
        b.vu *= -0.087;
        b.vy = Math.min(b.vy, 0.053);
        b.vd *= 0.37;
      }
      if (b.y > bar - 0.09) {
        b.vy *= -0.1;
        b.y = bar - 0.09;
      }
      if (Math.abs(b.d) > half - 0.116) {
        b.vd *= -0.18;
        b.d = Math.sign(b.d) * (half - 0.116);
      }
    }
    if (Math.abs(b.u) > 56.67 || Math.abs(b.d) > 35.23) {
      if (Math.abs(b.u) > 56.67) {
        b.u = Math.sign(b.u) * 56.67;
        b.vu *= -0.4;
      }
      if (Math.abs(b.d) > 35.23) {
        b.d = Math.sign(b.d) * 35.23;
        b.vd *= -0.4;
      }
      this.finish('Wide');
    }
  }
  step(p: Explorer, input: GameInput, dt: number) {
    if (!this.active) return;
    if (this.challenge) {
      if (!this.moving && !this.complete) {
        p.yaw -= input.strafe * dt * 0.729;
        p.pitch += input.forward * dt * 0.471;
        this.aim(p);
      }
    } else {
      const x = p.x,
        z = p.z;
      // Plant the support foot for the swing. Free look remains available.
      const plant = this.moving ? Math.max(0, 0.39 - this.elapsed) : 0;
      moveRunner({ move: pitchWalk }, p, input, Math.max(0, dt - plant));
      const travel = Math.hypot(p.x - x, p.z - z);
      this.dribble += travel * 2.7;
      if (!this.possession && (!this.moving || this.elapsed > 1.015)) {
        const { u, d } = localPitch(p);
        if (this.ball.y < 0.59 && Math.hypot(u - this.ball.u, d - this.ball.d) < 1.07) this.reset(p);
      }
      if (this.possession) this.carry(p, travel / Math.max(0.001, dt));
    }
    if (!this.moving) return;
    // At match speed the ball can cross a goalpost in a single frame.
    for (let left = dt; left > 0; ) {
      const h = Math.min(left, 1 / 240);
      left -= h;
      const before = this.elapsed;
      this.elapsed += h;
      if (this.net) this.net.age += h;
      if (this.elapsed <= windup) {
        if (!this.challenge) {
          const settle = ease(this.elapsed / windup);
          for (const axis of ['u', 'd', 'y'] as const)
            this.ball[axis] = this.pickup[axis] + settle * (this.launch[axis] - this.pickup[axis]);
        }
        continue;
      }
      if (before <= windup) {
        Object.assign(this.ball, this.launch);
        this.sound('kick');
      }
      this.advance(this.ball, Math.min(h, this.elapsed - windup));
    }
    if (this.elapsed >= (this.challenge ? 2.283 : 4.7)) {
      if (!this.result) this.finish('Wide');
      this.moving = false;
      if (this.challenge && this.attempts < 5) this.reset(p);
    }
  }
}
