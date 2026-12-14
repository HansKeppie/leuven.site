import { streetWalk } from './streetWalk.mjs';
import { roseX, roseZ } from '../../../shared/rozenCourt.ts';

await streetWalk('rozenlaan-interior', async ({ arrive, walk, look, overhead }) => {
  const p = (a, b) => ({ x: roseX + a, z: roseZ + b });
  await arrive(p(6.03, -1.61), p(10, 66), undefined, true);
  await look('south', p(10, 66), 0.018);
  await look('turn', p(36, 2), 0.026);
  await look('west', p(-59, -16), 0.03);
  await arrive(p(10, 95), p(6, 10));
  await walk(p(8.9, 54));
  await look('drives', p(6, 10), 0.06);
  await look('seam', p(10, 81), -0.217);
  for (const [x, z] of [
    [6.25, 18],
    [6, 10],
    [10, 7.5],
  ])
    await walk(p(x, z));
  await look('island', p(34, 2), -0.09);
  for (const [x, z] of [
    [30, 6],
    [35.3, 4.7],
    [36.3, 1.3],
    [34, -2],
    [31, -3],
  ])
    await walk(p(x, z));
  await look('return', p(5, 1.4), 0.065);
  await walk(p(8, -4));
  await look('north', p(3, -29), 0.088);
  await walk(p(-8, -5));
  await look('approach', p(-59, -16), 0.035);
  for (const [x, z] of [
    [-54, -13.1],
    [-59.2, -16.5],
    [-60, -21],
  ])
    await walk(p(x, z));
  await look('bend', p(-51.6, -71.8), 0.05);
  await walk(p(-55, -52));
  await look('link', p(-43.8, -73.4), 0.03);
  await walk(p(-51.6, -71.8));
  await look('back', p(-60, -19), 0.022);
  await walk(p(-44.1, -73.4));
  await look('path', p(-29.2, -113.19), 0.046);
  await walk(p(-36.5, -93.39));
  await look('gap', p(-29.2, -113.19), 0.015);
  await walk(p(-29.2, -113.19));
  await look('cycleway', p(-8, -105.65), -0.089);
  await look('gardens', p(-44.1, -73.4), 0.087);
  await overhead(p(-23, -19), 173);
});
