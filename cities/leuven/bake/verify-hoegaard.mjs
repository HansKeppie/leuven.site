import { streetWalk } from './streetWalk.mjs';
import { rideStreet } from './rideStreet.mjs';
import { cyclePortal as portal, hx, hz } from '../../../shared/hoegaard.ts';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';

await streetWalk('hoegaard', async ({ page, arrive, shot, walk, look, overhead }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () =>
    window.scene.getObjectByName('Hoegaardsestraat junction') &&
    window.scene.getObjectByName('Norbertijnerweg 1') &&
    window.scene.getObjectByName('Philipslaan 123');
  const p = (x, z) => ({ x: x + hx, z: z + hz });
  const route = (points) => points.map(([x, z]) => p(x, z));
  await rideStreet(
    { page, arrive, shot },
    [10, 5.5, 1.3, -4, -7.3, -11.6].map((v) => portal.point(0, v)),
    'tunnel',
    ready,
    oudebaanSurface,
    false,
    'path',
  );
  for (const [name, points] of [
    [
      'north-turn',
      [
        [26, -15.58],
        [14.5, -10],
        [7.54, -6.8],
        [0.63, -6.7],
        [-5.72, -10.93],
        [-10.6, -18.54],
        [-15.98, -30.73],
      ],
    ],
    [
      'south-turn',
      [
        [26, -15.58],
        [14.5, -10],
        [7.53, -6.54],
        [3.73, -2.61],
        [2.25, 0.94],
        [3.36, 6.86],
        [10, 15.17],
        [20.6, 25.39],
      ],
    ],
  ]) {
    await rideStreet({ page, arrive, shot }, route(points), name, ready, oudebaanSurface, name === 'north-turn');
  }
  for (const [name, points] of [
    [
      'west-side',
      [
        [-14.64, -15.55],
        [-6.23, -19.09],
        [-3.77, -15.26],
        [-0.64, -13.1],
        [2.11, -11.4],
        [5.22, -11.16],
        [10.23, -12.84],
        [14.56, -14.5],
      ],
    ],
    [
      'east-side',
      [
        [13.61, -12.4],
        [16.4, -5.45],
        [12.68, -3.35],
        [10.27, -0.11],
        [9.36, 3.54],
        [10.58, 8.35],
        [13.93, 12.27],
        [6.68, 17.26],
      ],
    ],
  ]) {
    const way = route(points);
    await arrive(way[0], way[1], ready);
    await look(name, way[1], -0.035);
    for (const q of way.slice(1)) await walk(q);
    await look(name + '-reverse', p(0, 0), -0.023);
  }
  await arrive(portal.point(0, 10.15), portal.point(0, -12), ready);
  for (const v of [10.15, 3.8, -1.5, -8, -14]) {
    await walk(portal.point(0, v));
    await look('walk' + v, portal.point(0, -21), -0.06);
  }
  await look('reverse', portal.point(0, 7), 0.015);
  for (const [name, x, z] of [
    ['south', 11.38, 17.92],
    ['north', -10.03, -15.27],
    ['east', 20.91, -11.2],
    ['west', -8.4, 12.6],
  ]) {
    await arrive(p(x, z), p(2, -1), ready);
    await look(name, p(2, -1), -0.045);
  }
  await overhead(p(2, -1), 80);
});
