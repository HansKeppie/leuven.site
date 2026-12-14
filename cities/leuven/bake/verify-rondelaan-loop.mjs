import { streetWalk } from './streetWalk.mjs';
import { loopX, loopZ } from '../../../shared/rondelaanLoop.ts';

await streetWalk('rondelaan-loop', async ({ arrive, walk, look, overhead }) => {
  const p = (x, z) => ({ x: loopX + x, z: loopZ + z });
  const ready = () => window.scene.getObjectByName('Rondelaan · island')?.children.length === 2;
  const start = p(1.03, -20.27);
  await arrive(start, p(27, -17.35), ready, true);
  await look('west', p(-14, -18), 0.029);
  await look('east', p(27, -17.35), 0.026);
  await look('north', p(4, -33), 0.095);
  await look('south', p(5, 2), 0.079);
  await arrive(start, p(27, -17.35), ready);
  for (const [x, z] of [
    [23, -17.9],
    [27.5, -17],
    [29, -14],
  ])
    await walk(p(x, z));
  await look('ne', p(2, 1), 0.124);
  await walk(p(27.5, 5.6));
  await look('garage', p(14, 4.7), 0.132);
  await walk(p(17.39, 4.7));
  await look('east-door', p(19, 14), 0.115);
  await walk(p(27.5, 5.6));
  for (const [x, z] of [
    [26.8, 12.9],
    [25, 19.5],
    [21, 22.55],
  ])
    await walk(p(x, z));
  await look('se', p(7, 6), 0.175);
  await look('mouth', p(28, 38), 0.052);
  await walk(p(8.9, 24.3));
  await look('house', p(6, 5), 0.17);
  for (const [x, z] of [
    [8.35, 15.2],
    [7.68, 13.3],
    [6.36, 12.16],
  ])
    await walk(p(x, z));
  await look('path', p(8, 21), -0.11);
  for (const [x, z] of [
    [7.68, 13.3],
    [8.35, 15.2],
    [8.9, 24.3],
    [-5, 25.9],
    [-10, 24.8],
    [-14.3, 21.3],
  ])
    await walk(p(x, z));
  await look('sw', p(4, 5), 0.137);
  await look('return', p(21, 23), 0.067);
  await walk(p(-16.3, 15));
  await look('west-houses', p(-26, -6), 0.092);
  await walk(p(-13.55, -11.9));
  await look('west-hedge', p(-7, 7), 0.109);
  await walk(p(-11.47, -17.3));
  await look('nw', p(7, 1), 0.107);
  await look('eight', p(-26, -28), 0.103);
  await walk(p(-7, -20.37));
  await walk(p(-2.5, -20.9));
  await walk(start);
  await look('home', p(27, -17.35), 0.026);
  await overhead(p(2, 1.5), 106);
});
