import { vertierLocal } from '../../../shared/fittedFronts.ts';
import { Path } from './routes.ts';

// Kapelstraat narrows beside the old stables. The mapped centreline
// bends towards the planted verge and runs between the two kerbs at
// number 20. Move both lanes west while retaining the original heading.
export class KapelstraatPath extends Path {
  override at(distance: number, side = 0, direction = 1) {
    // Both lanes blend at the same chainage, including on the bend.
    const p = super.at(distance, 0, direction);
    if (!side) return p;
    const { u, v } = vertierLocal(p.x, p.z);
    if (u <= -27 || u >= 22 || Math.abs(v) > 11) return super.at(distance, side, direction);
    const t = Math.min(1, (u + 27) / 11, (22 - u) / 14);
    const target = direction > 0
      ? side >= 3.25 ? side : side >= 2 ? 3.259 : 2.592
      : side >= 3.25 ? 0.748 : side >= 2 ? 0.552 : 0.045;
    return super.at(distance, side + (target - side) * t * t * (3 - 2 * t), direction);
  }
}
