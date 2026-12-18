import { valckPlan } from '../../../shared/valck.ts';

export const settings = ['One red rose', 'Two yellow tulips', 'Three white blooms', 'Four violet flowers'];
export type ServicePoint = number | 'bar' | undefined;

export function servicePoint({ u, d }: { u: number; d: number }): ServicePoint {
  const x = u + valckPlan.door + d * valckPlan.skew;
  if (d < valckPlan.counter + 1.64 && Math.abs(x) < 1.28) return 'bar';
  const table = valckPlan.tables.findIndex((z) => Math.abs(z - d) < 0.65);
  return x > -0.75 && table >= 0 ? table : undefined;
}

export class MusselOrder {
  table?: number;
  phase: 'order' | 'kitchen' | 'carry' | 'served' = 'order';

  action(at: ServicePoint) {
    if (this.phase === 'order' && typeof at === 'number') return 'Take the order';
    if (this.phase === 'kitchen' && at === 'bar') return 'Pick up the pot';
    if (this.phase === 'carry' && typeof at === 'number') return 'Serve this table';
    if (this.phase === 'served') return 'Another order';
  }

  confirm(at: ServicePoint) {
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
      case 'served':
        this.table = undefined;
        this.phase = 'order';
        break;
    }
    return true;
  }
}
