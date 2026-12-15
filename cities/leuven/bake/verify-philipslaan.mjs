import assert from 'node:assert/strict';
import { philipsAsphalt, checkTyres } from './philipsAsphalt.mjs';
import { streetWalk } from './streetWalk.mjs';
import { rideStreet } from './rideStreet.mjs';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { philipsX, philipsZ } from '../../../shared/philipslaan.ts';

await streetWalk('philipslaan', async ({ page, arrive, walk, shot, look, overhead }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () =>
    window.scene.getObjectByName('Philipslaan junction') &&
    window.scene.getObjectsByProperty('name', 'Philipslaan · give way').length === 2;
  const p = (u, v) => ({ x: philipsX + u, z: philipsZ + v });
  const ride = [
    [-10.86, 19.82],
    [-5, 12.12],
    [1.27, 2.38],
    [4.63, -4.57],
    [10.61, -16.37],
  ].map(([x, z]) => p(x, z));
  const mesh = philipsAsphalt();
  for (const mini of [false, true]) {
    const samples = await rideStreet(
      { page, arrive, shot },
      mini ? ride.toReversed() : ride,
      mini ? 'southbound' : 'northbound',
      ready,
      oudebaanSurface,
      mini,
    );
    checkTyres(mesh, samples);
  }
  for (const [name, route] of [
    [
      'east',
      [
        [0.58, 10.06],
        [2.65, 7.71],
        [5.16, 6.61],
        [7.08, 5.61],
        [11.52, 7.65],
      ],
    ],
    [
      'west',
      [
        [4.57, -15.27],
        [1.09, -10.04],
        [-0.82, -8.84],
        [-4.82, -9.6],
        [-11.17, -12.58],
      ],
    ],
  ]) {
    const way = route.map(([x, z]) => p(x, z));
    await arrive(way[0], way[1], ready);
    await look(name + '-turn', way[2], 0.013);
    for (const q of way.slice(1)) await walk(q);
    await look(name + '-back', p(2.9, -0.33), -0.045);
    for (const q of way.slice(0, -1).reverse()) await walk(q);
  }
  for (const [name, x, z] of [
    ['south', -6.02, 12.99],
    ['north', 12.22, -20],
    ['east', 24.91, 8],
    ['west', -21, -11],
  ]) {
    await arrive(p(x, z), p(2.9, -0.33), ready);
    assert.ok(await page.evaluate(() => window.scene.getObjectByName('Philipslaan · Oudebaan').visible));
    await look(name, p(2.9, -0.33), -0.045);
  }
  await overhead(p(2.9, -0.33), 80);
});
