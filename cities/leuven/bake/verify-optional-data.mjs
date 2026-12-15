import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [origin = 'http://127.0.0.1:8787', out = 'shots/optional-data'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 1080, height: 720 } });
page.setDefaultTimeout(45000);
const errors = [], visits = [];
page.on('pageerror', (err) => errors.push(err.message));
const button = (name) => page.getByRole('button', { name, exact: true });
const position = () => page.evaluate(() => {
  const { x, z } = window.lb.U.uTorch.value;
  return { x, z };
});
const weather = page.locator('.street-weather');
const transit = page.locator('.street-transit');
const requests = { weather: 0, transit: 0 };

async function move(key, metres) {
  const from = await position();
  if (key) await page.keyboard.down(key);
  try {
    await page.waitForFunction(({ from, metres }) => {
      const { x, z } = window.lb.U.uTorch.value;
      return Math.hypot(x - from.x, z - from.z) > metres;
    }, { from, metres });
  } finally {
    if (key) await page.keyboard.up(key);
  }
  const to = await position();
  return Math.hypot(to.x - from.x, to.z - from.z);
}

async function record(stage, distance) {
  assert.equal(await weather.innerText(), 'Local weather unavailable · Clear skies');
  assert.equal(await page.evaluate(() => window.lb.U.uCloud.value), 0.12);
  assert.equal(await page.evaluate(() => window.lb.live.connected), false);
  const entry = { stage, distance, location: await position(), status: await page.locator('.street-head').innerText() };
  visits.push(entry);
  console.log(entry);
  await page.screenshot({ path: join(out, stage + '.jpg'), quality: 90 });
}

try {
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
  });
  // Keep the baked city and simulated vehicle routes available. Fail only
  // the live environment stream and the separate station timetable request.
  await page.route('**/api/stream', (route) => {
    requests.weather++;
    return route.abort('internetdisconnected');
  });
  await page.route('**/api/street-transit', (route) => {
    requests.transit++;
    return route.fulfill({ status: 503, body: '' });
  });
  await page.goto(origin + '/?roam=1013,-142,-1.34', { waitUntil: 'domcontentloaded' });
  await transit.filter({ hasText: 'Live train times unavailable' }).waitFor();
  assert.ok(requests.weather && requests.transit);
  assert.equal(await weather.textContent(), '');
  const settings = page.locator('.roam-options > summary');
  const select = page.getByLabel('Weather', { exact: true });
  await settings.click();
  await select.selectOption('live');
  await weather.waitFor();
  await settings.click();
  await record('station', await move('w', 2));
  await page.keyboard.press('m');
  await button('Ride bus 1 from Leuven station').click();
  await button('Get off (E)').waitFor();
  await transit.filter({ hasText: 'Simulated bus' }).waitFor();
  await page.locator('.bus-stop').filter({ hasText: 'Bus 1 · Next stop' }).waitFor();
  await record('bus', await move(null, 12));
  await page.keyboard.press('e');
  await button('Get off (E)').waitFor({ state: 'hidden' });
  await page.keyboard.press('m');
  await button('Reading room · KU Leuven').click();
  await button('Enter reading room (E)').waitFor();
  await page.keyboard.press('e');
  await button('Picture quiz (F)').waitFor();
  await transit.waitFor({ state: 'hidden' });
  await record('library', await move('d', 2));
  await page.keyboard.press('r');
  await weather.waitFor({ state: 'hidden' });
  assert.equal(await page.locator('select[aria-label="Weather"]').inputValue(), 'clear');
  assert.deepEqual(errors, []);
  await writeFile(join(out, 'report.json'), JSON.stringify({ requests, visits, errors }, null, 2));
} catch (error) {
  console.error(requests, errors, await page.locator('.street-head').allInnerTexts());
  await page.screenshot({ path: join(out, 'failed.jpg') });
  throw error;
} finally {
  await browser.close();
}
