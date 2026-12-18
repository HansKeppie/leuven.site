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

it.each([0, 1, 2])('lets a returning customer change only row %i and approve the tray before paying', (row) => {
  const guest = chipOrders(() => (row + 0.2) / 3, true);
  const first = [...guest.ticket];
  guest.pay();
  expect(guest.served).toBe(false);
  first.forEach((v, i) => guest.add(i, v));
  guest.handOver();
  expect(guest.approved).toBe(true);
  guest.next();
  expect(guest.number).toBe(1);
  guest.add(0, (first[0] + 1) % 3);
  expect(guest.tray).toEqual(first);
  guest.pay();
  guest.pay();
  expect(guest.perfect).toBe(1);
  guest.next();
  expect(guest.number).toBe(2);
  expect(guest.approved).toBe(false);
  expect(guest.tray).toEqual(first);
  expect(guest.ticket.filter((v, i) => v !== first[i])).toEqual([guest.ticket[row]]);
  expect(guest.handOver()).toBe(['Snack', 'Fries', 'Sauce'][row]);
  guest.pay();
  expect(guest.served).toBe(false);
  expect(guest.tray).toEqual(first);
  guest.add(row, guest.ticket[row]);
  guest.handOver();
  expect(guest.approved).toBe(true);
  expect(guest.finished).toBe(false);
  guest.pay();
  expect(guest.finished).toBe(true);
  expect(guest.perfect).toBe(1);
});
