import { expect, it } from 'vitest';
import { type BufferGeometry } from 'three';
import { vehicle, rollingTyre } from '../../../web/src/game/livingVehicles.ts';
import { finish } from '../../../web/src/game/livingFinish.ts';

// The shader selects a layer per triangle. All three vertices must
// agree on a painted finish so the edge of a tyre cannot pick it up.
function painted(g: BufferGeometry) {
  const values = g.getAttribute('finishKind');
  let count = 0,
    partial = 0;
  const marked = (i: number) => Number(values.getX(g.index ? g.index.getX(i) : i) === finish.paintwork);
  for (let i = 0; i < (g.index?.count ?? values.count); i += 3) {
    const sum = marked(i) + marked(i + 1) + marked(i + 2);
    if (sum > 0 && sum < 3) partial++;
    if (sum === 3) count++;
  }
  expect(partial).toBe(0);
  g.dispose();
  return count;
}

it('keeps paint on the shell at both distances and off rolling tyres', () => {
  for (const near of [true, false]) {
    for (const kind of ['car', 'taxi', 'van'] as const) expect(painted(vehicle(kind, 1, near))).toBeGreaterThan(10);
  }
  expect(painted(rollingTyre())).toBe(0);
});
