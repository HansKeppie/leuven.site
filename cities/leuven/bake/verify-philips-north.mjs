import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { philipsHomes } from '../../../shared/philipsHomes.ts';
import { uphill, uphillLocal } from '../../../shared/philipsNorth.ts';

await streetWalk('philips-north', async ({ page, arrive, look, walk, overhead }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () => window.scene.getObjectByName('Philipslaan · villas')?.children.length === 14;
  const light = async (value) => {
    for (let i = 0; i < 4; i++) {
      if ((await page.getByLabel('Street lighting').inputValue()) === value) break;
      await page.keyboard.press('l');
    }
    await page.waitForFunction(
      (night) => (night ? window.lb.U.uNight.value > 0.8 : window.lb.U.uNight.value < 0.1),
      value === 'night',
    );
  };
  for (const [name, u, d, s] of [
    ['south', -3, 26, 1],
    ['mid', 0, 111, -1],
    ['north', 2, 195, -1],
  ]) {
    await arrive(uphill(u, d), uphill(u, d + 26 * s), ready);
    await light('day');
    await look(name, uphill(u, d + 26 * s), -0.015);
    await look(name + '-west', uphill(-14, d + 16 * s), 0.052);
    await look(name + '-east', uphill(14, d + 14 * s), 0.056);
    await light('night');
    await look(name + '-night', uphill(u, d + 26 * s), -0.015);
    await look(name + '-night-west', uphill(-14, d + 16 * s), 0.052);
    await look(name + '-night-east', uphill(14, d + 14 * s), 0.056);
  }
  for (const number of [14, 21]) {
    const h = philipsHomes.find((h) => h.number === number);
    const target = h.point(h.door, 1.28);
    const { v } = uphillLocal(target.x, target.z);
    const start = uphill(number % 2 ? 2.54 : -4.68, v);
    await arrive(start, target, ready, number === 21);
    await light('day');
    await look('entrance-' + number, h, 0.121);
    await walk(target);
    await look('door-' + number, h.point(h.door, 0), -0.037);
    await walk(start);
    assert.equal(await page.evaluate(() => window.scene.getObjectByName('Philipslaan · villas').visible), true);
  }
  await overhead(uphill(0, 115), 245);
});
