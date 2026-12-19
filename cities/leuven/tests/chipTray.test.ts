import { expect, it } from 'vitest';
import { chipOrders } from '../../../web/src/game/chipOrders.ts';
import { BenchOrders, benchPlace } from '../../../web/src/game/benchOrders.ts';
import { chipShop, shopPoint } from '../../../shared/pepas.ts';

it('packs two different snacks without reusing the regular’s tray', () => {
  const round = chipOrders(() => 0, 'pair');
  for (const i of [0, 1]) {
    expect(round.finished).toBe(false);
    expect(round.ticket[0]).toBe(i);
    expect(round.tray).toEqual([-1, -1, -1]);
    round.ticket.forEach((value, k) => round.add(k, value));
    round.handOver();
    expect(round.served).toBe(true);
    round.next();
  }
  expect(round.finished).toBe(true);
  expect(round.packed).toEqual([
    [0, 0, 0],
    [1, 0, 0],
  ]);
});

it.each([0, 1])('keeps both portions on a miss and serves table %i first', (first) => {
  const run = new BenchOrders();
  expect(run.give(1)).toBe('wrong');
  expect(run.done).toEqual([false, false]);
  if (first) run.swap();
  expect(run.give(first)).toBe('served');
  run.swap();
  expect(run.side).toBe(1 - first);
  expect(run.give(first)).toBe('already');
  expect(run.give(1 - first)).toBe('finished');
  expect(run.give(0)).toBe('already');
  expect(run.done).toEqual([true, true]);
});

it('leaves both table fronts reachable and gives the doorway no delivery target', () => {
  for (const [i, d] of [-0.95, -2.39].entries()) {
    const p = shopPoint(1.12, d);
    const { u, d: depth } = chipShop.local(p);
    expect(chipShop.access(u, depth)).toBe(true);
    expect(benchPlace(p)).toBe(i);
  }
  expect(benchPlace(chipShop.entry)).toBeUndefined();
  expect(benchPlace(chipShop.exit)).toBeUndefined();
  expect(benchPlace(shopPoint(1.25, -1.67))).toBeUndefined();
});
