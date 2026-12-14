import { streetWalk } from './streetWalk.mjs';
import { vx, vz, vengerPole } from '../../../shared/vengerstraat.ts';

await streetWalk('vengerstraat', async ({ arrive, walk, look, overhead }) => {
  const ready = () => window.scene.getObjectByName('Vengerstraat · Oudebaan')?.children.length === 5;
  const p = (x, z) => ({ x: vx + x, z: vz + z });
  await arrive(p(0.23, 1.62), p(15, 11), ready);
  await look('fork', p(15, 11), 0.01);
  await look('west', p(-19, -16), 0.015);
  await look('bend', p(17, -8), -0.044);
  // Along Oudebaan past the field and the street plates.
  await arrive(p(-17, -13.7), p(-8, -7.72), ready);
  for (const [x, z] of [
    [-8, -7.72],
    [-4.22, -5.27],
    [0.08, -5.42],
  ])
    await walk(p(x, z));
  await look('plates', vengerPole, 0.318);
  for (const [x, z] of [
    [2.88, -5.41],
    [4.12, -6.27],
    [15, -12.1],
  ])
    await walk(p(x, z));
  await look('yield', p(3, -2.61), -0.117);
  // Turn around the corner house and continue to the drive beyond it.
  await arrive(p(16, -3.22), p(10.85, -0.48), ready, true);
  for (const [x, z] of [
    [10.85, -0.48],
    [10, 0.63],
    [10.13, 1.71],
    [10.83, 3.54],
  ])
    await walk(p(x, z));
  await look('turn', p(22, 10), 0.061);
  for (const [x, z] of [
    [14.8, 6.23],
    [24.3, 11.38],
    [32, 15.11],
  ])
    await walk(p(x, z));
  await look('back', p(15, 5.84), 0.038);
  // Follow the southern edge to the dashed crossing, then cross back.
  await arrive(p(-14, -2.06), p(-5, 3.72), ready);
  for (const [x, z] of [
    [-5, 3.72],
    [-2.65, 3.98],
    [-0.17, 4.96],
    [1.93, 6.52],
    [3.52, 9],
    [5.06, 9.94],
  ])
    await walk(p(x, z));
  await look('crossing', p(9.79, 2.38), -0.103);
  await look('field', p(-10, 14), 0.044);
  await walk(p(10.46, 2.12));
  await look('across', p(3.92, 10.64), -0.11);
  await arrive(p(12.13, 11.52), p(18.5, 6.37), ready);
  await look('100', p(18.5, 6.37), 0.14);
  await overhead(p(1, 0), 101);
});
