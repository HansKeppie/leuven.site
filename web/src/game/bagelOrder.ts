import { noshPlan } from '../../../shared/nosh.ts';

// The prep camera never sees past the worktop. Leave the room on the
// street layer too, for the view behind the open ticket.
export const bagelLayer = 8;

export const ingredients = [
  ['Sesame', 'Poppy seed'],
  ['Cream cheese', 'Avocado'],
  ['Tomato', 'Cucumber'],
] as const;
const parts = [
  ['Sesame', 'Poppy'],
  ['Cheese', 'Avocado'],
  ['Tomato', 'Cucumber'],
] as const;
const tickets = [
  [0, 0, 1],
  [1, 1, 0],
  [0, 1, 0],
  [1, 0, 0],
];

export function stationAt(p: { u: number; d: number }) {
  const x = p.u + noshPlan.door + noshPlan.skew * p.d;
  if (p.d < noshPlan.counter + 2.25 && x >= -3.54 && x <= 2.77) return 'counter';
  if (Math.abs(x) < 2.57 && Math.abs(p.d - noshPlan.pay) < 1.76) return 'booth';
}

export class BagelOrder {
  ticket = 0;
  stage: 'booth' | 'bread' | 'spread' | 'topping' | 'change' | 'wrap' | 'served' = 'booth';
  readonly stack = [-1, -1, -1];
  wrong = false;

  get change() {
    return this.ticket % 2 === 0 ? 2 : 1;
  }
  get row() {
    switch (this.stage) {
      case 'bread':
        return 0;
      case 'spread':
        return 1;
      case 'topping':
        return 2;
      case 'change':
        return this.change;
      default:
        return -1;
    }
  }
  get request() {
    const target = [...tickets[this.ticket % tickets.length]];
    if (this.stage === 'change' || this.stage === 'wrap' || this.stage === 'served')
      target[this.change] = 1 - target[this.change];
    return target;
  }
  get pieces() {
    if (this.stage === 'booth' || this.stage === 'bread') return [];
    if (this.stage === 'served') return ['Board', 'Wrapped'];
    return this.layers;
  }
  get layers() {
    const names = ['Board'];
    this.stack.forEach((v, i) => {
      if (v >= 0) names.push(parts[i][v]);
    });
    return names;
  }
  take() {
    if (this.stage === 'booth') this.stage = 'bread';
  }
  pick(i: number) {
    const row = this.row;
    if (row < 0 || (i !== 0 && i !== 1)) return;
    this.wrong = this.request[row] !== i;
    // Leave the two rings on display until the right bread is picked.
    // Once sliced, show even a wrong filling so it can be replaced.
    if (this.stage !== 'bread' || !this.wrong) this.stack[row] = i;
    if (this.wrong) return;
    switch (this.stage) {
      case 'bread':
        this.stage = 'spread';
        break;
      case 'spread':
        this.stage = 'topping';
        break;
      case 'topping':
        this.stage = 'change';
        break;
      case 'change':
        this.stage = 'wrap';
        break;
    }
  }
  wrap() {
    if (this.stage === 'wrap') this.stage = 'served';
  }
  next() {
    if (this.stage !== 'served') return;
    this.ticket++;
    this.stack.fill(-1);
    this.stage = 'bread';
  }
}
