import type { Point } from '../../../shared/game.ts';
import { shopPoint } from '../../../shared/pepas.ts';

export const diners = [
  { name: 'Lou', symbol: '●', shape: 'Circle', table: -0.95, colour: '#da4627' },
  { name: 'Kit', symbol: '▲', shape: 'Triangle', table: -2.39, colour: '#007963' },
];

// Keep the gap between the tables neutral and the diagonal door clear.
export function benchPlace(p: Point) {
  for (const [index, diner] of diners.entries()) {
    const centre = shopPoint(2.054, diner.table);
    if (Math.abs(p.x - centre.x) < 0.61 && p.z > centre.z && p.z - centre.z < 1.09) return index;
  }
}

export class BenchOrders {
  readonly done = [false, false];
  side = 0;
  get finished() {
    return this.done.every(Boolean);
  }
  swap() {
    if (!this.done[1 - this.side]) this.side = 1 - this.side;
  }
  give(i: number) {
    if (this.done[i]) return 'already';
    if (this.side !== i) return 'wrong';
    this.done[i] = true;
    this.swap();
    return this.finished ? 'finished' : 'served';
  }
}
