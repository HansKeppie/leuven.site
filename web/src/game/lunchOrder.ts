import { lunchPlan } from '../../../shared/lukemieke.ts';

// Left to right from the guest side of the counter.
export const buffet = ['Beetroot', 'Sweetcorn rice', 'Roast squash', 'Cucumber'] as const;
export type Dish = (typeof buffet)[number];
export const cards: readonly (readonly Dish[])[] = [
  ['Roast squash', 'Cucumber', 'Beetroot'],
  ['Beetroot', 'Roast squash', 'Sweetcorn rice'],
  ['Sweetcorn rice', 'Beetroot', 'Cucumber'],
  ['Cucumber', 'Sweetcorn rice', 'Roast squash'],
];

export function besideBuffet(d: number) {
  return d < lunchPlan.arch - 0.52 && d > -lunchPlan.depth + 0.47;
}

export class LunchOrder {
  readonly plate = new Set<Dish>();
  card?: readonly Dish[];
  get full() {
    return this.plate.size === 3;
  }
  choose(index: number) {
    if (!cards[index]) return;
    this.plate.clear();
    this.card = cards[index];
  }
  take(dish: Dish) {
    if (!this.card || this.full || this.plate.has(dish)) return;
    if (!this.card.includes(dish)) return 'wrong';
    this.plate.add(dish);
    return this.full ? 'served' : 'added';
  }
  reset() {
    this.card = undefined;
    this.plate.clear();
  }
}
