import { barboek, frontPoint } from './fittedFronts.ts';
import { publicRoom } from './publicRoom.ts';
import type { RoamDrop } from './game.ts';
import plan from './barboek.json' with { type: 'json' };

// Reference the street arch so existing links still start on the same
// pavement. The second, narrower opening is at the far end of the passage.
export const bookDoor = { ...frontPoint(barboek, barboek.entrance, 0), yaw: barboek.yaw };
const furniture = [...plan.books, ...plan.shelves, ...plan.chairs, ...plan.tables];
const frame = publicRoom(
  bookDoor,
  {
    centre: (plan.left + plan.right) / 2 - barboek.entrance,
    halfWidth: (plan.right - plan.left) / 2,
    depth: -plan.back,
    opening: 1.19,
    floor: plan.floor,
  },
  (u, d) => {
    if (d > -5.46 && u < 1.94) return Math.abs(u) > (d < -4.04 ? 0.39 : 0.83);
    const x = u + barboek.entrance;
    if (d < plan.bar[1] + 0.76 && Math.abs(x - plan.bar[0]) < plan.bar[2] / 2 + 0.34) return true;
    return furniture.some(([a, b, w, h]) => Math.abs(x - a) < w / 2 + 0.34 && Math.abs(d - b) < h / 2 + 0.34);
  },
);

export const bookshop = {
  ...frame,
  entry: frame.point(0, -6.54, -Math.PI / 2),
  at: (x: number, d: number, turn = 0) => frame.point(x - barboek.entrance, d, turn),
  visit(p: Parameters<typeof frame.visit>[0]) {
    const q = frame.visit(p);
    if (q && (q.d < -0.42 || Math.abs(q.u) < 1.17)) return q;
  },
};

export function bookArrival(drop: RoamDrop) {
  const p = bookshop.visit(drop);
  if (p?.inside && p.d < -0.46 && bookshop.access(p.u, p.d)) return drop;
}

export function atCoffeeBar(u: number, d: number) {
  return Math.abs(u + barboek.entrance - plan.bar[0]) < 1.4 && d < plan.bar[1] + 1.96;
}
