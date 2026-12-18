import { baraccaPlan } from '../../../shared/baracca.ts';

export const hearth = { x: -4.284, z: -3.82, travel: 0.27 };
export function atOven({ u, d }: { u: number; d: number }) {
  return Math.abs(u + baraccaPlan.door - hearth.x) < 1.15 && d < -1.65;
}

type Stage = 'choose' | 'slide' | 'bake' | 'turn' | 'pull' | 'serve';
type Crust = 'Pale' | 'Golden' | 'Scorched';
export function crust(heat: number): Crust {
  return heat < 3 ? 'Pale' : heat < 6 ? 'Golden' : 'Scorched';
}

// Follow the same two edges of the dough as the player turns it.
// A practice tap gives the far edge one unit of heat. In live play
// this takes 1.5 s. The near edge receives a little radiant heat.
export class Pizza {
  stage: Stage = 'choose';
  practice = false;
  readonly heat = [0, 0];
  private face = 0;
  private elapsed = 0;
  angle = 0;
  slide = 0;

  get far() {
    return this.heat[this.face];
  }
  get near() {
    return this.heat[1 - this.face];
  }
  get result() {
    if (Math.max(this.far, this.near) >= 6) return 'Scorched';
    return Math.min(this.far, this.near) >= 3 ? 'Golden' : 'Pale';
  }
  reset() {
    this.stage = 'choose';
    this.practice = false;
    this.face = this.heat[0] = this.heat[1] = this.elapsed = this.angle = this.slide = 0;
  }
  start(practice: boolean) {
    if (this.stage !== 'choose') return;
    this.practice = practice;
    this.stage = 'slide';
  }
  turn() {
    if (this.stage === 'bake') this.stage = 'turn';
  }
  pull() {
    if (this.stage === 'bake') this.stage = 'pull';
  }
  addHeat() {
    if (this.stage === 'bake' && this.practice) this.warm(1);
  }
  private warm(amount: number) {
    this.heat[this.face] = Math.min(7, this.far + amount);
    this.heat[1 - this.face] = Math.min(7, this.near + amount * 0.12);
  }
  advance(dt: number, reduced: boolean) {
    if (this.stage === 'choose' || this.stage === 'serve') return;
    if (this.stage !== 'bake') {
      const duration = this.stage === 'turn' ? 0.56 : 0.47;
      this.elapsed += dt;
      const t = reduced ? 1 : Math.min(1, this.elapsed / duration);
      const u = t * t * (3 - 2 * t);
      if (this.stage === 'turn') this.angle = (this.face + u) * Math.PI;
      else this.slide = (this.stage === 'slide' ? u : 1 - u) * hearth.travel;
      if (t < 1) return;
      if (this.stage === 'turn') {
        this.face = 1 - this.face;
        this.angle = this.face * Math.PI;
      }
      dt = reduced ? 0 : this.elapsed - duration;
      this.elapsed = 0;
      this.stage = this.stage === 'pull' ? 'serve' : 'bake';
    }
    if (!this.practice && this.stage === 'bake') this.warm(dt / 1.5);
  }
}
