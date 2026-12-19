import assert from 'node:assert/strict';
import { stationDriver } from './stationDriver.mjs';

await stationDriver('Station parking', async ({ page, shot, button, small, tap, cdp }) => {
  const pad = small && (await page.locator('.street-pad').boundingBox());
  const stick = (type, amount) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints:
        type === 'touchEnd' ? [] : [{ x: pad.x + pad.width / 2, y: pad.y + pad.height / 2 - amount * 22, id: 1 }],
    });
  async function drive(dir, done) {
    const key = dir === 1 ? 'w' : 's';
    if (small) {
      await stick('touchStart', 0);
      await stick('touchMove', dir);
    } else await page.keyboard.down(key);
    try {
      await page.waitForFunction(done, null, { timeout: 4000 });
    } finally {
      if (small) {
        await stick('touchEnd', 0);
        await tap('Brake');
      } else {
        await page.keyboard.up(key);
        await page.keyboard.press('Space');
      }
    }
    await page.waitForSelector('.street-head span:text("Driving · 0 km/h")', { timeout: 3500 });
  }
  const hint = page.locator('.street-parking');
  const record = async (step) => {
    console.log(
      small,
      step,
      await hint.textContent(),
      await page.evaluate(() => {
        const { x, z } = window.scene.getObjectByName('Station estate').position;
        return { x, z };
      }),
    );
    await shot((small ? 'mini-' : '') + step);
  };
  const view = async (name) => {
    if (small) await tap(name);
    else await page.keyboard.press('v');
    await page.waitForTimeout(380);
  };
  for (const i of [1, 2]) {
    if (i === 1) assert.match(await hint.textContent(), /Pull forward/);
    if (i === 2) await view('Third person');
    await drive(1, () => window.scene.getObjectByName('Station estate').position.x > 969.46);
    await record('out' + i);
    await hint.filter({ hasText: 'Reverse into' }).waitFor({ timeout: 8000 });
    await drive(-1, () => document.querySelector('.street-parking')?.textContent.startsWith('Brake'));
    await record('back' + i);
    await hint.filter({ hasText: '✓ Parked' }).waitFor({ timeout: 6000 });
    assert.ok(await button('Park and exit (E)').isVisible());
  }
  if (small) await tap('Park and exit (E)');
  else await page.keyboard.press('e');
  await hint.waitFor({ state: 'hidden', timeout: 4500 });
  await page.waitForFunction(() => !window.scene.getObjectByName('Station parking bay').visible);
});
