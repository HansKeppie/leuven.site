import { breweryPaving } from '../../../shared/deHoorn.ts';
import { sluisPaths } from '../../../shared/sluispark.ts';
import type { Sections } from './codec.ts';
import { groundPainter } from './oudebaan.ts';

export function sluisGround(base: Sections, cx: number, cz: number) {
  const { paint, finish } = groundPainter(base, cx, cz);
  for (const path of sluisPaths) paint(path, 28, 242);
  for (const { path, finish } of breweryPaving) paint(path, 28, finish);
  // A narrow granite band holds the outer edge of the benches.
  paint([-94, -748.84, -78.43, -743.03, -71.24, -740.61, -71.4, -740.17, -78.62, -742.6, -94.18, -748.42], 28, 246);
  for (const x of [-102.76, -91.57]) {
    const z = x < -100 ? -727.21 : -727.01;
    const w = x < -100 ? 1.12 : 1.75;
    paint([x - w, z, x + w, z, x + w, z + 0.13, x - w, z + 0.13], 28, 243);
  }
  return finish();
}
