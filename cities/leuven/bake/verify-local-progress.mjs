import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const [base = 'http://localhost:8787', out = '/tmp/leuven-progress'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 640 }, hasTouch: true });
  page.setDefaultTimeout(30000);
  page.on('pageerror', (err) => errors.push(err.message));
  const saved = {
    'leuven.pictureQuiz': '3',
    'leuven.jacket': '3',
    'leuven.postcards.v1': '["kerk"]',
    'leuven.postcards': '["Sint-Jan-de-Doperkerk"]',
    'leuven.shopfronts.v1': '["acco","ice-monki"]',
    'leuven.dijle.v1': '["banmolen"]',
    'leuven.contius': '[{"note":0,"stops":2,"at":0,"duration":250}]',
    'leuven.denDreef': '2',
    otherApp: 'keep',
  };
  await page.addInitScript((data) => {
    sessionStorage.setItem('lb.force', '1');
    if (!sessionStorage.seeded) {
      sessionStorage.seeded = 'yes';
      localStorage.setItem('leuven.multiplayer', 'off');
      localStorage.setItem('lb.quality', '"mini"');
      for (const [k, v] of Object.entries(data)) localStorage.setItem(k, v);
    }
    if (sessionStorage.deny)
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('Denied', 'SecurityError');
        },
      });
  }, saved);
  const selector = page.getByLabel('Saved activity', { exact: true });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const state = page.locator('.local-progress [role=status]');
  const check = async () => {
    const actual = await page.evaluate(
      (keys) => Object.fromEntries(keys.map((k) => [k, localStorage.getItem(k)])),
      Object.keys(saved),
    );
    assert.deepEqual(actual, saved);
  };
  const open = async () => {
    await page.locator('.explore:enabled').waitFor();
    await page.locator('.roam-options > summary').tap();
    await page.locator('.local-progress > summary').tap();
    await state.filter({ hasText: /./ }).waitFor();
  };
  const clear = () => button('Clear this activity').tap();
  const confirm = async () => {
    await Promise.all([page.waitForEvent('domcontentloaded'), button('Clear and reload').tap()]);
    await open();
  };
  await page.goto(base + '/?roam=95,73,2.22', { waitUntil: 'domcontentloaded' });
  await open();
  await check();
  assert.equal(await state.innerText(), 'Best score · 3');
  await clear();
  assert.match(await state.innerText(), /Clear Picture quiz/);
  await page.screenshot({ path: join(out, 'confirm.png') });
  await button('Cancel').tap();
  await check();
  await clear();
  await selector.selectOption('jacket');
  assert.equal(await button('Clear and reload').isVisible(), false);
  await selector.selectOption('pictureQuiz');
  await clear();
  await confirm();
  saved['leuven.pictureQuiz'] = null;
  await check();
  assert.equal(await state.innerText(), 'Nothing saved');
  assert.ok(await button('Clear this activity').isDisabled());
  await selector.selectOption('contius');
  assert.equal(await state.innerText(), 'Notes saved · 1');
  await selector.selectOption('shopfronts.v1');
  assert.equal(await state.innerText(), 'Items saved · 2');
  await clear();
  await confirm();
  saved['leuven.shopfronts.v1'] = null;
  await check();
  await selector.selectOption('postcards.v1');
  await clear();
  await confirm();
  saved['leuven.postcards.v1'] = saved['leuven.postcards'] = null;
  await check();
  await selector.selectOption('denDreef');
  await page.evaluate(() => {
    Storage.prototype.removeItem = () => {
      throw new DOMException('Denied', 'SecurityError');
    };
  });
  await clear();
  await button('Clear and reload').tap();
  assert.match(await state.innerText(), /Could not clear/);
  await check();
  await page.evaluate(() => {
    sessionStorage.deny = 'yes';
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await open();
  assert.match(await state.innerText(), /storage is unavailable/);
  assert.ok(await button('Clear this activity').isDisabled());
  await page.screenshot({ path: join(out, 'denied.png') });
  await page.locator('.roam-options > summary').tap();
  await button('Explore').tap();
  await button('Paraglide').waitFor();
  assert.deepEqual(errors, []);
  console.log(
    '320 px · cancel, selection change, isolated quiz, shopfront and legacy postcard clear, reload, denied removal and denied storage passed.',
  );
} finally {
  await browser.close();
}
