import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-bus-search'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  for (const touch of [false, true]) {
    const page = await browser.newPage({
      viewport: touch ? { width: 360, height: 800 } : { width: 1280, height: 850 },
      isMobile: touch,
      hasTouch: touch,
    });
    await page.addInitScript(() => {
      sessionStorage.setItem('lb.force', '1');
      localStorage.setItem('lb.quality', '"mini"');
      localStorage.setItem('leuven.multiplayer', 'off');
    });
    page.on('pageerror', (e) => errors.push(e.message));
    const activate = (el) => (touch ? el.tap() : el.click());
    await page.goto(origin + '/?roam=1013,-142,-1.34', { waitUntil: 'domcontentloaded' });
    await activate(page.locator('.explore'));
    const panel = page.locator('.bus-planner');
    await activate(panel.locator('summary'));
    const search = panel.getByRole('searchbox', { name: 'Destination stop' });
    const line = panel.getByLabel('Line and direction');
    const stop = panel.getByLabel('Boarding stop');
    const ride = panel.getByRole('button', { name: 'Board at this stop' });
    const choices = panel.getByRole('radio');
    assert.equal(await line.locator('option').count(), 10);
    await search.fill('nowherehere');
    assert.match(await panel.innerText(), /No buses/);
    assert.ok((await ride.isHidden()) && (await stop.isHidden()));
    await search.fill('Sint Michiel');
    assert.equal(await choices.count(), 2);
    await search.press('Escape');
    assert.equal(await search.inputValue(), '');
    assert.equal(await line.locator('option').count(), 10);
    await search.fill('Sint-Michielskerk');
    for (const name of ['Heverlee Campus Arenberg III', 'Leuven Engels Plein'])
      assert.equal(await panel.getByRole('radio', { name: new RegExp('Sint-Michielskerk.*2.*' + name) }).count(), 1);
    assert.equal(await stop.inputValue(), 'Station perron 6');
    assert.equal(await stop.locator('option').count(), 5);
    if (touch) {
      await activate(choices.last());
    } else {
      await search.press('ArrowDown');
      await page.keyboard.press('ArrowRight');
    }
    assert.ok(await choices.last().isChecked());
    assert.equal(await stop.inputValue(), 'H.Hartkliniek');
    assert.equal(await stop.locator('option').count(), 13);
    assert.equal(await panel.locator('p').textContent(), 'Sint-Michielskerk');
    if (!touch) {
      await page.keyboard.press('ArrowLeft');
      assert.ok(await choices.first().isChecked());
      await stop.selectOption({ label: 'Rector De Somerplein perron C' });
    }
    await panel.evaluate((p) => p.scrollIntoView({ block: 'center' }));
    assert.ok(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
    await page.screenshot({ path: join(out, touch ? 'mobile.jpg' : 'desktop.jpg'), quality: 90 });
    await activate(ride);
    const head = page.locator('.street-head');
    await head.filter({ hasText: touch ? 'H.Hartkliniek' : 'Rector De Somerplein' }).waitFor();
    console.log(touch ? 'Touch' : 'Keyboard', await head.innerText());
    await page.keyboard.press('z');
    await head.filter({ hasText: 'Sint-Michielskerk' }).waitFor();
    console.log('At the destination', await head.innerText());
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
