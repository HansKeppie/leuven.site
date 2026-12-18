import { coffeePlan } from '../../../shared/madmum.ts';

export function atMachine({ u, d }: { u: number; d: number }) {
  const x = u + coffeePlan.door - coffeePlan.machine;
  return Math.abs(x) < 1.17 && d < coffeePlan.counter + 2.01 && d > coffeePlan.counter;
}

// A fictional recipe for the game. Four seconds of pre-wetting,
// a two-second pressure ramp, then a steady flow. Integrating the
// ramp analytically keeps the scale identical on a slow phone.
export function yieldGrams(grind: number, seconds: number) {
  const wet = Math.max(0, seconds - 4);
  const rate = (36 / 23) * 1.16 ** (grind - 4);
  return rate * (wet < 2 ? wet * wet * 0.25 : wet - 1);
}

export class Espresso {
  grind = 6;
  stage: 'ready' | 'pour' | 'taste' = 'ready';
  practice = false;
  seconds = 0;
  get grams() {
    return Math.min(50, yieldGrams(this.grind, this.seconds));
  }
  // Score the numbers the player can read on the scale.
  get weight() {
    return Math.round(this.grams * 10) / 10;
  }
  get timer() {
    return Math.round(this.seconds * 10) / 10;
  }
  get result() {
    if (this.weight < 34) return 'short';
    if (this.timer < 26) return 'fast';
    if (this.timer > 30) return 'slow';
    return this.weight > 38 ? 'long' : 'balanced';
  }
  adjust(notches: number) {
    if (this.stage === 'ready') this.grind = Math.min(9, Math.max(1, this.grind + notches));
  }
  start(practice: boolean) {
    if (this.stage !== 'ready') return;
    this.practice = practice;
    this.stage = 'pour';
  }
  private pour(seconds: number) {
    const limit = 5 + 50 / yieldGrams(this.grind, 6);
    this.seconds = Math.min(this.seconds + seconds, limit, 44);
    if (this.seconds >= limit || this.seconds >= 44) this.stop();
  }
  advance(dt: number) {
    if (this.stage === 'pour' && !this.practice && dt > 0) this.pour(4 * dt);
  }
  step() {
    if (this.stage === 'pour' && this.practice) this.pour(4);
  }
  stop() {
    if (this.stage === 'pour') this.stage = 'taste';
  }
  reset() {
    this.stage = 'ready';
    this.seconds = 0;
    this.practice = false;
  }
}
