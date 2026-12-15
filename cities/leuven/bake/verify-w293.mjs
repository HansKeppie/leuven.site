import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { nectar, frontPoint } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(nectar, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
await streetWalk('w293', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Janseniusstraat · Nectar')
    : () => window.scene?.getObjectByName('Nectar_Sign');
  const door = front(nectar.door, -0.67),
    sign = front(nectar.garage, -0.138);

  await arrive(front(-13.163, 2.611), door, ready, small);
  await look('west', front(-4.633, 0), 0.163);
  await walk(front(-5.964, 3.737));
  await look('corner', front(-1.532, 0), 0.069);
  await look('ivy', front(-1.682, 0), 0.476);
  await walk(front(-0.179, 6.847));
  await page.waitForTimeout(3740);
  await look('front', front(-0.062, 0), 0.208);
  await look('upper', front(-0.031, 0), 0.725);
  await walk(front(-0.129, 4.236));
  await look('entry', front(-0.064, 0), 0.011);
  await look('rails', front(-0.429, 0), 0.618);
  await walk(front(nectar.door, 2.171));
  await look('door', door, -0.213);
  await walk(front(-0.712, 1.636));
  await look('step', front(-1.545, -0.22), -0.422);
  await walk(front(1.197, 2.312));
  await look('honey', sign, -0.121);
  await walk(front(1.844, 1.267));
  await look('bee', front(1.945, -0.138), 0.036);
  await walk(front(4.816, 2.561));
  await look('plates', front(1.027, 0), 0.036);
  await walk(front(10.289, 2.693));
  await look('east', front(1.888, 0), 0.22);
  await walk(front(4.043, 1.822));
  await walk(front(-4.806, 1.853));
  await walk(front(-11.336, 2.442));
  if (!baseline) {
    for (const n of ['Nectar_Sign', 'Nectar_Door', 'Nectar_Gate'])
      assert.equal(await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length, n), 1);
    assert.equal(
      await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Janseniusstraat · Nectar').length),
      0,
    );
  }
  await overhead(front(0, -2.16), 48.57, nectar.yaw);
});
