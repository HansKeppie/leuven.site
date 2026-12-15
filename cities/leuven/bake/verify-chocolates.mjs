import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [origin = 'http://127.0.0.1:8787', out = 'shots/chocolates'] = process.argv.slice(2);
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(origin).hostname));
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 1000, height: 700 }, hasTouch: true });
page.setDefaultTimeout(30000);
const errors = [];
page.on('pageerror', e => errors.push(e.message));
const button = name => page.getByRole('button', { name, exact: typeof name === 'string' });
const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('leuven.stamps') || '[]'));
const panel = page.locator('.chocolates[open]');
const shot = name => page.screenshot({ path: join(out, name + '.jpg'), quality: 82 });
async function check(name) {
  const clipped = await panel.evaluate(panel => panel.scrollWidth > panel.clientWidth + 1 ||
    panel.scrollHeight > panel.clientHeight + 1 ||
    [...panel.querySelectorAll('button')].some(b => b.scrollWidth > b.clientWidth + 1));
  await shot(name);
  assert.equal(clipped, false, name);
}
async function result(label) {
  assert.equal(await panel.locator('[role=status]').innerText(), label);
  assert.equal(await panel.locator('.praline-box button:disabled .praline').count(), 3);
  console.log(label, 'stamps', await saved());
}
try {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.goto(origin + '/?roam=95,73,2.22', { waitUntil: 'domcontentloaded' });
  await button('Explore').click();
  await page.getByRole('searchbox').fill('Bittersweet');
  await button('Bittersweet').click();
  await button('Enter Bittersweet (E)').waitFor();
  assert.equal(await button('Pack chocolates (F)').count(), 0);
  await page.keyboard.press('e');
  await button('Pack chocolates (F)').waitFor();
  await page.keyboard.down('w');
  try {
    await button('Collect praline (E)').waitFor();
  } finally {
    await page.keyboard.up('w');
  }
  await shot('counter');
  await button('Pack chocolates (F)').click();
  await button('Dark ganache').click();
  await button('Hazelnut').click();
  assert.ok(await button('Pack box').isDisabled());
  await button('Raspberry').click();
  await button(/Remove Hazelnut/).click();
  await button('Salted caramel').click();
  await check('selection');
  await button('Pack box').click();
  await result('Dark ganache · Raspberry · Salted caramel');
  assert.deepEqual(await saved(), []);
  await button('Pack another').click();
  await page.keyboard.press('1');
  await page.keyboard.press('Escape');
  await button('Collect praline (E)').waitFor();
  assert.deepEqual(await saved(), []);
  await page.keyboard.press('f');
  await panel.waitFor();
  for (const key of ['Backspace', '2', '2', '4', '3', 'Enter']) await page.keyboard.press(key);
  await result('Hazelnut · Hazelnut · Raspberry');
  assert.deepEqual(await saved(), []);
  await page.keyboard.press('Escape');
  await button('Collect praline (E)').click();
  await button('Back to street (E)').waitFor();
  assert.deepEqual(await saved(), ['Bittersweet']);
  await page.setViewportSize({ width: 390, height: 844 });
  const settings = page.locator('.roam-options > summary');
  await settings.tap();
  await page.getByLabel('Language / Taal').selectOption('nl');
  await settings.tap();
  await button('Pralines inpakken (F)').tap();
  await button('Nog een doosje').tap();
  for (const name of ['Framboos', 'Hazelnoot', 'Gezouten karamel']) await button(name).tap();
  await check('phone');
  await page.setViewportSize({ width: 844, height: 390 });
  await check('landscape');
  await button('Doosje inpakken').tap();
  await result('Framboos · Hazelnoot · Gezouten karamel');
  await check('ready');
  await button('Terug naar de winkel').tap();
  await button('Terug naar de straat (E)').tap();
  await button(/Ga naar binnen bij Bittersweet/).waitFor();
  assert.equal(await button('Pralines inpakken (F)').count(), 0);
  assert.deepEqual(await saved(), ['Bittersweet']);
  assert.deepEqual(errors, []);
} catch (error) {
  await shot('error');
  throw error;
} finally {
  await browser.close();
}
