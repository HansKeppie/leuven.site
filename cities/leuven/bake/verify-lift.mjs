import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const [base = 'http://localhost:5173', out = 'shots/inside/flight'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome', headless: true });
const issues = [];
const height = (page) => page.evaluate(() => window.lb.U.uTorch.value.y);
const snapshot = (page, name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 92 });
async function launch(touch) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1400, height: 890 },
    isMobile: touch,
    hasTouch: touch,
  });
  page.setDefaultTimeout(45000);
  page.on('pageerror', (e) => issues.push(e.message));
  page.on('console', (m) => {
    if (/shader error|webgl.*invalid|unavailable|could not load pedestrian/i.test(m.text())) issues.push(m.text());
  });
  await page.addInitScript(() => {
    localStorage.setItem('lb.quality', '"medium"');
    sessionStorage.setItem('lb.force', '1');
  });
  await page.goto(base + '/?roam=401,104,-2.46', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-head span:text("Free roam")');
  for (const button of [page.locator('.explore'), page.getByRole('button', { name: 'Paraglide', exact: true })])
    if (touch) await button.tap();
    else await button.click();
  await page.locator('.glide-rate').waitFor();
  const tips = page.locator('.flight-tips');
  await tips.waitFor();
  const prompt = await tips.innerText();
  assert.match(prompt, touch ? /Lift to climb or Descend to land/ : /Space to climb or Shift to land/);
  assert.match(prompt, /double arrow.*rising air/);
  await page.locator('.minimap-updraft').waitFor();
  await snapshot(page, touch ? 'tips-touch' : 'tips-keyboard');
  const dismiss = tips.getByRole('button', { name: 'Dismiss flight tips' });
  if (touch) await dismiss.tap();
  else await dismiss.click();
  await tips.waitFor({ state: 'hidden' });
  return page;
}
const riseBy = (p, from, amount) => p.waitForFunction((target) => window.lb.U.uTorch.value.y > target, from + amount);
try {
  const p = await launch(false);
  const start = await height(p);
  await p.waitForFunction(
    () =>
      document.querySelector('.glide-rate').classList.contains('rising') &&
      document.querySelector('.glide-rate span').textContent.endsWith('Thermal'),
  );
  const low = await height(p);
  await riseBy(p, low, 5);
  await snapshot(p, 'thermal');
  console.log('Entered rising air', low, await height(p));
  await p.keyboard.down('Space');
  await riseBy(p, start, 60);
  const high = await height(p);
  await snapshot(p, 'climb');
  console.log('Held Space', start, high);
  await p.keyboard.up('Space');
  await p.waitForFunction(() => document.querySelector('.glide-rate strong').textContent.includes('-'));
  await p.keyboard.down('Shift');
  await p.waitForFunction((h) => window.lb.U.uTorch.value.y < h - 20, high);
  await snapshot(p, 'descending');
  await p.waitForSelector('.street-head span:text("Free roam")', { timeout: 95000 });
  await p.keyboard.up('Shift');
  assert.equal(await p.locator('.glide-controls').isVisible(), false);
  console.log('Landed', await height(p));
  await p.locator('.explore').click();
  await p.getByRole('button', { name: 'Paraglide', exact: true }).click();
  await p.locator('.glide-rate').waitFor();
  assert.equal(await p.locator('.flight-tips').isVisible(), false);
  await p.locator('.roam-options > summary').click();
  await p.getByRole('button', { name: 'Replay flight tips' }).click();
  await p.locator('.flight-tips').waitFor();
  await p.close();
  const mobile = await launch(true);
  const cdp = await mobile.context().newCDPSession(mobile);
  async function press(name) {
    const button = await mobile.getByRole('button', { name, exact: true }).boundingBox();
    assert.ok(button);
    const x = button.x + button.width / 2,
      y = button.y + button.height / 2;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  }
  async function release() {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  const origin = await height(mobile);
  await press('Lift');
  await riseBy(mobile, origin, 14);
  await snapshot(mobile, 'touch-lift');
  await release();
  const top = await height(mobile);
  await mobile.setViewportSize({ width: 844, height: 390 });
  await press('Descend');
  await mobile.waitForFunction((h) => window.lb.U.uTorch.value.y < h - 10, top);
  await snapshot(mobile, 'touch-descent');
  await mobile.waitForSelector('.street-head span:text("Free roam")', { timeout: 95000 });
  await snapshot(mobile, 'touch-landed');
  assert.equal(await mobile.locator('.glide-controls').isVisible(), false);
  await release();
  console.log('Touch altitude', origin, top, await height(mobile));
  await mobile.close();
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}
