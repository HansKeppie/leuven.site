import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';
import { sunMoon } from '../../../web/src/engine/sky.ts';
import { streetSceneTime } from '../../../web/src/game/streetSky.ts';

await lightingWalk('Evening light', async ({ page, arrive, walk, shot, phone, select, look }) => {
  const square = { x: 413, z: 140 },
    front = { x: 482, z: 182 };
  const day = Date.UTC(2026, 7, 3, 14);
  const sunset = streetSceneTime('dusk', day);
  await page.clock.setFixedTime(new Date(day));
  await page.setViewportSize({ width: 1120, height: 710 });
  await arrive(square, front);
  await select('Street lighting', 'dusk');
  await select('Travel motion', 'reduced');
  await select('Weather', 'clear');
  await walk({ x: 414, z: 140.5 });
  await look('library', front, 0.207);
  const before = await page.evaluate(() => window.lb.U.uTorch.value.toArray());
  await select('Street lighting', 'live');
  await page.keyboard.press('h');
  const button = (name) => page.getByRole('button', { name, exact: true });
  await button('Explore').click();
  await page.getByRole('searchbox').fill('sunset');
  await button('Sunset views').click();
  await page.locator('.sunset-view[open]').waitFor();
  await page.waitForFunction(() => window.lb.U.uTwilightMix.value > 0.99 && !window.lb.e.city.pending);
  await shot('sunset');
  await button('Original lighting').click();
  for (const [minute, name] of [
    [-40, 'golden'],
    [0, 'warm'],
    [13, 'above'],
    [16, 'setting'],
    [19, 'below'],
    [32, 'pink'],
    [55, 'blue'],
    [80, 'late'],
  ]) {
    const at = Math.floor(sunset / 60000 + minute) * 60000;
    await page.clock.setFixedTime(new Date(at));
    const alt = sunMoon(at).sun.alt;
    await page.waitForFunction(
      (a) => Math.abs(window.lb.U.uSunDisc.value.y - Math.sin((a * Math.PI) / 180)) < 0.00001,
      alt,
      { timeout: 5000 },
    );
    const result = await page.evaluate(() => {
      const { uTwilightMix, uSunDir, uSunDisc } = window.lb.U;
      return {
        shadow: (Math.asin(uSunDir.value.y) * 180) / Math.PI,
        sun: (Math.asin(uSunDisc.value.y) * 180) / Math.PI,
        blend: uTwilightMix.value,
      };
    });
    console.log(name, result);
    assert.ok(Math.abs(result.sun - alt) < 0.001);
    assert.ok(Math.abs(result.shadow - Math.max(alt, 3.2)) < 0.001);
    await page.waitForTimeout(140);
    await shot(name);
  }
  await button('Next view').click();
  await page.waitForTimeout(600);
  await shot('roof');
  await button('Next view').click();
  await page.waitForTimeout(650);
  await shot('quay');
  await button('Sunset').click();
  await page.waitForTimeout(600);
  await shot('harbour');
  await button('End outing').click();
  await page.waitForFunction(() => window.lb.U.uSunDisc.value.y < 0);
  const after = await page.evaluate(() => window.lb.U.uTorch.value.toArray());
  assert.ok(Math.hypot(before[0] - after[0], before[2] - after[2]) < 0.1);
  await select('Street lighting', 'dusk');
  await select('Weather', 'rain');
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
  await shot('rain');
  await phone(square, front);
  await select('Street lighting', 'dusk');
  await page.waitForFunction(() => window.lb.U.uTwilightMix.value > 0.99);
  await shot('phone-dusk');
});
