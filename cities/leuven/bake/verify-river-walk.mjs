import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { riverWalk } from '../../../web/src/game/postcards.ts';

const [origin = 'http://127.0.0.1:8787', out = 'shots/river-walk'] = process.argv.slice(2);
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(origin).hostname));
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 1000, height: 700 }, hasTouch: true });
page.setDefaultTimeout(45000);
const errors = [];
page.on('pageerror', e => errors.push(e.message));
const button = name => page.getByRole('button', { name, exact: typeof name === 'string' });
const preview = page.locator('.postcard-preview[open]');
const shot = name => page.screenshot({ path: join(out, name + '.jpg'), quality: 81 });
async function menu(n) {
  await button('Explore').click();
  await page.getByRole('searchbox').fill('dijle');
  await button('Dijle photo walk').click();
  assert.match(await preview.locator('h2').innerText(), new RegExp(n + ' / 3'));
  assert.equal(await preview.locator('.photo-stops button:not(.roam-action)').count(), n);
}
async function arrive(index) {
  const site = riverWalk[index];
  await page.waitForFunction(({ x, z }) => {
    const { U, e } = window.lb;
    return Math.hypot(U.uTorch.value.x - x, U.uTorch.value.z - z) < .3 && !e.city.pending;
  }, site);
  await page.waitForTimeout(1000);
  await shot(site.id);
  console.log(site.name, await page.evaluate(() => window.lb.U.uTorch.value.toArray().slice(0, 3)));
}
try {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.postcards.v1', '["kerk"]');
  });
  await page.goto(origin + '/?roam=95,73,2.22', { waitUntil: 'domcontentloaded' });
  await menu(0);
  await button(/^Kleine Dijle/).click();
  await arrive(1);
  await page.keyboard.press('p');
  assert.match(await preview.locator('p').innerText(), /1 \/ 3.*Brusselsestraat/);
  await shot('preview');
  const download = page.waitForEvent('download');
  await button('Save postcard').click();
  const card = await download;
  assert.equal(card.suggestedFilename(), 'leuven-kleine-dijle.jpg');
  const file = join(out, card.suggestedFilename());
  await card.saveAs(file);
  const bytes = await readFile(file);
  assert.ok(bytes.length > 20000 && bytes.readUInt16BE() === 0xffd8);
  console.log('JPEG', bytes.length);
  await button('Walk to next').click();
  await page.locator('.roam-marker').filter({ hasText: /Brusselsestraat.+on foot/ }).waitFor();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await menu(1);
  await button(/^Kleine Dijle.*Photographed/).waitFor();
  await shot('resume');
  await button(/^Banmolen/).click();
  await arrive(2);
  await button(/Take postcard/).click();
  assert.match(await preview.locator('p').innerText(), /2 \/ 3.*Brusselsestraat/);
  await button('Next view').click();
  await arrive(0);
  await page.setViewportSize({ width: 390, height: 844 });
  const settings = page.locator('.roam-options > summary');
  await settings.tap();
  await page.getByLabel('Language / Taal').selectOption('nl');
  await settings.tap();
  await button(/Maak een postkaart/).tap();
  assert.match(await preview.locator('p').innerText(), /Fotowandeling voltooid · 3 \/ 3/);
  await shot('finished');
  await button('Kies een uitzicht').tap();
  assert.equal(await preview.locator('.photo-stops button').filter({ hasText: 'Gefotografeerd' }).count(), 3);
  await button('Terug naar het spel').tap();
  assert.equal(await preview.count(), 0);
  const saved = await page.evaluate(() => [localStorage['leuven.postcards.v1'], localStorage['leuven.dijle.v1']]);
  assert.deepEqual(saved, ['["kerk"]', '["kleine-dijle","banmolen","brusselsestraat"]']);
  console.log('Completed after reload, preserved Begijnhof', saved);
  assert.deepEqual(errors, []);
} catch (error) {
  await shot('error');
  throw error;
} finally {
  await browser.close();
}
