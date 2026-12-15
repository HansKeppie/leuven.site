import { streetWalk } from './streetWalk.mjs';
import { rideStreet } from './rideStreet.mjs';
import { philipsAsphalt, checkTyres } from './philipsAsphalt.mjs';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { alongPhilips as p } from '../../../shared/philipsSouth.ts';
import { allCrown, crownDoors } from '../../../shared/philipsBend.ts';

await streetWalk('philips-bend', async ({ page, arrive, shot, walk, look, overhead }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () =>
    window.scene.getObjectByName('Philipslaan · Spaanse-Kroonlaan')?.children.length === 18 &&
    window.scene.getObjectByName('Spaanse-Kroonlaan · corner')?.children.length === 2 &&
    window.scene.getObjectByName('Spaanse-Kroonlaan · Philipslaan')?.visible;
  for (const [name, u, v, U, V] of [
    ['south', 1.31, 377, 1.52, 421],
    ['turn', -17, 427, 4, 427],
    ['north', -5.22, 494, -0.57, 458],
    ['bend', -10.69, 520, -3.6, 491],
  ]) {
    await arrive(p(u, v), p(U, V), ready);
    await look(name, p(U, V), -0.014);
  }
  await overhead(p(0, 445), 188);
  const asphalt = philipsAsphalt();
  const legs = [
    [
      [0.5, 354],
      [1.44, 363],
      [1.58, 382],
      [1.44, 414],
      [1, 426],
      [0.22, 440],
      [0, 443],
    ],
    [
      [0.25, 440],
      [-1, 455],
      [-2.65, 471],
      [-4.8, 490],
      [-7.26, 506],
      [-9.3, 514],
      [-11.26, 520],
      [-14.76, 528],
      [-16.4, 531],
    ],
    [
      [-34, 425.35],
      [-24, 426.93],
      [-13, 428],
      [-6, 429],
      [-2.55, 431.4],
      [-0.37, 435.49],
      [0.15, 440],
      [-0.26, 446],
    ],
  ];
  for (const mini of [false, true])
    for (const i of [2, 1, 0]) {
      const leg = legs[i];
      const name = ['straight', 'curve', 'turn'][i] + (mini ? '-return' : '-out');
      const points = (mini ? leg.toReversed() : leg).map(([u, v]) => p(u, v));
      const samples = await rideStreet({ page, arrive, shot }, points, name, ready, oudebaanSurface, mini);
      checkTyres(asphalt, samples);
    }
  for (const number of [1, 28, 37, 29]) {
    const i = allCrown.findIndex((h) => h.number === number);
    const h = allCrown[i],
      door = h.point(h.door, 1.55);
    await arrive(crownDoors[i], door, ready);
    await look('house-' + number, door, 0.19);
    await walk(door);
    await look('across-' + number, crownDoors[i], -0.036);
  }
});
