import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [origin = 'http://127.0.0.1:8787', out = 'shots/walking-bends'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 1100, height: 720 }, hasTouch: true });
page.setDefaultTimeout(60000);
const errors = [];
page.on('pageerror', e => errors.push(e.message));
const button = name => page.getByRole('button', { name, exact: typeof name === 'string' });
const shot = name => page.screenshot({ path: join(out, name + '.jpg'), quality: 90 });
const turn = page.locator('.minimap-bend');
const route = page.locator('.roam-marker');
async function select(name) {
  await button('Explore').click();
  await page.getByLabel('How to explore').selectOption('mark');
  await button(name).click();
  await route.filter({ hasText: name }).filter({ hasText: 'on foot' }).waitFor();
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
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('leuven.walkTips.v1', 'seen');
  });
  await page.goto(origin + '/?roam=1013,-142,2.09235', { waitUntil: 'domcontentloaded' });
  await button('Explore').waitFor();
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  await page.waitForFunction(() => window.lb.e.city.pending === 0);
  await select('De Bruul');
  await turn.filter({ hasText: 'Left 70 m' }).waitFor();
  await shot('left');
  await select('Grote Markt');
  assert.equal(await turn.isVisible(), false);
  await select('Ladeuzeplein');
  await turn.filter({ hasText: 'Right 34 m' }).waitFor();
  await page.keyboard.down('w');
  try {
    await turn.filter({ hasText: 'Right 28 m' }).waitFor({ timeout: 10000 });
  } finally {
    await page.keyboard.up('w');
  }
  await shot('right');
  await button('Ride board').click();
  await turn.waitFor({ state: 'hidden' });
  await button('Dismount').click();
  await turn.waitFor();
  await page.setViewportSize({ width: 375, height: 760 });
  const settings = page.locator('.roam-options > summary');
  await settings.tap();
  await page.getByLabel('Language / Taal').selectOption('nl');
  await settings.tap();
  await turn.filter({ hasText: 'Rechts' }).waitFor();
  assert.match(await page.locator('.street-minimap').getAttribute('aria-label'), /Rechts · \d+ m/);
  const bounds = await turn.boundingBox();
  assert.ok(bounds.x >= 0 && bounds.x + bounds.width < 375);
  await shot('phone');
  // Walk sideways far enough to force the guide to recompute its path.
  const trail = page.locator('.minimap-route');
  const before = await trail.getAttribute('points');
  await page.keyboard.down('d');
  try {
    await page.waitForFunction(() => {
      const { x, z } = window.lb.U.uTorch.value;
      return Math.hypot(x - 1013, z + 142) > 15;
    }, null, { timeout: 14000 });
  } finally {
    await page.keyboard.up('d');
  }
  await route.filter({ hasText: 'te voet' }).waitFor();
  assert.notEqual(await trail.getAttribute('points'), before);
  await shot('detour');
  await button('Verken').tap();
  await page.getByLabel('Hoe wil je op verkenning?').selectOption('jump');
  await button('Station Leuven').tap();
  await route.waitFor({ state: 'hidden' });
  assert.equal(await turn.isVisible(), false);
  assert.equal(await page.evaluate(() => localStorage['leuven.stamps']), '["Boekarest"]');
  assert.deepEqual(errors, []);
  console.log('Both turns, countdown, boarding, Dutch touch, detour and clearing passed');
} catch (error) {
  await shot('error');
  throw error;
} finally {
  await browser.close();
}
