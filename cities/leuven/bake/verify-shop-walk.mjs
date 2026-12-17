import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { shopWalk } from '../../../web/src/game/shopWalk.ts';

const [origin = 'http://127.0.0.1:8787', out = 'shots/shop-walk'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 1100, height: 720 }, hasTouch: true });
page.setDefaultTimeout(60000);
const errors = [];
page.on('pageerror', e => errors.push(e.message));
const button = name => page.getByRole('button', { name, exact: typeof name === 'string' });
const preview = page.locator('.postcard-preview[open]');
const shot = name => page.screenshot({ path: join(out, name + '.jpg'), quality: 90 });
async function menu(count) {
  await button('Explore').click();
  await page.getByRole('searchbox').fill('shopfront');
  await button('Shopfront photo walk').click();
  assert.match(await preview.locator('h2').innerText(), new RegExp(count + ' / 5'));
  assert.equal(await preview.locator('.photo-stops button:not(.roam-action)').count(), count);
}
async function arrive(index) {
  await page.waitForFunction(({ x, z }) => {
    const { U, e } = window.lb;
    return Math.hypot(U.uTorch.value.x - x, U.uTorch.value.z - z) < 0.3 && !e.city.pending;
  }, shopWalk[index]);
  await button(/Take postcard/).waitFor();
  console.log('Framed', shopWalk[index].name);
}
async function photograph(index, count) {
  await page.keyboard.press('p');
  await preview.getByRole('img', { name: 'View of ' + shopWalk[index].name }).waitFor();
  assert.match(await preview.locator('p').innerText(), new RegExp(count + ' / 5'));
  await shot(shopWalk[index].id);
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
    if (sessionStorage.getItem('savedVisit')) return;
    sessionStorage.setItem('savedVisit', '1');
    localStorage.setItem('leuven.postcards', '["Rechtestraat"]');
    localStorage.setItem('leuven.dijle.v1', '["banmolen"]');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
  });
  // Enter at the old Acco coordinates facing across the street. An ordinary
  // postcard is still possible, but it does not earn this stop.
  await page.goto(origin + '/?roam=581.14,430.04,0.8793', { waitUntil: 'domcontentloaded' });
  await button('Explore').waitFor();
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  await page.waitForFunction(() => window.lb.e.city.pending === 0);
  await page.keyboard.press('p');
  await button('Back to game').click();
  await menu(0);
  await shot('menu');
  await button(/^Acco/).click();
  await arrive(2);
  await photograph(2, 1);
  const download = page.waitForEvent('download');
  await button('Save postcard').click();
  const file = await download;
  assert.equal(file.suggestedFilename(), 'leuven-acco.jpg');
  const path = join(out, file.suggestedFilename());
  await file.saveAs(path);
  const bytes = await readFile(path);
  assert.ok(bytes.length > 20000 && bytes.readUInt16BE() === 0xffd8);
  await button('Choose view').click();
  await button(/^Acco.*Photographed/).click();
  await arrive(2);
  await photograph(2, 1);
  await button('Walk to next').click();
  await page.locator('.roam-marker').filter({ hasText: /La Filosofia.+on foot/ }).waitFor();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await menu(1);
  await button(/^La Filosofia/).click();
  for (const [index, count] of [[0, 2], [1, 3], [3, 4]]) {
    await arrive(index);
    await photograph(index, count);
    await button('Next view').click();
  }
  await arrive(4);
  await page.setViewportSize({ width: 375, height: 760 });
  const settings = page.locator('.roam-options > summary');
  await settings.tap();
  await page.getByLabel('Language / Taal').selectOption('nl');
  await settings.tap();
  await button(/Maak een postkaart/).tap();
  assert.match(await preview.locator('p').innerText(), /Fotowandeling voltooid · 5 \/ 5/);
  await shot('ice-monki');
  await button('Kies een uitzicht').tap();
  assert.equal(await preview.locator('.photo-stops button').filter({ hasText: 'Gefotografeerd' }).count(), 5);
  await shot('completed');
  await button('Terug naar het spel').tap();
  const saved = await page.evaluate(() => ['postcards', 'dijle.v1', 'stamps', 'shopfronts.v1']
    .map(key => JSON.parse(localStorage.getItem('leuven.' + key))));
  assert.deepEqual(saved, [['Rechtestraat'], ['banmolen'], ['Boekarest'],
    ['acco', 'filosofia', 'lukemieke', 'kaminsky', 'ice-monki']]);
  assert.deepEqual(errors, []);
  console.log('Completed five photos after reload, preserved existing walks and stamps');
} catch (error) {
  await shot('error');
  throw error;
} finally {
  await browser.close();
}
