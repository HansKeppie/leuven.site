import { streetWalk } from './streetWalk.mjs';
import { hofX, hofZ, hofPole } from '../../../shared/vengerhof.ts';

await streetWalk('vengerhof-turn', async ({ arrive, walk, look, overhead }) => {
  const ready = () => window.scene.getObjectByName('Vengerhof · Oudebaan')?.children.length === 8;
  const p = (a, b) => ({ x: hofX + a, z: hofZ + b });
  await arrive(p(2.87, 2.24), p(6, -25), ready);
  await look('entrance', p(6, -25), 0.012);
  await look('towards-bend', p(35, 22), 0.01);
  await look('west', p(-40, -20), 0.011);
  await arrive(p(-39.72, -22.46), p(-42.21, -14.12), ready);
  await look('zebra', p(-42.21, -14.12), -0.285);
  for (const [x, z] of [
    [-42.21, -14.12],
    [-30.7, -10.07],
    [-25.27, -8.07],
  ])
    await walk(p(x, z));
  await look('77a', p(-18, 6), 0.089);
  await walk(p(-23.89, -5.1));
  await walk(p(-20.83, 2.35));
  await look('door-77a', p(-21.43, 3.55), -0.143);
  for (const [x, z] of [
    [-23.89, -5.1],
    [-25.27, -8.07],
    [-19.45, -5.53],
    [-10.22, -0.92],
  ])
    await walk(p(x, z));
  await look('drive', p(-14.86, 10.21), 0.09);
  await walk(p(-6.47, 2.19));
  await walk(p(-10.54, 11.86));
  await look('garage', p(-14.64, 10.63), 0.028);
  await walk(p(-6.47, 2.19));
  for (const [x, z] of [
    [-2.25, 3.35],
    [3.3, 6.62],
  ])
    await walk(p(x, z));
  await look('77', p(4, 17.4), 0.14);
  await walk(p(3.8, 9.81));
  await walk(p(3.83, 12.34));
  await walk(p(4.08, 15.34));
  await look('door-77', p(3.42, 16.71), -0.145);
  await arrive(p(-13, -11.65), p(1, -15), ready, true);
  await look('plate', hofPole, 0.127);
  for (const [x, z] of [
    [-6.75, -8.61],
    [-3.72, -6.79],
    [-1.95, -9.41],
    [0.76, -13.21],
    [1.37, -18.95],
  ])
    await walk(p(x, z));
  await look('give-way', p(1.38, -4.76), -0.101);
  await arrive(p(8.61, -18.41), p(8.49, -12.24), ready);
  for (const [x, z] of [
    [8.49, -12.24],
    [10.23, -1.34],
    [11.3, 1.98],
    [11.75, 2.31],
  ])
    await walk(p(x, z));
  await look('east', p(35, 22), 0.043);
  await overhead(p(-10, 0), 117);
});
