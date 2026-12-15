import { groundPainter } from './oudebaan.ts';
import { hooverPoint, hooverBeds, treeStrips } from '../../../shared/hooverplein.ts';
import type { Sections } from './codec.ts';

export function hooverGround(base: Sections, cx: number, cz: number) {
  const { paint, finish } = groundPainter(base, cx, cz);
  function polygon(points: number[][], grass = false) {
    paint(
      points.flatMap(([u, d]) => {
        const { x, z } = hooverPoint(u, d);
        return [x, z];
      }),
      grass ? 3 : 28,
      grass ? 152 : 247,
    );
  }
  polygon([
    [-51, -10.04],
    [56, -10.04],
    [56, 20.8],
    [50, 22],
    [-47, 22],
    [-51, 17],
  ]);
  for (const [a, b] of treeStrips)
    polygon(
      [
        [a, -9.82],
        [b, -9.82],
        [b, -5.7],
        [a, -5.7],
      ],
      true,
    );
  for (const ring of hooverBeds) polygon(ring, true);
  return finish();
}
