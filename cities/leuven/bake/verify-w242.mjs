import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, nuu } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(nuu, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
const old = ['Martelarenplaats · Nuu.', 'Martelarenplaats · De Frietverslinder'];
await streetWalk('w242', async ({ page, arrive, walk, look }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Martelarenplaats · Nuu.')
    : () => window.scene?.getObjectByName('Nuu_Doors') && window.scene?.getObjectByName('Frietverslinder_Sign');
  await arrive(front(-13.252, 3.292), front(-2.87, -0.91), ready, small);
  await look('north', front(-2.851, -1.109), 0.145);
  await walk(front(-10.221, 2.854));
  await look('side', front(-7.431, -1.507), 0.257);
  await walk(front(-7.119, 2.858));
  await look('window', front(-5.319, -1.398), 0.028);
  await walk(front(-5.329, 2.981));
  await look('dormer', front(-5.444, -1.173), 0.722);
  await look('glass', front(-5.316, -1.16), -0.092);
  await walk(front(-2.611, 3.119));
  await look('centre', front(-1.85, -0.868), 0.086);
  await look('canopy', front(2.598, -1.318), 0.374);
  await walk(front(0.772, 3.161));
  await look('door', front(0.877, -1.974), -0.054);
  if (!baseline) {
    await walk(front(0.682, -0.587));
    await look('inside', front(0.299, -1.821), -0.143);
    await walk(front(0.772, 3.161));
  }
  await walk(front(2.332, 2.311));
  await look('recess', front(1.411, -1.974), 0.102);
  await look('upper', front(2.085, -1.321), 0.809);
  await walk(front(4.668, 2.117));
  await look('join', front(5.516, -1.034), 0.213);
  await walk(front(6.322, 1.947));
  await look('cone', front(8.346, -1.301), 0.315);
  await walk(front(7.547, 2.293));
  await look('shop', front(7.607, -1.391), 0.216);
  await look('fries', front(8.907, -1.557), 0.382);
  await walk(front(8.588, 1.987));
  await look('entry', front(8.491, -1.716), -0.1);
  if (!baseline) {
    await walk(front(8.315, -0.542));
    await look('counter', front(7.178, -2.388), -0.209);
    await walk(front(8.588, 1.987));
  }
  await walk(front(10.73, 1.401));
  await look('home', front(11.522, -2.251), 0.107);
  await walk(front(13.097, 0.482));
  await look('steps', front(13.069, -2.645), -0.222);
  await walk(front(15.877, 0.764));
  await look('south', front(6.904, -0.862), 0.166);
  await walk(front(12.311, 3.123));
  await look('roof', front(8.491, -1.851), 0.491);
  await look('pavement', front(6.933, 0.844), -0.166);
  await walk(front(9.492, 4.798));
  await look('four', front(7.43, -1.421), 0.231);
  await walk(front(6.267, 4.615));
  await look('both', front(3.836, -1.151), 0.195);
  await walk(front(2.122, 4.245));
  await look('balcony', front(2.321, -1.013), 0.585);
  await walk(front(-1.677, 4.021));
  await look('three', front(-1.518, -1.163), 0.195);
  await walk(front(-5.421, 4.992));
  await look('corner', front(-0.174, -1.338), 0.242);
  if (!baseline) {
    for (const id of ['Nuu_Doors', 'Nuu_Sign', 'Nuu_Roof', 'Frietverslinder_Doors', 'Frietverslinder_Sign', 'Frietverslinder_Roof'])
      assert.equal(await page.evaluate((id) => window.scene.getObjectsByProperty('name', id).length, id), 1);
    for (const id of old) assert.equal(await page.evaluate((id) => window.scene.getObjectsByProperty('name', id).length, id), 0);
  }
});
