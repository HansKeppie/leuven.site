import { expect, it } from 'vitest';
import { streetTreeGeometry } from '../../../web/src/engine/trees.ts';

// The shader reads the vertical texture coordinate as a bend weight
// and the shared normal at each pair of tips as the branch phase.
it.each([false, true])('pins trunks and both corners at the base of each leaf spray (grove %s)', (grove) => {
  const g = streetTreeGeometry(grove);
  try {
    const { uv, normal, position } = g.attributes;
    let cards = 0;
    const vec = (a: typeof normal, i: number) => [a.getX(i), a.getY(i), a.getZ(i)];
    for (let i = 0; i < uv.count; ) {
      if (uv.getX(i) < -0.5) {
        if (uv.getY(i) !== 0) throw Error('Loose branch vertex');
        i++;
        continue;
      }
      expect(Array.from({ length: 6 }, (_, j) => uv.getY(i + j))).toEqual([0, 0, 1, 0, 1, 1]);
      expect(vec(position, i + 2)).toEqual(vec(position, i + 5));
      expect(vec(normal, i + 2)).toEqual(vec(normal, i + 4));
      i += 6;
      cards++;
    }
    expect(cards).toBeGreaterThan(50);
  } finally {
    g.dispose();
  }
});
