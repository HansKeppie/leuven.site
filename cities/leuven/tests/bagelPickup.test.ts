import { expect, it } from 'vitest';
import { BagelPickup, parcel } from '../../../web/src/game/bagelPickup.ts';

it('keeps both bagels until the shape and the ticket agree', () => {
  const batch = new BagelPickup(1);
  expect(batch.claim).toEqual({ ticket: 1, number: '02', shape: 'Diamond', symbol: '◆' });
  batch.give(0);
  expect(batch.wrong).toBe(true);
  expect(batch.parcels).toEqual([parcel(0), parcel(1)]);
  batch.give(1);
  expect(batch.wrong).toBe(false);
  expect(batch.parcels).toEqual([parcel(0)]);
  batch.give(1);
  expect(batch.claim).toEqual(parcel(0));
  batch.give(0);
  expect(batch.parcels).toEqual([]);
  expect(batch.claim).toBeUndefined();
});
it('changes the pickup order and rejects stale claims when the roll repeats', () => {
  const orders = new BagelPickup(3);
  expect(orders.claim).toEqual(parcel(2));
  expect(orders.parcels[0].shape).not.toBe(orders.parcels[1].shape);
  expect(parcel(102).number).toBe(parcel(2).number);
  orders.give(102);
  expect(orders.parcels).toHaveLength(2);
  orders.give(2);
  expect(orders.claim).toEqual(parcel(3));
});
