import { bruulRing, parkPaths } from '../../../shared/bruul.ts';
import type { Sections } from './codec.ts';
import { groundPainter } from './oudebaan.ts';

export function bruulGround(base: Sections, cx: number, cz: number) {
  const { paint, finish } = groundPainter(base, cx, cz);
  for (const path of parkPaths) paint(path, 28, 252);
  // Setts beneath each light and a drain just inside the entrance.
  for (const d of [-14.41, -1.42, 6.85]) {
    const width = d > 0 ? 2 : 1.86;
    const band = (a: number, b: number, id: number) =>
      paint(bruulRing(-width, d + a, width, d + a, width, d + b, -width, d + b), 28, id);
    band(-0.23, 0.23, 246);
    band(-0.054, 0.054, 243);
  }
  return finish();
}
