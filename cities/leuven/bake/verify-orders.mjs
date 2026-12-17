import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [origin = 'http://127.0.0.1:8787', out = 'shots/takeaway'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, hasTouch: true });
page.setDefaultTimeout(45000);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const button = (name) => page.getByRole('button', { name, exact: true });
const panel = page.locator('.takeaway[open]');
const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 90 });

async function play(nl) {
  const name = nl ? 'phone' : 'desktop';
  const press = async (b) => {
    if (nl) return b.tap();
    await b.focus();
    await page.keyboard.press('Enter');
  };
  if (nl) await press(button('Ga Pepas binnen (E)'));
  else {
    await button('Enter Pepas (E)').waitFor();
    await page.keyboard.press('e');
  }
  const pack = button(nl ? 'Bestellingen inpakken (F)' : 'Pack orders (F)');
  await pack.waitFor();
  await shot(name + '-counter');
  const begin = () => (nl ? press(pack) : page.keyboard.press('f'));
  await begin();
  await panel.waitFor();
  const close = button(nl ? 'Sluiten' : 'Close');
  const primary = panel.locator('.roam-action');
  await press(primary);
  await press(panel.locator('fieldset button').first());
  await press(close);
  await panel.waitFor({ state: 'hidden' });
  await begin();
  for (let n = 0; n < 3; n++) {
    await panel.waitFor();
    await shot(name + '-ticket-' + n);
    const order = await panel.locator('li strong').allTextContents();
    assert.equal(order.length, 3);
    await press(primary);
    assert.ok(await primary.isDisabled());
    assert.equal(await panel.locator('[aria-pressed=true]').count(), 0);
    const rows = panel.locator('fieldset');
    for (let i = 0; i < 3; i++) {
      const row = rows.nth(i);
      if (!n && i === 1) {
        const index = (await row.locator('button').allTextContents()).indexOf(order[i]);
        assert.ok(index >= 0);
        await press(row.locator('button').nth((index + 1) % 3));
      } else await press(row.getByText(order[i], { exact: true }));
    }
    await shot(name + '-tray');
    if (!n) {
      await press(primary);
      assert.match(await panel.getByRole('status').textContent(), nl ? /Frieten/ : /Fries/);
      await press(button(nl ? 'Bon bekijken' : 'Check ticket'));
      assert.deepEqual(await panel.locator('li strong').allTextContents(), order);
      await press(primary);
      assert.equal(await panel.locator('[aria-pressed=true]').count(), 3);
      await press(rows.nth(1).getByText(order[1], { exact: true }));
    }
    assert.ok(await panel.evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
    if (nl && n === 1) {
      await page.setViewportSize({ width: 760, height: 375 });
      await shot('landscape');
      assert.ok(await panel.evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
      await page.setViewportSize({ width: 375, height: 760 });
    }
    await press(primary);
    if (n === 2) {
      assert.match(await panel.getByRole('status').textContent(), /2 \/ 3/);
      await shot(name + '-complete');
    }
    await press(primary);
  }
  await panel.getByText(nl ? 'Lees het bonnetje' : 'Read the ticket').waitFor();
  await press(close);
  await panel.waitFor({ state: 'hidden' });
  await press(button(nl ? 'Terug naar de Naamsestraat (E)' : 'Back to Naamsestraat (E)'));
  await button(nl ? 'Ga Pepas binnen (E)' : 'Enter Pepas (E)').waitFor();
}
try {
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', (socket) => socket.close());
  }
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    if (sessionStorage.getItem('savedVisit')) return;
    sessionStorage.setItem('savedVisit', '1');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('leuven.shopfronts.v1', '["acco"]');
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', window.name === 'small' ? '"mini"' : '"medium"');
  });
  await page.goto(origin + '/?roam=-0.53129,301.24994,0.63755&camera=first', { waitUntil: 'domcontentloaded' });
  await play(false);
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  await page.setViewportSize({ width: 375, height: 760 });
  await page.evaluate(() => {
    window.name = 'small';
  });
  await page.goto(origin + '/?roam=-0.53129,301.24994,0.63755&camera=third', { waitUntil: 'domcontentloaded' });
  const settings = page.locator('.roam-options > summary');
  await settings.tap();
  await page.getByLabel('Language / Taal').selectOption('nl');
  await settings.tap();
  await play(true);
  assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.shopfronts.v1']]), [
    '["Boekarest"]',
    '["acco"]',
  ]);
  assert.deepEqual(errors, []);
  console.log('Three tickets, wrong fries, retry, early exit, replay, keyboard, Dutch touch and old stamps passed');
} catch (error) {
  await shot('error');
  console.error(errors);
  throw error;
} finally {
  await browser.close();
}
