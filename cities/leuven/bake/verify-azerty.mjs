import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const [base = 'http://localhost:8787', out = '/tmp/leuven-azerty'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 840 } });
  page.setDefaultTimeout(45000);
  page.on('pageerror', (err) => errors.push(err.message));
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
  });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const settings = page.locator('.roam-options > summary');
  const layout = page.getByLabel('Keyboard layout');
  const help = page.locator('.street-help');
  const cdp = await page.context().newCDPSession(page);
  // Chromium uses US physical codes on all layouts. Emulate the printable
  // Belgian key and its actual physical position together.
  const keyEvent = (type, key) =>
    cdp.send('Input.dispatchKeyEvent', {
      type,
      key,
      code: { z: 'KeyW', q: 'KeyA', w: 'KeyZ', m: 'Semicolon', ' ': 'Space' }[key] ?? 'Key' + key.toUpperCase(),
    });
  const press = async (key) => {
    await keyEvent('rawKeyDown', key);
    await keyEvent('keyUp', key);
  };
  const capture = (name) => page.screenshot({ path: join(out, name + '.png') });
  const pos = () => page.evaluate(() => window.lb.U.uTorch.value.toArray().slice(0, 3));
  const select = async (name) => {
    await press('m');
    await page.locator('.roam-guide').getByRole('button', { name, exact: true }).click();
  };
  await page.goto(base + '/?roam=979,-127,2.04', { waitUntil: 'domcontentloaded' });
  await page.locator('.boot').waitFor({ state: 'detached', timeout: 90000 });
  await help.filter({ hasText: 'WASD' }).waitFor();
  await settings.click();
  await layout.selectOption('azerty');
  await settings.click();
  await page.locator('.walk-tips').filter({ hasText: 'Z Q S D' }).waitFor();
  await help.filter({ hasText: 'ZQSD' }).waitFor();
  await capture('walking');
  await button('Dismiss walking tips').click();
  for (const key of ['z', 'q']) {
    const [x, , z] = await pos();
    await keyEvent('rawKeyDown', key);
    await page.waitForFunction(
      ([x, z]) => {
        const p = window.lb.U.uTorch.value;
        return Math.hypot(p.x - x, p.z - z) > 1.2;
      },
      [x, z],
    );
    await keyEvent('keyUp', key);
  }
  await press('c');
  await help.filter({ hasText: 'Z pedal' }).waitFor();
  await press('c');
  await button('Ride board').waitFor();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await help.filter({ hasText: 'ZQSD' }).waitFor();
  assert.equal(await layout.inputValue(), 'azerty');
  await select('Play piano · Sint-Donatuspark');
  await button('Play piano (E)').waitFor();
  await press('e');
  async function play(selector, name) {
    const keyboard = page.locator(selector + ' .piano-keys');
    await keyboard.waitFor();
    assert.equal((await keyboard.locator('kbd').allTextContents()).join(''), 'QZSEDFTGYHUJK');
    for (const [key, note] of [
      ['q', 'C'],
      ['z', 'C♯'],
    ]) {
      await keyEvent('rawKeyDown', key);
      await keyboard
        .getByRole('button', { name: 'Play ' + note, exact: true })
        .and(page.locator('.lit'))
        .waitFor({ timeout: 4000 });
      await keyEvent('keyUp', key);
    }
    await capture(name);
    await page.keyboard.press('Escape');
    await keyboard.waitFor({ state: 'hidden' });
  }
  await play('.park-piano', 'piano');
  await select('Play organ · Sint-Michielskerk');
  await play('.organ-console', 'organ');
  await button('Exit church (W)').waitFor();
  await press('w');
  await button('Enter church (E)').waitFor();
  await select('Paraglide');
  await help.filter({ hasText: 'Q / D steer' }).waitFor();
  const [, y] = await pos();
  await keyEvent('rawKeyDown', ' ');
  await page.waitForFunction((y) => window.lb.U.uTorch.value.y > y + 8, y);
  await keyEvent('keyUp', ' ');
  await capture('lift');
  await settings.click();
  await layout.selectOption('qwerty');
  await settings.click();
  await help.filter({ hasText: 'A / D steer' }).waitFor();
  assert.deepEqual(errors, []);
  console.log('ZQSD, C mount and dismount, M, W exit, piano, organ, Space lift and QWERTY restore passed');
} finally {
  await browser.close();
}
