import { expect, it } from 'vitest';
import { bookshop } from '../../../shared/barboek.ts';
import { BookmarkSearch, shelfAt, shelves } from '../../../web/src/game/bookmark.ts';
import { playableGrid } from './playableGrid.ts';

const place = (x: number, d: number) => ({ ...bookshop.local(bookshop.at(x, d)), height: 21 });
const till = place(2.766, -8.92);
it('reaches all three shelves from the till, checks the aisle side and returns the bookmark before rotating', () => {
  const nav = playableGrid();
  const search = new BookmarkSearch();
  const person = bookshop.at(2.766, -8.92);
  function go(q: typeof person) {
    bookshop.walk(nav, person, q.x - person.x, q.z - person.z);
    expect(Math.hypot(person.x - q.x, person.z - q.z)).toBeLessThan(0.001);
  }
  for (const [i, shelf] of shelves.entries()) {
    expect(search.use(place(0.52, -6.18))).toBeUndefined();
    expect(search.use(till)).toBe('clue');
    expect(search.index).toBe(i);
    const other = shelves[(i + 1) % 3];
    expect(search.use(place(other.x, other.z))).toBe('miss');
    expect(search.use(till)).toBe('clue');
    go(bookshop.at(0.51, -8.92));
    go(bookshop.at(0.51, -6.23));
    go(shelf.eye);
    const p = { ...bookshop.local(person), height: 21 };
    expect(shelfAt(p)).toBe(i);
    expect(search.use(p)).toBe('found');
    expect(search.use(p)).toBe('carry');
    expect(search.index).toBe(i);
    go(bookshop.at(0.51, -6.23));
    go(bookshop.at(0.51, -8.92));
    go(bookshop.at(2.766, -8.92));
    expect(search.use(till)).toBe('thanks');
    expect(search.active).toBe(false);
  }
  expect(search.index).toBe(0);
  expect(shelfAt(place(1.41, -4.28))).toBe(-1);
});
it('leaves the same clue available after cancelling a search or dropping a found bookmark', () => {
  const search = new BookmarkSearch();
  for (const pickedUp of [false, true]) {
    search.use(till);
    search.hint = true;
    if (pickedUp) search.use(place(search.shelf.x, search.shelf.z));
    search.cancel();
    expect([search.index, search.hint, search.active, search.carried]).toEqual([0, false, false, false]);
  }
});
