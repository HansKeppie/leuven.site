import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const [origin = 'http://127.0.0.1:8787', out = 'shots/postcard-upgrade'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 900, height: 610 } });
page.setDefaultTimeout(75000);
const errors = [];
page.on('pageerror', (err) => errors.push(err.message));
const visited = '["Station Leuven", "Grote Markt", "Groot Begijnhof"]';
const trail = page.getByRole('button', { name: 'Begijnhof photo walk', exact: true });
async function check(stage, names, ids) {
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  await trail.waitFor();
  assert.equal(await trail.textContent(), 'Begijnhof photo walk · ' + names.length + ' / 5');
  const stored = await page.evaluate(() => [
    JSON.parse(localStorage.getItem('leuven.postcards')),
    JSON.parse(localStorage.getItem('leuven.postcards.v1')),
    localStorage.getItem('leuven.visited'),
  ]);
  assert.deepEqual(stored, [names, ids, visited]);
  await trail.scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(out, stage + '.jpg'), quality: 90 });
  console.log(stage, await trail.textContent(), names, 'visited places unchanged');
}
try {
  await page.addInitScript((places) => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
    if (!localStorage.getItem('leuven.visited')) {
      localStorage.setItem('leuven.visited', places);
      localStorage.setItem('leuven.postcards', '["Benedenstraat"]');
    }
  }, visited);
  await page.goto(origin + '/?roam=-184.45,905.27,1.524', { waitUntil: 'domcontentloaded' });
  await check('legacy', ['Benedenstraat'], ['benedenstraat']);
  await page.evaluate(() => {
    localStorage.setItem('leuven.postcards', '["Rechtestraat","Sint-Jan-de');
    localStorage.removeItem('leuven.postcards.v1');
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await check('truncated', ['Rechtestraat'], ['rechtestraat']);
  await trail.click();
  await page.getByRole('button', { name: 'Take postcard (P)', exact: true }).waitFor();
  await page.keyboard.press('p');
  const preview = page.locator('.postcard-preview[open]');
  await preview.waitFor();
  assert.match(await preview.locator('p').textContent(), /2 \/ 5/);
  assert.equal(await preview.locator('canvas').getAttribute('aria-label'), 'View of Sint-Jan-de-Doperkerk');
  assert.equal(await page.evaluate(() => localStorage.getItem('leuven.postcards.v1')), '["rechtestraat","kerk"]');
  await page.evaluate(() => localStorage.setItem('leuven.postcards', '["Recht'));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await check('current', ['Rechtestraat', 'Sint-Jan-de-Doperkerk'], ['rechtestraat', 'kerk']);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
