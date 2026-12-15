import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { groenveld, groenveldSide, groenveldCorner, frontPoint } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(groenveld, u, d);
const side = (u, d) => frontPoint(groenveldSide, u, d);
const corner = (u, d) => frontPoint(groenveldCorner, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
await streetWalk('w287', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Groenveldstraat · Cafe Groenveld')
    : () => window.scene?.getObjectByName('Groenveld_Banner');
  const door = front(groenveld.door, 0),
    sign = front(1.37, -0.5);
  await arrive(front(-16.074, 4.772), door, ready, small);
  await look('south', front(-5.78, 0), 0.182);
  await walk(front(-10.303, 4.326));
  await look('hall', front(-6.486, 0), 0.187);
  await walk(front(-5.269, 4.033));
  await look('bench', front(-1.532, 0), 0.088);
  await look('join', sign, 0.481);
  await walk(front(groenveld.door, 9.248));
  await look('front', sign, 0.367);
  await look('roof', sign, 0.573);
  await walk(front(groenveld.door, 5.095));
  await look('entry', door, 0.103);
  await look('gable', sign, 0.722);
  await walk(front(groenveld.door, 2.282));
  await look('door', door, 0.027);
  if (!baseline) {
    await walk(front(groenveld.door, 1.091));
    await look('pull', door, -0.151);
  }
  await walk(front(4.385, 2.014));
  await look('window', front(4.884, 0), 0.035);
  await walk(front(5.259, 4.311));
  await look('screen', front(6.042, 0), 0.123);
  await walk(corner(0.806, 7.593));
  await look('corner', corner(0.819, 0), 0.312);
  await walk(corner(0.86, 2.842));
  await look('bevel', corner(0.819, 0), 0.23);
  await walk(side(4.373, 6.596));
  await look('return', side(5.963, 0), 0.306);
  await walk(side(6.074, 2.869));
  await look('side', side(6.044, 0), 0.091);
  await look('fascia', side(6.044, 0), 0.716);
  await walk(side(14.448, 3.529));
  await look('west', side(6.184, 0), 0.231);
  await walk(side(3.107, 2.161));
  await walk(corner(0.792, 4.637));
  await walk(front(4.095, 4.012));
  await walk(front(-3.066, 2.127));
  await walk(front(-11.459, 3.16));
  if (!baseline) {
    for (const n of ['Groenveld_Banner', 'Groenveld_Door', 'Groenveld_Bench'])
      assert.equal(await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length, n), 1);
    assert.equal(
      await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Groenveldstraat · Cafe Groenveld').length),
      0,
    );
  }
  await overhead(front(0, -7.53), 76.8, groenveld.yaw);
});
