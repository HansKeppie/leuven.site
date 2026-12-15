import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, rawette, rawetteSide } from '../../../shared/fittedFronts.ts';
const front = (u, d) => frontPoint(rawette, u, d),
  side = (u, d) => frontPoint(rawetteSide, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
await streetWalk('w274', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:24:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Den Tempst · Rawette')
    : () => window.scene?.getObjectByName('Rawette_Flags');
  const door = front(rawette.door, 0);
  await arrive(front(-16.91, 4.41), door, ready, small);
  await look('north', door, 0.203);
  await walk(front(-7.23, 4.83));
  await look('panes', front(-8.504, 0), 0.122);
  await walk(front(rawette.door, 9.23));
  await look('front', door, 0.17);
  await look('upper', door, 0.698);
  await walk(front(rawette.door, 3.664));
  await look('door', door, 0.083);
  await walk(front(rawette.door, 1.327));
  await walk(front(rawette.door, 2.067));
  await walk(front(0.082, 1.92));
  await look('glass', front(0.082, 0), 0.02);
  await walk(front(7.884, 4.495));
  await look('corner', front(4.44, 0), 0.471);
  await look('south', door, 0.134);
  await walk(side(4.883, 3.11));
  await look('flags', side(0.155, 0), 0.608);
  await walk(side(7.202, 2.285));
  await look('dress', side(7.202, 0), 0.065);
  await walk(side(16.135, 3.85));
  await look('east', side(6.404, 0), 0.235);
  await walk(side(17.834, 3.461));
  await look('garage', side(17.032, 0), 0.162);
  await walk(side(16.173, 1.611));
  await walk(side(1.46, 2.17));
  await walk(front(5.506, 2.337));
  await walk(front(-13.385, 2.644));
  if (!baseline) {
    for (const name of ['Rawette_Flags', 'Rawette_Door', 'Rawette_Led'])
      assert.equal(await page.evaluate((n) => window.scene.getObjectsByProperty('name', n).length, name), 1);
    assert.equal(
      await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Den Tempst · Rawette').length),
      0,
    );
  }
  await overhead(front(-2.39, -7.95), 58.22, -rawette.yaw);
});
