import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';
import { motorwayPoint as at, motorwayLocal } from '../../../shared/rennes.ts';

await lightingWalk('Brusselsesteenweg', async ({ page, arrive, position, select, look, walk, shot, phone }) => {
  for (const [name, sign, axis, upper] of [
    ['west', 1, 6.1, false],
    ['east', -1, -7.42, false],
    ['north', 1, 5.7, true],
    ['south', -1, -5.7, true],
    ['cycle-west', 1, 17.57, false],
    ['cycle-east', -1, -16.88, false],
  ]) {
    const road = (t) => (upper ? at(t * sign, axis) : at(axis - 0.108 * t * sign, -t * sign));
    const start = road(upper ? -37 : -25),
      end = road(upper ? 37 : 25);
    await arrive(start, end);
    await select('Street lighting', sign > 0 ? 'day' : 'night');
    await select('Weather', sign > 0 ? 'clear' : 'rain');
    await look(name, end, -0.095);
    await page.keyboard.press('c');
    await page.waitForTimeout(420);
    const before = Date.now();
    let captured = false,
      progress = -Infinity;
    await page.keyboard.down('w');
    try {
      while (Date.now() - before < 24000) {
        const { x, z } = await position(),
          { u, v } = motorwayLocal(x, z);
        progress = sign * (upper ? u : -v);
        if (Math.abs(progress) < 9) {
          const y = await page.evaluate(() => window.cam.position.y);
          assert.ok(upper ? y > 65 : y < 64.45, name + ' ' + y);
          if (!captured && progress > -1) {
            await shot(name + '-centre');
            captured = true;
          }
        }
        if (progress > (upper ? 31 : 18)) break;
        await page.waitForTimeout(55);
      }
    } finally {
      await page.keyboard.up('w');
    }
    console.log(name, progress, Date.now() - before);
    assert.ok(captured && progress > (upper ? 31 : 18));
  }
  await phone(at(6.1, 0), at(3.4, -25));
  await page.keyboard.press('h');
  await walk(at(4.39, -15.86));
  await look('mini', at(8.7, 25), 0.082);
});
