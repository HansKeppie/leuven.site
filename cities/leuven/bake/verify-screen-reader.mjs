import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const [base = 'http://localhost:8787', out = '/tmp/leuven-screen-reader'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const code = await readFile(new URL(import.meta.resolve('@guidepup/virtual-screen-reader/browser.js')), 'utf8');
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
const page = await browser.newPage({ viewport: { width: 980, height: 740 } });
const button = (name) => page.getByRole('button', { name, exact: true });
const open = () => button('Explore').click();
const phrases = () => page.evaluate(() => window.reader.spokenPhraseLog());
page.setDefaultTimeout(30000);
page.on('pageerror', (err) => errors.push(err.message));
try {
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.walkTips.v1', 'done');
    localStorage.setItem('lb.quality', '"mini"');
  });
  await page.goto(base + '/?roam=1013,-142,2.1', { waitUntil: 'domcontentloaded' });
  await page.locator('.boot').waitFor({ state: 'detached' });
  await page.locator('.explore:enabled').waitFor();
  // Only this test page receives the reader module, via the same-origin script policy.
  await page.route('**/screen-reader.mjs', (route) => route.fulfill({ contentType: 'text/javascript', body: code }));
  await page.evaluate(async () => {
    const { virtual } = await import('/screen-reader.mjs');
    window.reader = virtual;
    await virtual.start({ container: document.body });
    for (const [k, s] of [
      ['markers', '.roam-marker'],
      ['calls', '.street-head > span'],
    ]) {
      const el = document.querySelector(s);
      window[k] = new Set();
      new MutationObserver(() => window[k].add(el.textContent)).observe(el, { childList: true });
    }
  });
  await open();
  await page.getByLabel('How to explore').selectOption('mark');
  await button('Grote Markt').click();
  await page.locator('.roam-marker').waitFor();
  await page.keyboard.down('w');
  await page.waitForFunction(() => window.markers.size >= 6);
  await page.keyboard.up('w');
  await open();
  await button('Station Leuven').click();
  await page.waitForFunction(() =>
    document.querySelector('.street-speech').textContent.includes('Arrived at Station Leuven'),
  );
  await open();
  await button('Ride bus 1 from Leuven station').click();
  await page.waitForFunction(
    () => [...window.calls].filter((v) => v.startsWith('Bus 1') && v.endsWith(' m')).length >= 10,
  );
  await page.keyboard.press('z');
  await page.locator('.bus-announcement').filter({ hasText: 'Bus 1 · At' }).waitFor({ state: 'attached' });
  await open();
  await button('Taste Muntstraat').click();
  for (let i = 0; i < 5; i++) {
    await page.getByRole('button', { name: /^Order / }).click();
    if (i < 4) await button('Next table (F)').click();
  }
  await page.locator('.street-speech').filter({ hasText: 'Tasting complete' }).waitFor({ state: 'attached' });
  await open();
  await button('Play organ · Sint-Michielskerk').click();
  await button('Leave organ').waitFor();
  await page.waitForTimeout(500);
  const before = await phrases();
  for (const key of 'adg') await page.keyboard.down(key);
  await page.waitForFunction(() => document.querySelectorAll('.organ-console button.lit').length === 3);
  for (let i = 0; i < 15; i++) await page.keyboard.down('a');
  await page.waitForTimeout(1100);
  for (const key of 'adg') await page.keyboard.up(key);
  await page.waitForTimeout(300);
  const after = await phrases();
  const live = after.filter((v) => /^(polite|assertive):/.test(v));
  console.log('Live speech', live);
  assert.deepEqual(after, before);
  for (const line of [
    /Destination · Grote Markt/,
    /Arrived at Station Leuven/,
    /Boarded · Bus 1/,
    /Simulated bus/,
    /Bus 1 · At /,
    /Tasting complete/,
  ])
    assert.equal(live.filter((x) => line.test(x)).length, 1, line.toString());
  assert.equal(live.filter((x) => /\d (k?m)\b/.test(x)).length, 0);
  assert.deepEqual(errors, []);
  console.log('Silent during held chord and repeated keydown. No distances spoken.');
} finally {
  const spoken = await phrases().catch(() => []);
  await writeFile(join(out, 'reader.json'), JSON.stringify({ errors, spoken }, null, 2));
  console.log(
    await page.evaluate(() => [
      window.markers?.size,
      window.calls?.size,
      document.querySelector('.street-head')?.innerText,
    ]),
  );
  await browser.close();
}
