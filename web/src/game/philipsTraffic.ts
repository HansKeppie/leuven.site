import { localPhilips } from '../../../shared/philipsSouth.ts';
import { uphillLocal } from '../../../shared/philipsNorth.ts';
import { Path } from './routes.ts';

// Offset the lightweight route with the surveyed kerbs. Keep the true
// junction positions at both ends so other streets can still connect.
export class PhilipsPath extends Path {
  override at(distance: number, side = 0, direction = 1) {
    const origin = super.at(distance, 0, direction);
    if (!side) return origin;
    if (origin.z > 1394) {
      const { u, v } = localPhilips(origin.x, origin.z);
      if (v < 14 || v > 323) return super.at(distance, side, direction);
      const t = Math.max(0, Math.min(1, (v - 14) / 15, (323 - v) / 20));
      const centre = -1.24 + 0.008 * v;
      // Flare the footway at the eastern seam along with the asphalt.
      const end = Math.max(0, Math.min(1, (v - 291) / 12));
      const lane = side >= 3.25 ? 4.5 : side >= 2 ? 2.12 : 1.26;
      const offset = side + (lane + direction * (centre * (1 - end) - u) - side) * t * t * (3 - 2 * t);
      return super.at(distance, offset, direction);
    }
    const { u, v } = uphillLocal(origin.x, origin.z);
    const t = Math.max(0, Math.min(1, (v - 21) / 12, (216 - v) / 15));
    const lane = -1.16 + 0.0024 * v;
    const walk =
      direction === 1 ? 2.45 + 0.001 * v + (1 - t) * (v < 100 ? 2.09 : 1.32) : -4.98 + 0.0029 * v - (1 - t) * 0.64;
    const blend = side >= 3.25 ? Math.max(0, Math.min(1, (v - 11) / 10, (227 - v) / 11)) : t;
    const target = side >= 3.25 ? walk : lane + direction * (side >= 2 ? 2.11 : 1.32);
    const offset = side + ((target - u) * direction - side) * blend * blend * (3 - 2 * blend);
    return super.at(distance, offset, direction);
  }
}
