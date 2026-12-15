import { uphillLocal } from '../../../shared/philipsNorth.ts';
import { Path } from './routes.ts';

// Offset the lightweight route with the surveyed kerbs. Keep the true
// junction positions at both ends so other streets can still connect.
export class PhilipsPath extends Path {
  override at(distance: number, side = 0, direction = 1) {
    const origin = super.at(distance, 0, direction);
    if (!side || origin.z > 1394) return side ? super.at(distance, side, direction) : origin;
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
