import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [base = 'http://localhost:8787', out = '/tmp/leuven-large-text'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const errors = [];
const extension = await mkdtemp(join(tmpdir(), 'leuven-zoom-'));
try {
  // Chrome's own tab zoom changes CSS layout as well as devicePixelRatio.
  // Only install this temporary, permissionless extension in the empty test profile.
  await writeFile(
    join(extension, 'manifest.json'),
    JSON.stringify({
      name: 'Test page zoom',
      version: '1.0',
      manifest_version: 3,
      background: { service_worker: 'zoom.js' },
    }),
  );
  await writeFile(join(extension, 'zoom.js'), 'chrome.runtime.onInstalled.addListener(()=>{});');
  for (const phone of [true, false]) {
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      headless: true,
      viewport: phone ? { width: 320, height: 680 } : { width: 1280, height: 900 },
      isMobile: phone,
      hasTouch: phone,
      args: ['--disable-extensions-except=' + extension, '--load-extension=' + extension],
    });
    try {
      const page = context.pages()[0];
      page.setDefaultTimeout(60000);
      page.on('pageerror', (err) => errors.push(err.message));
      await page.addInitScript(() => {
        sessionStorage.setItem('lb.force', '1');
        localStorage.setItem('leuven.multiplayer', 'off');
        localStorage.setItem('lb.quality', '"mini"');
      });
      const suffix = phone ? 'phone' : 'zoom';
      const press = (locator) => (phone ? locator.tap() : locator.click());
      const button = (name) => page.getByRole('button', { name, exact: true });
      const capture = async (name) => {
        await page.screenshot({ path: join(out, suffix + '-' + name + '.png') });
        const shapes = await page
          .locator(
            '.street-actions:visible, .walk-tips:visible, .street-head:visible, .bus-stop:visible, .street-minimap:visible, .street-pad:visible, .roam-jump:visible, .roam-interact button:visible',
          )
          .evaluateAll((elements) =>
            elements.map((el) => ({
              name: el.className,
              text: el.innerText.slice(0, 40),
              ...el.getBoundingClientRect().toJSON(),
              overflow: el.scrollWidth > el.clientWidth + 1,
            })),
          );
        const [width, height] = await page.evaluate(() => [innerWidth, innerHeight]);
        for (const [i, a] of shapes.entries()) {
          assert.ok(
            !a.overflow && a.top >= 0 && a.left >= 0 && a.bottom <= height && a.right <= width,
            JSON.stringify(a),
          );
          for (const b of shapes.slice(i + 1))
            assert.ok(
              a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top,
              JSON.stringify({ a, b }),
            );
        }
      };
      await page.goto(base + '/?roam=979,-127,2.04', { waitUntil: 'domcontentloaded' });
      if (!phone) {
        const sw = context.serviceWorkers()[0] || (await context.waitForEvent('serviceworker'));
        assert.equal(
          await sw.evaluate(async () => {
            const [tab] = await chrome.tabs.query({ active: true });
            await chrome.tabs.setZoom(tab.id, 2);
            return chrome.tabs.getZoom(tab.id);
          }),
          2,
        );
        await page.waitForFunction(() => innerWidth === 640 && devicePixelRatio === 2);
      }
      await page.locator('.boot').waitFor({ state: 'detached', timeout: 90000 });
      const tips = page.locator('.walk-tips p');
      await tips.waitFor();
      const size = (el) => el.evaluate((n) => parseFloat(getComputedStyle(n).fontSize));
      const original = await size(tips);
      const settings = page.locator('.roam-options > summary');
      await press(settings);
      await press(page.getByLabel('Larger text'));
      await press(settings);
      await tips.waitFor();
      assert.ok((await size(tips)) > original);
      await capture('instructions');
      await press(button('Dismiss walking tips'));
      for (const [line, stop] of [
        ['1', 'Kessel-Lo Prov. Recreatiecentr.'],
        ['4a', 'Heverlee Paul Van Ostaijenlaan'],
      ]) {
        await press(button('Explore'));
        const planner = page.locator('.bus-planner');
        if (!(await planner.evaluate((el) => el.open))) await press(planner.locator('summary'));
        const lines = planner.getByLabel('Line and direction');
        const index = (await lines.locator('option').allTextContents()).findIndex((label) =>
          label.startsWith(line + ' '),
        );
        assert.ok(index >= 0);
        await lines.selectOption({ index });
        await planner.getByLabel('Boarding stop').selectOption({ label: stop });
        await press(button('Board at this stop'));
        const sign = page.locator('.bus-stop').filter({ hasText: stop });
        await sign.waitFor();
        const exit = button('Get off (E)');
        await exit.waitFor();
        assert.ok((await size(sign)) >= 18);
        assert.ok((await size(exit)) >= 16);
        await capture('bus-' + line);
        console.log(suffix, await sign.innerText(), await size(sign), await size(exit));
        await press(exit);
        await sign.waitFor({ state: 'hidden' });
      }
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.locator('.street-ui.large-text').waitFor();
      await press(settings);
      assert.ok(await page.getByLabel('Larger text').isChecked());
    } finally {
      await context.close();
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await rm(extension, { recursive: true });
}
