import { bayLines } from '../../../shared/jacobParking.ts';
import { groundPainter } from './oudebaan.ts';
import type { Sections } from './codec.ts';

export function jacobGround(base: Sections, cx: number, cz: number) {
  const { paint, finish } = groundPainter(base, cx, cz);
  for (const mark of bayLines) paint(mark, 30, 240);
  return finish();
}
