import { bookshop, atCoffeeBar } from '../../../shared/barboek.ts';
import { barboek } from '../../../shared/fittedFronts.ts';

// All three shelves face the aisle running from the arch to the far wall.
// Put the camera on the public side, clear of the book tables behind it.
export const shelves = [
  { x: -3.04, z: -6.61, turn: Math.PI / 2, offset: 0.823, hint: 'Try the tall shelves beside the arch.' },
  { x: 1.41, z: -6.23, turn: Math.PI, offset: 0.478, hint: 'Try the low shelf opposite the chandelier.' },
  { x: 6.78, z: -6.23, turn: Math.PI, offset: 0.478, hint: 'Try the low shelf at the red end of the room.' },
].map(({ x, z, turn, offset, hint }) => {
  const eye = bookshop.at(x, z, turn);
  const arch = bookshop.point(0, -4.88);
  return {
    x,
    z,
    eye,
    hint,
    glance: Math.atan2(eye.x - arch.x, eye.z - arch.z),
    ribbon: { x: eye.x - Math.sin(eye.yaw) * offset, z: eye.z - Math.cos(eye.yaw) * offset },
  };
});
export type Aisle = { u: number; d: number; height: number };
export function shelfAt({ u, d }: Aisle) {
  const x = u + barboek.entrance;
  return shelves.findIndex((s, i) =>
    i === 0 ? x < -2.34 && Math.abs(d - s.z) < 1.07 : Math.abs(x - s.x) < 1.28 && d < -5.78 && d > -7.08,
  );
}

export class BookmarkSearch {
  active = false;
  carried = false;
  hint = false;
  index = 0;
  get shelf() {
    return shelves[this.index];
  }
  action(p: Aisle) {
    const till = atCoffeeBar(p.u, p.d);
    if (!this.active) return till ? 'Lost bookmark' : '';
    if (this.carried) return till ? 'Return bookmark' : 'Bring it back';
    return shelfAt(p) >= 0 ? 'Search shelf' : 'Bookmark clue';
  }
  use(p: Aisle) {
    const action = this.action(p);
    if (!action) return;
    if (!this.active) {
      this.active = true;
      return 'clue';
    }
    if (this.carried) {
      if (!atCoffeeBar(p.u, p.d)) return 'carry';
      this.index = (this.index + 1) % shelves.length;
      this.cancel();
      return 'thanks';
    }
    const here = shelfAt(p);
    if (here < 0) return 'clue';
    if (here !== this.index) return 'miss';
    this.carried = true;
    return 'found';
  }
  cancel() {
    this.active = this.carried = this.hint = false;
  }
}
