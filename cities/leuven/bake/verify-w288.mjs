import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, mamaye, mamayeGable } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(mamaye, u, d);
const end = (u, d) => frontPoint(mamayeGable, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
await streetWalk('w288', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Halfmaartstraat · Mamaye')
    : () => window.scene?.getObjectByName('Mamaye_Inscription');
  const door = front(mamaye.door, 0),
    gable = end(-3.62, 0);
  await arrive(front(12.81, 5.337), door, ready, small);
  await look('west', door, 0.228);
  await walk(front(7.378, 4.52));
  await look('terrace', front(2.674, 0), 0.145);
  await walk(front(0.683, 6.52));
  await page.waitForTimeout(2100);
  await look('front', front(0.683, 0), 0.269);
  await look('upper', front(0.683, 0), 0.803);
  await walk(front(mamaye.door, 4.128));
  await look('steps', door, -0.087);
  await look('treads', door, -0.467);
  await look('plaque', door, 0.432);
  await walk(front(mamaye.door, 1.31));
  await look('door', door, 0.168);
  await walk(front(mamaye.door, 4.686));
  await walk(front(-3.471, 4.433));
  await look('tables', front(-1.918, 0), 0.072);
  await walk(front(-9.784, 5.122));
  await look('east', door, 0.218);
  await look('corner', front(mamaye.left, 0), 0.491);
  await walk(end(-3.61, 7.823));
  await look('side', gable, 0.223);
  await look('bell', gable, 0.772);
  await walk(end(-8.48, 4.863));
  await look('abbey', gable, 0.344);
  await walk(end(-1.758, 4.027));
  await walk(front(-7.895, 4.716));
  await walk(front(10.27, 4.905));
  if (!baseline) {
    for (const name of ['Mamaye_Inscription', 'Mamaye_Gable', 'Mamaye_Deck'])
      assert.equal(await page.evaluate((n) => window.scene.getObjectsByProperty('name', n).length, name), 1);
    assert.equal(
      await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Halfmaartstraat · Mamaye').length),
      0,
    );
  }
  await overhead(front(0.63, -3.741), 54.25, -mamaye.yaw);
});
