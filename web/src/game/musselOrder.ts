import { valckPlan } from '../../../shared/valck.ts';

export const settings = ['One red rose', 'Two yellow tulips', 'Three white blooms', 'Four violet flowers'];
export type ServicePoint = number | 'bar' | undefined;
export type Side = 'Bread' | 'Lemon';

export function servicePoint({ u, d }: { u: number; d: number }): ServicePoint {
  const x = u + valckPlan.door + d * valckPlan.skew;
  if (d < valckPlan.counter + 1.64 && Math.abs(x) < 1.28) return 'bar';
  const table = valckPlan.tables.findIndex((z) => Math.abs(z - d) < 0.65);
  return x > -0.75 && table >= 0 ? table : undefined;
}

export class MusselOrder {
  table?: number;
  phase: 'order' | 'kitchen' | 'carry' | 'served' | 'side' | 'finished' = 'order';
  holding?: Side;

  // Alternate requests along the bench. Keep the original table until
  // the player chooses a fresh order, even after an exchange at the bar.
  get request(): Side | undefined {
    if (this.table !== undefined) return this.table % 2 ? 'Lemon' : 'Bread';
  }
  get delivered() {
    return this.phase === 'served' || this.phase === 'side' || this.phase === 'finished';
  }
  extra() {
    if (this.phase !== 'served') return false;
    this.phase = 'side';
    return true;
  }
  skip() {
    if (this.phase !== 'side') return false;
    this.holding = undefined;
    this.phase = 'finished';
    return true;
  }
  action(at: ServicePoint) {
    if (this.phase === 'order' && typeof at === 'number') return 'Take the order';
    if (this.phase === 'kitchen' && at === 'bar') return 'Pick up the pot';
    if (this.phase === 'carry' && typeof at === 'number') return 'Serve this table';
    if (this.phase === 'side') {
      if (at === 'bar') return 'Bread';
      if (this.holding && typeof at === 'number') return 'Serve the side';
    }
    if (this.phase === 'served' || this.phase === 'finished') return 'Another order';
  }

  confirm(at: ServicePoint, side: Side = 'Bread') {
    if (!this.action(at)) return false;
    switch (this.phase) {
      case 'order':
        this.table = at as number;
        this.phase = 'kitchen';
        break;
      case 'kitchen':
        this.phase = 'carry';
        break;
      case 'carry':
        if (at !== this.table) return false;
        this.phase = 'served';
        break;
      case 'side':
        if (at === 'bar') this.holding = side;
        else {
          if (at !== this.table || this.holding !== this.request) return false;
          this.phase = 'finished';
        }
        break;
      case 'served':
      case 'finished':
        this.table = undefined;
        this.holding = undefined;
        this.phase = 'order';
        break;
    }
    return true;
  }
}
