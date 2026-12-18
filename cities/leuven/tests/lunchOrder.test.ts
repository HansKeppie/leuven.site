import { expect, it } from 'vitest';
import { buffet, cards, besideBuffet, LunchOrder } from '../../../web/src/game/lunchOrder.ts';
import { lunchPlan } from '../../../shared/lukemieke.ts';

it('offers a card at the counter and keeps the order of the four bowls in the model', () => {
  expect(buffet).toHaveLength(lunchPlan.dishes.length);
  for (const z of lunchPlan.dishes) expect(besideBuffet(z)).toBe(true);
  for (const d of [lunchPlan.arch, -1.62, 0.2, -11.2]) expect(besideBuffet(d)).toBe(false);
  expect([...lunchPlan.dishes].reverse()).toEqual([...lunchPlan.dishes].sort((a, b) => a - b));
});

it('matches every order in any sequence, including wrong, repeated and extra servings', () => {
  const game = new LunchOrder();
  for (const [i, card] of cards.entries()) {
    expect(new Set(card).size).toBe(3);
    const wrong = buffet.find((d) => !card.includes(d))!;
    for (const a of card)
      for (const b of card) {
        if (a === b) continue;
        const c = card.find((d) => d !== a && d !== b)!;
        game.choose(i);
        expect(game.take(a)).toBe('added');
        expect(game.take(wrong)).toBe('wrong');
        expect(game.take(a)).toBeUndefined();
        expect(game.take(b)).toBe('added');
        expect(game.take(c)).toBe('served');
        expect(game.take(wrong)).toBeUndefined();
        expect([...game.plate]).toEqual([a, b, c]);
      }
  }
});
it('discards a half-filled plate before another choice', () => {
  const game = new LunchOrder();
  game.choose(1);
  game.take(cards[1][1]);
  game.reset();
  expect(game.take(cards[1][2])).toBeUndefined();
  expect(game.plate.size).toBe(0);
  expect(game.card).toBeUndefined();
});
