import { expect, it } from 'vitest';
import { Path, routeCentre } from '../../../web/src/game/routes.ts';

it('keeps the points on both sides of a turn independent when another walker samples the path', () => {
  const path = new Path([
    [0, 0],
    [10, 0],
    [10, 10],
  ]);
  const forward = path.at(10, 1, 1);
  const reverse = path.at(10, 1, -1);
  expect(forward.heading).toBeCloseTo(Math.PI / 4, 12);
  expect(reverse.heading).toBeCloseTo((-3 * Math.PI) / 4, 12);
  expect(forward.x).toBeCloseTo(10 - Math.SQRT1_2, 12);
  expect(forward.z).toBeCloseTo(Math.SQRT1_2, 12);
  expect(reverse.x).toBeCloseTo(10 + Math.SQRT1_2, 12);
  expect(reverse.z).toBeCloseTo(-Math.SQRT1_2, 12);
  forward.x = 0;
  expect(path.at(10, 1).x).toBeCloseTo(10 - Math.SQRT1_2, 12);
});

it('clamps both ends, including zero-length segments at a stop and a one-point route', () => {
  const path = new Path([
    [1, 2],
    [1, 2],
    [1, 9],
    [1, 9],
  ]);
  expect(path.at(-1)).toEqual({ x: 1, z: 2, heading: 0 });
  expect(path.at(0, 1.5)).toEqual({ x: -0.5, z: 2, heading: 0 });
  expect(path.at(8, 1.5)).toEqual({ x: -0.5, z: 9, heading: 0 });
  expect(new Path([[9, 3]]).at(0)).toEqual({ x: 9, z: 3, heading: 0 });
});

it('keeps the original 5.2 metre heading sample on a route with close bends and repeated points', () => {
  const path = new Path([
    [2, 1],
    [5, 1],
    [5, 1],
    [5, 3],
    [7, 3],
    [7, 7],
  ]);
  // An independent distance parametrisation of the four straight sections.
  function point(s: number) {
    return s <= 3 ? [2 + Math.max(0, s), 1] : s <= 5 ? [5, s - 2] : s <= 7 ? [s, 3] : [7, Math.min(7, s - 4)];
  }
  for (const direction of [1, -1]) {
    for (let d = -1; d <= 12; d += 0.125) {
      const [x, z] = point(d);
      const [u, v] = point(d - 2.6),
        [a, b] = point(d + 2.6);
      const heading = Math.atan2(direction * (a - u), direction * (b - v));
      const p = path.at(d, 0.8, direction);
      expect(p.x).toBeCloseTo(x - 0.8 * Math.cos(heading), 12);
      expect(p.z).toBeCloseTo(z + 0.8 * Math.sin(heading), 12);
      expect(p.heading).toBeCloseTo(heading, 12);
    }
  }
});

it('indexes the same centre as the lane sampler, including corrected streets', () => {
  class Diverted extends Path {
    override at(d: number) {
      const p = super.at(d);
      p.z += 2;
      return p;
    }
  }
  const points: [number, number][] = [[0, 0], [120, 0], [120, 0], [123, 92]];
  const scratch = { x: 0, z: 0 };
  for (const route of [new Path(points), new Diverted(points)]) {
    for (let d = 0; d < route.length + 60; d += 60) {
      const p = routeCentre(route, d, scratch);
      const old = route.at(d);
      expect([p.x, p.z]).toEqual([old.x, old.z]);
    }
  }
});
