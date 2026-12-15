import { groundPainter } from './oudebaan.ts';
import { collegePoint, collegeRows, schoolLawn, atCollege } from '../../../shared/hogeschoolplein.ts';
import type { Sections } from './codec.ts';

export function schoolGround(base: Sections, cx: number, cz: number) {
  const { paint, finish } = groundPainter(base, cx, cz);
  paint(schoolLawn, 3, 155);
  // Pale strips embedded in the grass continue the timber walls towards
  // the college. End each one a little before the eastern pavement.
  for (const row of collegeRows) {
    let end = row.length;
    for (; end < 32; end += 0.1) {
      const q = collegePoint(row, end);
      if (!atCollege(q.x, q.z)) break;
    }
    const point = (u: number, d: number) => {
      const p = collegePoint(row, u, d);
      return [p.x, p.z];
    };
    paint(
      [...point(0.15, -0.115), ...point(end - 0.36, -0.115), ...point(end - 0.36, 0.115), ...point(0.15, 0.115)],
      28,
      240,
    );
  }
  return finish();
}
