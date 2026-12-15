import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [origin = 'http://127.0.0.1:8787', out = 'shots/context-loss'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 900, height: 620 } });
page.setDefaultTimeout(60000);
const errors = [];
page.on('pageerror', (err) => errors.push(err.message));
const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 90 });
const position = () => page.evaluate(() => {
  const { x, z } = window.lb.U.uTorch.value;
  return { x, z };
});
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
async function playable() {
  await page.waitForSelector('.street-head span:text("Free roam")');
  await page.waitForFunction(() => {
    const { e, U } = window.lb, { x, z } = U.uTorch.value;
    return !e.r.getContext().isContextLost() && e.r.info.render.calls > 0 && e.city.groundLoaded(x, z);
  });
  return position();
}
async function walk(key, metres) {
  const start = await position();
  await page.keyboard.down(key);
  await page.waitForFunction(({ start, metres }) => {
    const { x, z } = window.lb.U.uTorch.value;
    return Math.hypot(start.x - x, start.z - z) >= metres;
  }, { start, metres });
}
async function lose() {
  const last = await page.evaluate(() => {
    const { e, U } = window.lb;
    const extension = e.r.getContext().getExtension('WEBGL_lose_context');
    if (!extension) throw Error('WEBGL_lose_context required for the check');
    const { x, z } = U.uTorch.value;
    extension.loseContext();
    return { x, z };
  });
  await page.getByRole('dialog', { name: 'Graphics interrupted' }).waitFor();
  return last;
}
async function preview() {
  await page.waitForFunction(() => {
    const film = document.querySelector('.fall video');
    return film?.readyState >= 2 && film.videoWidth > 0 && !document.querySelector('.boot');
  });
}

try {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('checking')) {
      sessionStorage.setItem('checking', '1');
      sessionStorage.setItem('lb.force', '1');
      localStorage.setItem('leuven.multiplayer', 'off');
      localStorage.setItem('leuven.return.v1', 'off');
      localStorage.setItem('lb.quality', '"low"');
    }
    if (location.search.includes('no-webgl')) {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type === 'webgl2' ? null : get.call(this, type, ...args);
      };
    }
  });
  await page.goto(origin + '/?roam=1013,-142,-1.34', { waitUntil: 'domcontentloaded' });
  const start = await playable();
  await walk('w', 12);
  const reloading = page.waitForEvent('domcontentloaded');
  const last = await lose();
  await page.keyboard.up('w');
  await shot('interrupted');
  await reloading;
  const resumed = await playable();
  assert.ok(distance(last, resumed) < 1, JSON.stringify({ last, resumed }));
  assert.equal(await page.evaluate(() => window.lb.e.quality), 'mini');
  assert.equal(await page.locator('select[aria-label="Resolution"]').inputValue(), 'mini');
  assert.equal(await page.evaluate(() => localStorage.getItem('lb.quality')), '"low"');
  assert.equal(await page.evaluate(() => localStorage.getItem('leuven.return.v1')), 'off');
  await walk('s', 3);
  await page.keyboard.up('s');
  const walked = await position();
  await shot('resumed');
  console.log({ start, last, resumed, walked });
  await page.getByRole('button', { name: 'Map', exact: true }).click();
  await page.locator('#b-settings').click();
  assert.equal(await page.locator('.d-settings .chips .on').textContent(), '0.6 MP');

  // A second interruption must stop the automatic retry cycle.
  await lose();
  await preview();
  const retry = page.getByRole('button', { name: 'Restart city' });
  await retry.waitFor();
  await shot('restart');
  await retry.click();
  await page.getByRole('button', { name: 'Free roam', exact: true }).waitFor();
  assert.equal(await page.evaluate(() => sessionStorage.getItem('lb.lost')), null);

  // When the retry counter cannot be stored, wait for a deliberate restart.
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'lb.lost') throw new DOMException('Storage blocked', 'SecurityError');
      return write.call(this, key, value);
    };
  });
  await lose();
  await page.waitForTimeout(1700);
  await page.getByText('Restart the city to continue.').waitFor();
  await Promise.all([page.waitForEvent('domcontentloaded'), retry.click()]);
  await page.getByRole('button', { name: 'Free roam', exact: true }).waitFor();

  await page.goto(origin + '/?no-webgl&roam=1013,-142,-1.34', { waitUntil: 'domcontentloaded' });
  await preview();
  assert.match(await page.locator('.fall').innerText(), /needs WebGL 2/);
  assert.equal(await retry.count(), 0);
  await shot('no-webgl');
  assert.deepEqual(errors, []);
  await writeFile(join(out, 'report.json'), JSON.stringify({ start, last, resumed, walked, errors }, null, 2));
  console.log('Verified restart, blocked storage and WebGL 2 fallback');
} catch (error) {
  console.error(page.url(), errors, await page.locator('.street-head, .graphics-restart, .fall').allInnerTexts());
  await shot('failed');
  throw error;
} finally {
  await browser.close();
}
