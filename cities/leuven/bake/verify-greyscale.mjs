import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const [base = 'http://localhost:8787', out = '/tmp/leuven-greyscale'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  page.setDefaultTimeout(45000);
  page.on('pageerror', (err) => errors.push(err.message));
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
    localStorage.setItem('leuven.walkTips.v1', 'seen');
  });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setEmulatedVisionDeficiency', { type: 'achromatopsia' });
  await page.goto(base + '/?roam=979,-108,0', { waitUntil: 'domcontentloaded' });
  await page.locator('.boot').waitFor({ state: 'detached', timeout: 90000 });
  const map = page.locator('.street-minimap');
  const capture = async (name, shape) => {
    await map.locator(shape).waitFor();
    assert.ok((await map.boundingBox()).width <= 100);
    const r = await map.locator(shape).boundingBox();
    console.log(name, r);
    assert.ok(r.width >= 7 && r.height >= 7);
    await page.screenshot({ path: join(out, name + '.png') });
  };
  await button('Explore').tap();
  await page.getByLabel('How to explore').selectOption('mark');
  await button('Martelarenplein').tap();
  await capture('destination', 'circle.minimap-target');
  await page.keyboard.down('w');
  await page.locator('.roam-marker').waitFor({ state: 'hidden', timeout: 9000 });
  await page.keyboard.up('w');
  await button('Explore').tap();
  await button('Bakery delivery · Vismarkt').tap();
  await button('Start bread run (E)').tap();
  await button('Follow route (Z)').waitFor();
  await capture('delivery', 'path.minimap-parcel');
  assert.equal(await map.locator('.minimap-target').isVisible(), false);
  await button('Follow route (Z)').tap();
  await button('Deliver bread (E)').tap();
  await page.locator('.roam-marker').filter({ hasText: 'Vissersstraat' }).waitFor();
  await button('Dismount').tap();
  await button('Explore').tap();
  await button('Paraglide').tap();
  await capture('updraft', 'path.minimap-updraft');
  assert.equal(await map.locator('.minimap-parcel').isVisible(), false);
  await page
    .locator('.glide-rate.rising span')
    .filter({ hasText: /Thermal$/ })
    .waitFor();
  const y = await page.evaluate(() => window.lb.U.uTorch.value.y);
  await page.waitForFunction((h) => window.lb.U.uTorch.value.y > h + 3, y);
  console.log('Walked to Martelarenplein, delivered bread, gained 3 m in rising air');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
