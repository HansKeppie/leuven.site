import { streetWalk } from './streetWalk.mjs';
import { uphill as p } from '../../../shared/philipsNorth.ts';
import { rideStreet } from './rideStreet.mjs';
import { philipsAsphalt, checkTyres } from './philipsAsphalt.mjs';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';

await streetWalk('philips-end', async ({ page, arrive, look, walk, shot, overhead }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () =>
    window.scene.getObjectByName('Tiensesteenweg · Philipslaan')?.visible &&
    window.scene.getObjectsByProperty('name', 'Tiensesteenweg · crossing').length === 2 &&
    window.scene.getObjectByName('Tiensesteenweg · give way');
  for (const [name, u, v, U, V] of [
    ['south', -0.55, 225, -0.5, 252],
    ['across', -0.77, 256, -0.57, 222],
    ['west', -43, 242.63, 8, 247.38],
    ['east', 24, 252, -32, 246.69],
  ]) {
    await arrive(p(u, v), p(U, V), ready);
    await look(name, p(U, V), -0.014);
  }
  await overhead(p(-10, 238), 117);
  const mesh = philipsAsphalt();
  for (const [name, turn] of [
    [
      'right',
      [
        [0.5, 225],
        [0.5, 234],
        [0.62, 239],
        [2.12, 242.15],
        [5.53, 244.08],
        [11.82, 245.13],
        [26, 246.39],
      ],
    ],
    [
      'left',
      [
        [0.5, 225],
        [0.5, 234],
        [0.5, 241],
        [-0.32, 246.21],
        [-2.4, 249.1],
        [-6.3, 250.53],
        [-16, 249.88],
        [-28, 248.74],
        [-44, 247.22],
      ],
    ],
  ]) {
    const points = turn.map(([u, v]) => p(u, v));
    checkTyres(mesh, await rideStreet({ page, arrive, shot }, points, name, ready, oudebaanSurface, name === 'right'));
  }
  for (const [name, route] of [
    [
      'refuge',
      [
        [-38.83, 234.78],
        [-37.98, 242.38],
        [-38.22, 251.62],
      ],
    ],
    [
      'mouth',
      [
        [-4.53, 233.71],
        [-4.54, 238.7],
        [3.57, 238.73],
        [3.25, 233.48],
      ],
    ],
  ]) {
    const way = route.map(([u, v]) => p(u, v));
    await arrive(way[0], way[1], ready);
    await look(name, way[1], -0.09);
    for (const to of way.slice(1)) await walk(to);
    await look(name + '-reverse', way[0], -0.08);
  }
});
