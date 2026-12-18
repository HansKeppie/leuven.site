import { comicPlan, comicShop } from '../../../shared/comics.ts';

export type ComicSpot = { u: number; d: number; height: number };
const series = ['Spoor 7', 'Orbiet', 'De Dijle', 'Zigzag', 'Boven', 'De Baai', 'Riet', 'Nachtbus'];
export const issueName = (id: number) => series[id % 8] + ' № ' + (1 + Math.floor(id / 8));

// In the fourth row of each rack, indices run left to right as seen
// from the aisle. Check these against the printed UVs in Besloten.glb.
function rack(side: number, centre: number, covers: number[], hint: string) {
  const lens = comicShop.at(1.788 * side, centre, (-side * Math.PI) / 2);
  return {
    side,
    centre,
    hint,
    lens,
    books: covers.map((id, i) => ({ id, x: side * 2.658, z: centre + (i - 1.5) * 0.248 * side })),
  };
}

export const comicRacks = [
  rack(-1, -3.137, [19, 31, 15, 30], 'From the till, take the right aisle to the yellow shelf by the window.'),
  rack(1, -4.713, [19, 17, 9, 3], 'From the till, take the left aisle to the yellow shelf between the tables.'),
];
const lists = [
  [0, 1],
  [1, 2],
  [0, 2],
  [1, 1],
];
export function nearRegister(p: ComicSpot) {
  return Math.abs(p.u + comicPlan.door + 0.34) < 1.17 && Math.abs(p.d + 7.61) < 0.66;
}
export function reachRack(p: ComicSpot) {
  const x = p.u + comicPlan.door;
  return comicRacks.find((r) => x * r.side > 1.02 && Math.abs(p.d - r.centre) < 0.81);
}
export class ReadingList {
  private cursor = 0;
  wanted?: { rack: (typeof comicRacks)[number]; id: number };
  held?: (typeof comicRacks)[number]['books'][number];

  begin() {
    const [aisle, slot] = lists[this.cursor];
    this.cursor = (this.cursor + 1) % lists.length;
    const rack = comicRacks[aisle];
    this.wanted = { rack, id: rack.books[slot].id };
    this.held = undefined;
  }
  action(p: ComicSpot) {
    if (!this.wanted) return nearRegister(p) ? 'The missing issue' : '';
    if (this.held) return nearRegister(p) ? 'Hand in the comic' : 'Back to the till';
    return reachRack(p) ? 'Browse the shelf' : 'Reading list';
  }
  take(p: ComicSpot, slot: number) {
    const book = reachRack(p)?.books[slot];
    if (!this.wanted || this.held || !book) return;
    if (book.id !== this.wanted.id) return book.id % 8 === this.wanted.id % 8 ? 'number' : 'title';
    this.held = book;
    return 'taken';
  }
  returnBook(p: ComicSpot) {
    if (!this.held || !nearRegister(p)) return false;
    this.clear();
    return true;
  }
  clear() {
    this.wanted = undefined;
    this.held = undefined;
  }
}
