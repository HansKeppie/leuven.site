import { rideStreet } from './rideStreet.mjs';
import { streetWalk } from './streetWalk.mjs';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { rondX, rondZ } from '../../../shared/rondelaan.ts';

await streetWalk('rondelaan', async ({ page, arrive, look, shot, overhead }) => {
  const ready = () => window.scene.getObjectByName('Rondelaan · Oudebaan')?.children.length === 3;
  const p = (x, z) => ({ x: rondX + x, z: rondZ + z });
  const west = [
    [-24, 11.12],
    [-15, 7.37],
    [-8, 4.52],
    [-5, 3],
    [-3.22, 0.93],
    [-2.65, -2.77],
    [-3.24, -9.6],
    [-4.71, -19.7],
    [-5.22, -29.3],
  ];
  const east = [
    [21, -5.66],
    [12, -3.33],
    [6, -1.34],
    [2.5, -0.88],
    [-0.42, -1.76],
    [-2.49, -4.65],
    [-3.24, -9.6],
    [-4.71, -19.7],
    [-5.22, -29.3],
  ];
  const ride = (line, name, mini = false) =>
    rideStreet(
      { page, arrive, shot },
      line.map(([x, z]) => p(x, z)),
      name,
      ready,
      oudebaanSurface,
      mini,
    );
  await ride(west, 'from-west');
  await ride([...east].reverse(), 'to-east', true);
  await arrive(p(-0.11, -0.27), p(-5, -22), ready);
  await look('mouth', p(-5, -22), 0.05);
  await arrive(p(-12, 8), p(-19, -9), ready);
  await look('64', p(-19, -9), 0.139);
  await arrive(p(7, -0.6), p(7, -18), ready);
  await look('2a', p(7, -18), 0.155);
  await arrive(p(-8.5, 2.4), p(-7.33, -0.52), ready);
  await look('cover', p(-7.33, -0.52), -0.46);
  await look('drain', p(-10.38, 2.02), -0.66);
  await overhead(p(-2, -7), 90);
});
