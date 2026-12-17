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
  const station = origin + '/?roam=1013,-142,0';
  const backwards = origin + '/?roam=581.14,430.04,0.8793';
  await page.goto(station, { waitUntil: 'domcontentloaded' });
  await button('Explore').and(page.locator(':enabled')).waitFor();
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  await page.waitForFunction(() => window.lb.e.city.pending === 0);
  console.log('Station ready');
  await page.keyboard.press('p');
  assert.match(await preview.locator('p').innerText(), /Save this view/);
  assert.equal(await button('Frame this detail').count(), 0);
  await button('Back to game').click();
  await menu(0);
  await shot('menu');
  await button('Back to game').click();
  // An old link beside Acco faces away from the books. Keep the shot
  // downloadable, then line up the detail without awarding it yet.
  await page.goto(backwards, { waitUntil: 'domcontentloaded' });
  await button('Explore').and(page.locator(':enabled')).waitFor();
  await page.waitForFunction(() => window.lb.e.city.pending === 0);
  console.log('Facing away from Acco');
  await page.keyboard.press('p');
  assert.match(await preview.locator('p').innerText(), /Try another angle · Acco · Book display/);
  await shot('miss');
  const original = page.waitForEvent('download');
  await button('Save postcard').click();
  await (await original).saveAs(join(out, 'miss-original.jpg'));
  assert.equal((await readFile(join(out, 'miss-original.jpg'))).readUInt16BE(), 0xffd8);
  await button('Frame this detail').press('Enter');
  await arrive(2);
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage['leuven.shopfronts.v1'] || '[]')), []);
  await photograph(2, 1);
  assert.equal(await button('Frame this detail').count(), 0);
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
  for (const url of [station, backwards]) {
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await button('Verken').tap();
    await page.getByRole('searchbox').fill('postkaart');
    await button(/^Maak hier een postkaart/).tap();
    const retry = button('Breng dit detail in beeld');
    if (url === station) {
      assert.match(await preview.locator('p').innerText(), /Bewaar dit uitzicht/);
      assert.equal(await retry.count(), 0);
    } else {
      assert.match(await preview.locator('p').innerText(), /Probeer een andere hoek · Acco · Boeken in de etalage/);
      await shot('phone-miss');
      await retry.tap();
      await button(/^Maak een postkaart/).tap();
      assert.match(await preview.locator('p').innerText(), /Fotowandeling voltooid · 5 \/ 5/);
    }
    await button('Terug naar het spel').tap();
  }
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
