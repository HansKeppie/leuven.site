import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, rebost } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(rebost, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
await streetWalk('w341', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Tervuursestraat · Lo Robost')
    : () => window.scene?.getObjectByName('LoRebost_Door');
  const door = front(rebost.door, 0),
    sign = front(-0.367, -0.301);
  await arrive(front(-12.4, 3.04), door, ready, small);
  await look('south', front(-3.41, 0), 0.146);
  await walk(front(-5.238, 2.468));
  await look('step', sign, 0.06);
  await look('join', front(-0.772, 0), 0.582);
  await walk(front(0, 8.67));
  await look('front', front(0, 0), 0.338);
  await look('roof', front(0, 0), 0.613);
  // Let any approaching bus pass before stepping back to the entrance.
  await page.waitForFunction(
    ({ x, z, yaw }) =>
      !window.scene.children.some(
        (o) =>
          o.visible &&
          o.name.startsWith('Bus ') &&
          (o.position.x - x) * Math.sin(yaw) + (o.position.z - z) * Math.cos(yaw) < 6.65 &&
          Math.hypot(o.position.x - x, o.position.z - z) < 14,
      ),
    rebost,
  );
  await walk(front(-0.16, 4.724));
  await look('entry', front(-0.16, 0), 0.059);
  await look('upper', front(0, 0), 0.83);
  await walk(front(-0.55, 2.088));
  await look('window', sign, -0.035);
  await walk(front(rebost.door, 2.304));
  await look('door', door, -0.104);
  if (!baseline) {
    await walk(front(rebost.door, 1.281));
    await look('pull', door, -0.152);
  }
  await walk(front(4.385, 2.014));
  await look('return', door, 0.067);
  await walk(front(7.592, 4.523));
  await look('north', front(1.47, 0), 0.324);
  await walk(front(13.073, 2.814));
  await walk(front(4.464, 1.832));
  await walk(front(-4.2, 1.69));
  await walk(front(-10.481, 2.105));
  if (!baseline) {
    for (const n of ['LoRebost_Sign', 'LoRebost_Door', 'LoRebost_Steps'])
      assert.equal(await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length, n), 1);
    assert.equal(
      await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Tervuursestraat · Lo Robost').length),
      0,
    );
  }
  await overhead(front(0, -6.21), 53.6, rebost.yaw);
});
