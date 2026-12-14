import { streetWalk } from './streetWalk.mjs';
import { kx, kz } from '../../../shared/korbeekhof.ts';

await streetWalk('korbeekhof', async ({ arrive, walk, look, overhead, page }) => {
  const ready = () => window.scene.getObjectByName('Korbeekhof · courtyard')?.children.length === 14;
  const p = (a, b) => ({ x: kx + a, z: kz + b });
  await arrive(p(-2.13, -4.25), p(12, 44), ready, true);
  await look('south', p(12, 44), 0.012);
  await look('court', p(-13, -23), 0.031);
  await arrive(p(69, 106), p(54, 79), ready);
  await look('approach', p(54, 79), 0.021);
  const approach = [
    [59, 87],
    [54, 79],
    [51, 77],
    [41, 73.6],
    [38, 70.2],
  ];
  for (const [x, z] of approach) await walk(p(x, z));
  await look('bend', p(22, 42), 0.06);
  await walk(p(23.25, 43));
  await look('island', p(-1, 1), 0.061);
  await look('east', p(31, 30), 0.11);
  for (const [x, z] of [
    [13.12, 44.98],
    [11.28, 44.1],
    [9.83, 41],
  ])
    await walk(p(x, z));
  await look('west', p(-6, 4), 0.072);
  await walk(p(2.65, 20));
  await look('lower-gap', p(-9, 24), 0.108);
  await look('terrace', p(-10, 11), 0.133);
  await walk(p(-3.9, 1.4));
  await look('upper-gap', p(-13, 0), 0.142);
  await look('pair', p(-15, -10), 0.121);
  await walk(p(-11.9, -15));
  await look('end', p(-8, -27), 0.083);
  await walk(p(-14.45, -23));
  await look('return', p(3, 3), 0.032);
  await walk(p(-7, -9));
  await look('27', p(-1, -21), 0.139);
  for (const [x, z] of [
    [-2, -3.6],
    [1.28, -2.36],
    [5, 4.1],
  ])
    await walk(p(x, z));
  await look('10', p(13, 6), 0.161);
  await walk(p(24.52, 40.46));
  await look('east-lane', p(4, 2), 0.089);
  await walk(p(24.5, 43.75));
  await page.keyboard.press('l');
  await look('lantern', p(20, 47), 0.139);
  for (const [x, z] of [...approach.reverse(), [69, 106]]) await walk(p(x, z));
  await look('exit', p(72, 111), -0.195);
  await arrive(p(21, 43), p(-1, -3), ready);
  await overhead(p(10, 22), 144);
});
