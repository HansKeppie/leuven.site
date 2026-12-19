import { expect, it } from 'vitest';
import { streetObject } from '../../../web/src/game/livingFurniture.ts';
import { finish } from '../../../web/src/game/livingFinish.ts';

it.each([true, false])('keeps the metal rails after every bike leaves the rack (close %s)', (near) => {
  const empty = streetObject('rack', 1, near, 7);
  const full = streetObject('rack', 1, near);
  const rails = empty.attributes.finishKind,
    all = full.attributes.finishKind;
  expect(rails.count).toBeGreaterThan(0);
  expect(new Set(rails.array)).toEqual(new Set([finish.chrome]));
  for (let i = 0; i < rails.count; i++) {
    expect(all.getX(i)).toBe(finish.chrome);
    expect(full.attributes.position.getY(i)).toBe(empty.attributes.position.getY(i));
  }
  expect(new Set(all.array)).toContain(finish.rubber);
  const index = full.index!;
  let polished = 0;
  for (let i = 0; i < index.count; i += 3) {
    const tag = all.getX(index.getX(i));
    if (tag === finish.chrome) polished++;
    if (tag !== all.getX(index.getX(i + 1)) || tag !== all.getX(index.getX(i + 2)))
      throw Error('Partial finish across a rack triangle');
  }
  expect(polished).toBeGreaterThan(empty.index!.count / 3);
  empty.dispose();
  full.dispose();
});
