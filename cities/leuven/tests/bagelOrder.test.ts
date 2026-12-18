import { expect, it } from 'vitest';
import { bagelBar } from '../../../shared/nosh.ts';
import { BagelOrder, stationAt } from '../../../web/src/game/bagelOrder.ts';

it('takes the order from either side of the glass booth and builds only behind it', () => {
  const visit = (x: number, d: number) => stationAt(bagelBar.local(bagelBar.at(x, d)));
  for (const x of [-1.96, 2]) {
    expect(visit(x, -5.13)).toBe('booth');
    expect(visit(x, -8.92)).toBeUndefined();
    expect(visit(x, -11.3)).toBe('counter');
  }
  expect(visit(0, -1.84)).toBeUndefined();
  expect(visit(-3.71, -6.42)).toBeUndefined();
});
it('keeps the first bagel open during a correction, then changes a different layer on a fresh order', () => {
  const game = new BagelOrder();
  game.pick(0);
  game.wrap();
  expect(game.stage).toBe('booth');
  game.take();
  for (let n = 0; n < 6; n++) {
    const order = game.request;
    expect(game.pieces).toEqual([]);
    game.pick(1 - order[0]);
    expect(game.wrong).toBe(true);
    expect(game.pieces).toEqual([]);
    game.pick(order[0]);
    expect(game.pieces).toContain(n % 2 ? 'Poppy' : 'Sesame');
    game.pick(1 - order[1]);
    expect(game.wrong).toBe(true);
    expect(game.stage).toBe('spread');
    game.pick(order[1]);
    game.pick(order[2]);
    const before = game.pieces;
    expect(before).toHaveLength(4);
    expect(game.stage).toBe('change');
    expect(game.row).toBe(n % 2 ? 1 : 2);
    expect(order.filter((v, i) => v !== game.request[i])).toHaveLength(1);
    game.next();
    game.wrap();
    game.pick(-1);
    game.pick(2);
    expect(game.stage).toBe('change');
    game.pick(order[game.row]);
    expect(game.wrong).toBe(true);
    expect(game.pieces).toEqual(before);
    game.pick(game.request[game.row]);
    expect(game.wrong).toBe(false);
    expect(game.pieces.filter((v, i) => before[i] !== v)).toHaveLength(1);
    expect(game.stage).toBe('wrap');
    game.wrap();
    expect(game.pieces).toEqual(['Board', 'Wrapped']);
    game.next();
    expect(game.ticket).toBe(n + 1);
    expect(game.stack).toEqual([-1, -1, -1]);
  }
});
