import { dyke, pathZ } from '../../../shared/parkabdij.ts';
import type { Sections } from './codec.ts';
import { groundPainter } from './oudebaan.ts';

export function pondGround(base: Sections, cx: number, cz: number) {
  const { paint, finish } = groundPainter(base, cx, cz);
  const cuts = [1000, ...dyke.slice(1, -1).map(([x]) => x), 1346];
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1],
      b = cuts[i],
      u = pathZ(a),
      v = pathZ(b);
    paint([a, u - 18, b, v - 18, b, v + 12, a, u + 12], 3);
    paint([a, u - 1.33, b, v - 1.33, b, v + 1.33, a, u + 1.33], 28, 252);
  }
  paint([1154.99, 1920.77, 1157.24, 1920.77, 1159.99, 1938.77, 1157.76, 1938.77], 28, 252);
  // Strip between the mill stream and the reflecting pool. The tile
  // clips the grass to the two shorelines. Keep the brick wing clear.
  paint([1125, 1778, 1179, 1772, 1176, 1802, 1145, 1807, 1126, 1814], 3);
  paint([1177, 1781, 1190, 1779, 1194, 1773, 1316, 1739, 1327, 1758, 1205, 1798, 1177, 1801], 3);
  return finish();
}
