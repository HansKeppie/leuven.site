import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { nieuwRoute, frontPoint } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(nieuwRoute.wall, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
await streetWalk('w316', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Nijvelsebaan · Frituur De Nieuw Route')
    : () => window.scene?.getObjectByName('NieuwRoute_Sign');
  const door = front(nieuwRoute.door, -0.191), sign = front(nieuwRoute.sign, 0.178);
  await arrive(front(-16.314, 3.885), sign, ready, small);
  await look('south', front(-6.811, 0), 0.173);
  await walk(front(-11.823, 3.623));
  await look('corner', front(-8.129, -0.153), 0.212);
  await walk(front(-8.413, 3.489));
  await look('join', door, 0.115);
  await look('blade', front(-4.364, 0.674), 0.425);
  await walk(front(-1.523, 9.137));
  await look('front', front(-0.177, 0), 0.137);
  await look('roof', front(-0.756, -0.492), 0.512);
  await walk(front(-1.482, 5.693));
  await look('entry', front(-2.127, 0), 0.202);
  await walk(front(nieuwRoute.door, 2.933));
  await look('door', door, -0.127);
  await look('round', front(-4.351, 0.625), 0.658);
  await walk(front(-3.331, 2.387));
  await look('menu', front(-3.319, 0.063), -0.103);
  await walk(front(-1.732, 2.21));
  await look('left', front(-2.027, -0.113), -0.039);
  await walk(front(-0.35, 3.462));
  await look('name', sign, 0.445);
  await look('upper', front(-0.64, -0.125), 0.907);
  await walk(front(1.742, 3.112));
  await look('right', front(1.442, -0.143), -0.057);
  await walk(front(5.198, 3.348));
  await look('garage', front(5.315, -0.079), 0.022);
  await look('return', front(-2.544, 0.02), 0.234);
  await walk(front(12.673, 3.958));
  await look('north', front(2.184, 0.18), 0.164);
  await walk(front(9.825, 5.193));
  await look('gable', front(6.923, -0.831), 0.564);
  await walk(front(2.056, 2.952));
  if (!baseline) {
    // Follow the footway inside the old, oversized wall cells on the way back.
    await walk(front(1.335, 1.174));
    await walk(front(nieuwRoute.door, 0.971));
    await look('steps', door, -0.769);
  }
  await walk(front(-7.176, 2.985));
  await walk(front(-13.163, 3.272));
  if (!baseline) {
    for (const n of ['NieuwRoute_Sign', 'NieuwRoute_Blade', 'NieuwRoute_Door'])
      assert.equal(await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length, n), 1);
    assert.equal(
      await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length,
        'Nijvelsebaan · Frituur De Nieuw Route'),
      0,
    );
  }
  await overhead(front(-1.331, -4.616), 79.831, nieuwRoute.wall.yaw);
});
