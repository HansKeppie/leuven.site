import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, kwadraat } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(kwadraat, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
await streetWalk('w302', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Kortrijksebaan · Het Kwadraat')
    : () => window.scene?.getObjectByName('Kwadraat_Blade');
  const door = front(kwadraat.door, -0.371);
  const blade = front(kwadraat.door, 0.783);
  await arrive(front(-18.722, 4.786), door, ready, small);
  await look('east', front(-4.335, -1.148), 0.094);
  await walk(front(-13.964, 2.673));
  await look('court', front(-6.026, -4.723), 0.071);
  await walk(front(-11.357, -2.251));
  await look('trees', front(-8.526, -9.224), 0.033);
  await look('side', front(-4.478, -3.146), 0.187);
  if (!baseline) {
    await walk(front(-9.246, -5.522));
    await look('wing', front(-5.614, -9.367), 0.043);
    await walk(front(-11.357, -2.251));
  }
  await walk(front(-9.236, 0.674));
  await look('stella', front(-4.483, -1.762), 0.341);
  await walk(front(-6.198, 2.936));
  await look('number', front(-3.115, 0.048), 0.025);
  await look('edge', blade, 0.251);
  await walk(front(-4.221, 5.925));
  await look('left', front(-0.385, -0.015), 0.239);
  await walk(front(0.163, 7.106));
  await look('front', door, 0.173);
  await look('cornice', blade, 0.458);
  await walk(front(-2.086, 3.182));
  await look('window', front(-1.723, -0.115), 0.057);
  await look('logo', blade, 0.536);
  await walk(front(0.329, 2.612));
  await look('door', door, -0.017);
  await look('steps', front(0.298, 0.163), -0.489);
  if (!baseline) {
    await walk(front(0.282, 1.174));
    await look('sill', door, -0.723);
    await walk(front(0.329, 2.612));
  }
  await walk(front(2.373, 2.916));
  await look('menu', front(2.287, -0.062), 0.092);
  await look('diamond', front(1.953, -0.117), 0.388);
  await look('sign', blade, 0.603);
  await walk(front(4.874, 3.083));
  await look('across', front(0.294, -0.027), 0.244);
  await look('passage', front(7.734, -2.176), 0.148);
  await walk(front(7.613, 2.562));
  await look('return', door, 0.202);
  await look('threshold', front(9.128, -1.586), 0.042);
  if (!baseline) {
    await walk(front(7.294, -2.452));
    await look('arch', front(6.411, -8.513), 0.083);
    await walk(front(7.613, 2.562));
  }
  await walk(front(10.659, 4.381));
  await look('join', front(5.343, 0.033), 0.317);
  await walk(front(15.148, 3.442));
  await look('house', front(15.399, -0.016), 0.209);
  await walk(front(18.968, 4.345));
  await look('west', front(1.138, 0.031), 0.116);
  await walk(front(13.487, 2.856));
  await walk(front(8.863, 3.089));
  await look('corner', blade, 0.213);
  await walk(front(4.955, 2.743));
  await walk(front(2.913, 3.031));
  await walk(front(0.334, 3.692));
  if (!baseline) {
    for (const n of ['Kwadraat_Blade', 'Kwadraat_Entrance', 'Kwadraat_Menu', 'Kwadraat_Passage'])
      assert.equal(await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length, n), 1);
    assert.equal(
      await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length,
        'Kortrijksebaan · Het Kwadraat'),
      0,
    );
  }
  await overhead(front(0.338, -3.397), 59.458, kwadraat.yaw);
});
