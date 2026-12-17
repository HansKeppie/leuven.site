import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [origin = 'http://127.0.0.1:8787', out = 'shots/window-puzzle'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, hasTouch: true });
page.setDefaultTimeout(45000);
const errors = [];
page.on('pageerror', e => errors.push(e.message));
const button = name => page.getByRole('button', { name, exact: true });
const panel = page.locator('.window-puzzle[open]');
const shot = name => page.screenshot({ path: join(out, name + '.jpg'), quality: 90 });
async function open(dutch) {
  await button(dutch ? 'Verken' : 'Explore').click();
  await page.getByRole('searchbox').fill('lukemieke');
  await button(dutch ? 'Zoek het vreemde raam' : 'Find the odd window').click();
  await panel.locator('canvas:visible').waitFor();
  const colors = await panel.locator('canvas').evaluate(canvas => {
    const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
    return new Set(data).size;
  });
  assert.ok(colors > 50);
}
try {
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', route => {
      const req = route.request(), url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', socket => socket.close());
  }
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('leuven.shopfronts.v1', '["acco"]');
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', window.name === 'small' ? '"mini"' : '"medium"');
  });
  await page.goto(origin + '/?roam=95,73,2.22', { waitUntil: 'domcontentloaded' });
  await open(false);
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  await shot('clue');
  await page.keyboard.press('2');
  await panel.getByText('Try another pane.').waitFor();
  await button('Hint').click();
  await panel.getByText('Look for a handle and a small step.').waitFor();
  await page.keyboard.press('3');
  await shot('retry');
  await page.keyboard.press('1');
  await button('Next clue').click();
  await page.keyboard.press('3');
  await button('Next clue').click();
  await page.keyboard.press('2');
  await button('Back to street').click();
  await panel.waitFor({ state: 'hidden' });
  await page.keyboard.down('s');
  await page.waitForTimeout(500);
  await page.keyboard.up('s');
  await shot('street');
  await page.setViewportSize({ width: 375, height: 760 });
  await page.evaluate(() => { window.name = 'small'; });
  await page.goto(origin + '/?roam=172.95,544.84,-2.5952', { waitUntil: 'domcontentloaded' });
  const settings = page.locator('.roam-options > summary');
  await settings.tap();
  await page.getByLabel('Language / Taal').selectOption('nl');
  await settings.tap();
  await open(true);
  assert.equal(await page.evaluate(() => window.lb.e.tier), 'mini');
  await button('Tip').tap();
  await shot('hint');
  await button('Links').tap();
  await button('Volgende vraag').tap();
  await button('Rechts').tap();
  await button('Volgende vraag').tap();
  await button('Midden').tap();
  await shot('complete');
  await button('Terug naar de straat').tap();
  assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.shopfronts.v1']]),
    ['["Boekarest"]', '["acco"]']);
  assert.deepEqual(errors, []);
  console.log('Three clues, two misses, hint, keyboard, touch and saved progress passed');
} catch (error) {
  await shot('error');
  console.error(errors);
  throw error;
} finally {
  await browser.close();
}
