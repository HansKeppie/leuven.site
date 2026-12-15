import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { ground } from '../../../shared/denDreef.ts';
const [base = 'http://localhost:8787', out = '/tmp/leuven-precision'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1250, height: 840 } });
  page.setDefaultTimeout(25000);
  page.on('pageerror', (err) => errors.push(err.message));
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
  });
  const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 90 });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const status = (text) => page.locator('.street-head span').first().filter({ hasText: text }).waitFor();
  const open = async (name) => {
    await button('Explore').click();
    await button(name).click();
  };
  const position = () =>
    page.evaluate(() => {
      const { x, y, z } = window.lb.U.uTorch.value;
      return { x, y, z };
    });
  const result = page.locator('.landing-result');
  const land = async (threshold, name) => {
    await status('Precision landing');
    await page.waitForFunction(
      ({ x, z, threshold }) => {
        const p = window.lb.U.uTorch.value;
        return Math.hypot(p.x - x, p.z - z) <= threshold;
      },
      { ...ground, threshold },
    );
    await page.keyboard.down('Shift');
    console.log(name, 'descending', await position());
    await shot(name + '-approach');
    await result.waitFor();
    await page.keyboard.up('Shift');
    const p = await position();
    const d = Math.hypot(p.x - ground.x, p.z - ground.z);
    console.log(name, p, d);
    assert.ok(Math.abs(p.y - 1.43 - ground.y) < 0.02, 'shoes meet stadium turf');
    assert.equal(await result.locator('strong').innerText(), d.toFixed(1) + ' m from the centre');
    await shot(name);
    return d;
  };
  try {
    await page.goto(base + '/?roam=95,73,2.22', { waitUntil: 'domcontentloaded' });
    await status('Free roam');
    await open('Precision landing · Den Dreef');
    await button('Retry landing (Z)').waitFor();
    await shot('launch');
    await page.keyboard.press('KeyZ');
    const first = await land(70, 'first');
    await button('Try landing again').click();
    const second = await land(51, 'second');
    assert.ok(Math.min(first, second) < 7, 'a landing inside the outer ring');
    await button('Keep exploring').click();
    await result.waitFor({ state: 'hidden' });
    await open('Paraglide');
    await status('Paraglide');
    assert.equal(await button('Retry landing (Z)').isVisible(), false);
    await open('Precision landing · Den Dreef');
    await status('Precision landing');
    assert.ok((await position()).x > 400, 'library launch retained');
    await button('Free flight (F)').click();
    await status('Paraglide');
    assert.equal(await button('Retry landing (Z)').isVisible(), false);
    await button('Back to square (E)').click();
    await status('Free roam');
    assert.deepEqual(errors, []);
  } catch (e) {
    console.log(
      'Page',
      errors,
      await position(),
      await page
        .locator('.street-head')
        .innerText({ timeout: 2000 })
        .catch(() => ''),
    );
    await shot('failed');
    throw e;
  }
} finally {
  await browser.close();
}
