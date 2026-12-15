import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const [origin = 'http://localhost:8787', out = '/tmp/map-walk'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  page.setDefaultTimeout(45000);
  page.on('pageerror', (e) => errors.push(e.message));
  const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 92 });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const position = () =>
    page.evaluate(() => {
      const { x, z } = window.lb.U.uTorch.value;
      return { x, z };
    });
  const rig = () =>
    page.evaluate(() => {
      const { x, z, dist } = window.lb.e.rig.goal;
      return [x, z, dist];
    });
  const marker = page.locator('.roam-marker');
  const pin = page.locator('.walk-pin');
  const set = button('Set walking marker');
  const goal = 'Sint-Michielskerk';
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
  });
  await page.goto(origin, { waitUntil: 'domcontentloaded' });
  await page.locator('.boot').waitFor({ state: 'detached' });
  await page.waitForFunction(() => window.lb.app.poi.some((p) => p.n === 'Sint-Michielskerk'));
  await page.locator('#b-search').click();
  const search = page.getByRole('searchbox', { name: 'Search', exact: true });
  await search.fill(goal);
  await search.press('Enter');
  await set.waitFor();
  await shot('selection');
  const camera = await rig();
  await set.click();
  await pin.waitFor();
  assert.deepEqual(await rig(), camera);
  await page.waitForTimeout(1400);
  await shot('marked');
  let last = { x: 95, z: 73 };
  for (let i = 0; i < 2; i++) {
    await button('Free roam').click();
    await marker.filter({ hasText: goal }).waitFor();
    await marker.filter({ hasText: 'on foot' }).waitFor();
    const before = await position();
    assert.ok(Math.hypot(before.x - last.x, before.z - last.z) < 0.02, JSON.stringify({ before, last }));
    await page.keyboard.down('w');
    try {
      await page.waitForFunction(
        ({ x, z }) => {
          const p = window.lb.U.uTorch.value;
          return Math.hypot(p.x - x, p.z - z) > 1.25;
        },
        before,
        { timeout: 10000 },
      );
    } finally {
      await page.keyboard.up('w');
    }
    await page.waitForFunction(() => window.lb.e.city.pending === 0);
    await page.waitForTimeout(450);
    last = await position();
    await shot('walk-' + i);
    console.log(i, before, last, await marker.innerText());
    await button('Map').click();
    await pin.waitFor();
    await button('Clear walking marker · ' + goal).waitFor();
    assert.deepEqual(await rig(), camera);
    if (!i) await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(420);
    await shot('return-' + i);
  }
  await button('Clear walking marker · ' + goal).click();
  await pin.waitFor({ state: 'hidden' });
  await button('Resume here').click();
  await page.locator('.street-head span:text("Free roam")').waitFor();
  assert.equal(await marker.isVisible(), false);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
