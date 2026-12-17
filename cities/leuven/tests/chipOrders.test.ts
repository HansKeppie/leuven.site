import { expect, it } from 'vitest';
import { chipOrders } from '../../../web/src/game/chipOrders.ts';

it('requires all three choices, allows a single correction and counts only the first handover', () => {
  const queue = chipOrders(() => 0);
  queue.add(0, 0);
  queue.add(1, 0);
  queue.add(2, 7);
  queue.next();
  queue.handOver();
  expect(queue.served).toBe(false);
  expect(queue.number).toBe(1);
  queue.add(2, 2);
  expect(queue.handOver()).toBe('Sauce');
  queue.add(2, 0);
  queue.handOver();
  expect(queue.served).toBe(true);
  expect(queue.perfect).toBe(0);
  queue.add(1, 2);
  expect(queue.tray).toEqual(queue.ticket);
  queue.next();
  expect(queue.tray).toEqual([-1, -1, -1]);
  expect(queue.number).toBe(2);
});

it.each([0, 0.45, 0.75, 0.999])('gives each customer a different snack and stops at three (seed %f)', (seed) => {
  const queue = chipOrders(() => seed),
    snacks = new Set();
  for (let n = 1; n <= 3; n++) {
    expect(queue.number).toBe(n);
    snacks.add(queue.ticket[0]);
    queue.ticket.forEach((v, k) => queue.add(k, v));
    queue.handOver();
    queue.handOver();
    expect(queue.perfect).toBe(n);
    expect(queue.finished).toBe(n === 3);
    queue.next();
  }
  expect(queue.finished).toBe(true);
  expect(snacks.size).toBe(3);
  const retry = chipOrders();
  expect(retry.number).toBe(1);
  expect(retry.perfect).toBe(0);
  expect(retry.ready).toBe(false);
});
