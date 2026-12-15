import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const [base = 'http://localhost:8787', out = '/tmp/leuven-ceiling'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 980, height: 700 } });
  page.setDefaultTimeout(110000);
  page.on('pageerror', (err) => errors.push(err.message));
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
  });
  const button = (name) => page.getByRole('button', { name, exact: true });
  await page.goto(base + '/?roam=401,104,-2.46', { waitUntil: 'domcontentloaded' });
  await button('Explore').click();
  await button('Paraglide').click();
  await button('Dismiss flight tips').click();
  const gauge = page.locator('.glide-rate');
  const label = gauge.locator('span');
  const capture = async (name) => {
    const text = await gauge.innerText();
    console.log(name, text);
    await page.screenshot({ path: join(out, name + '.jpg'), quality: 83 });
    return text;
  };
  const climb = async (pass) => {
    await page.keyboard.down('Space');
    await gauge.locator('.glide-limit').waitFor();
    await label.filter({ hasText: 'Lift easing' }).waitFor();
    const easing = await capture('easing-' + pass);
    assert.match(easing, /320 m limit/);
    await label.filter({ hasText: 'Ceiling' }).waitFor();
    await page.waitForTimeout(1400);
    const top = await capture('top-' + pass);
    assert.match(top, /320 m limit/);
    await page.keyboard.up('Space');
  };
  await climb(1);
  await page.keyboard.down('Shift');
  await label.filter({ hasText: 'Descending' }).waitFor();
  await page.waitForFunction(() => parseInt(document.querySelector('.glide-rate span').textContent) < 280);
  assert.equal(await gauge.locator('.glide-limit').isVisible(), false);
  assert.doesNotMatch(await capture('below'), /Ceiling|limit|easing/);
  await page.keyboard.up('Shift');
  await climb(2);
  await page.keyboard.down('Shift');
  await label.filter({ hasText: 'Descending' }).waitFor();
  assert.equal(await gauge.locator('.glide-limit').isVisible(), false);
  await page.keyboard.up('Shift');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
