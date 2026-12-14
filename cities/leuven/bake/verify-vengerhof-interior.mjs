import { streetWalk } from './streetWalk.mjs';
import { courtX, courtZ, courtEnd } from '../../../shared/vengerhofCourt.ts';

await streetWalk('vengerhof-interior', async ({ arrive, walk, look, overhead }) => {
  const ready = () => window.scene.getObjectByName('Vengerhof · homes')?.children.length === 5;
  const p = (x, z) => ({ x: courtX + x, z: courtZ + z });
  await arrive(p(-0.03, 28), p(-3.85, 62), ready, true);
  await look('south', p(-3.85, 62), 0.041);
  await look('north', p(4, -16), 0.037);
  await arrive(p(-3.85, 62), p(4, -20), ready);
  await walk(p(-2.2, 45));
  await look('approach', p(3, -15), 0.074);
  await walk(p(-0.83, 33.73));
  await look('four', p(11.18, 33.38), 0.191);
  await walk(p(9.68, 34.83));
  await look('four-drive', p(5, 28), -0.093);
  await walk(p(-0.83, 33.73));
  await walk(p(1.34, 16.16));
  await look('three', p(-6.5, 13), 0.245);
  await walk(p(-5.28, 15.48));
  await look('six', p(12, 12), 0.158);
  await walk(p(1.34, 15.29));
  await walk(p(10.65, 16.21));
  await look('six-drive', p(8, 9), -0.098);
  await walk(p(1.34, 15.29));
  await walk(p(3, -4.5));
  await look('turn', p(4, -16), 0.071);
  await look('eight', p(18.9, -6), 0.195);
  await walk(p(7.42, -7.36));
  await walk(p(10.23, -6.11));
  await walk(p(12.59, -5.07));
  await walk(p(17.44, -4));
  await look('bed', p(4, -15), 0.072);
  await walk(p(12.59, -5.07));
  await walk(p(10.23, -6.11));
  await walk(p(7.42, -7.36));
  await walk(p(3, -4.5));
  for (const [x, z] of [
    [0.5, -8.6],
    [-1.85, -13.6],
    [-0.74, -17.85],
    [2, -20.4],
    [5, -21.6],
  ])
    await walk(p(x, z));
  await look('seven', p(-6, -32), 0.198);
  await walk(p(0.24, -23.46));
  await walk(p(-4.27, -26.55));
  await walk(p(-3.97, -28.37));
  await look('garden', p(3, -32), 0.028);
  await walk(p(-4.27, -26.55));
  await walk(p(0.24, -23.46));
  await walk(p(5, -21.6));
  for (const [x, z] of [
    [8.65, -19.7],
    [10.23, -15.86],
    [9.46, -11.72],
    [6.36, -8.14],
    [3, -4.5],
  ])
    await walk(p(x, z));
  await look('out', p(-3.85, 62), 0.028);
  await arrive(p(5, -21.6), p(7.31, -48.55), ready);
  await look('past-circle', p(7.31, -48.55), 0.026);
  await walk(p(7.31, -48.55));
  await look('east', p(...courtEnd), 0.05);
  await look('west', p(-23, -51), 0.048);
  await look('link', p(4, -16), 0.02);
  await walk(p(...courtEnd));
  await look('end', p(56, -43), -0.048);
  await look('parking', p(18, -45), -0.022);
  await overhead(p(7, -9), 137);
});
