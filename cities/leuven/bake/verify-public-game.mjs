import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [base = 'https://leuven.site', expected = process.env.GITHUB_SHA, out = 'shots/public-smoke'] =
  process.argv.slice(2);
assert.match(expected ?? '', /^[a-f0-9]{40}$/, 'Supply the full expected deployment SHA');
assert.ok(process.argv.length <= 5, 'Expected a URL, a revision and an optional screenshot directory');
const { origin } = new URL(base);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL ?? (process.env.CI ? undefined : 'chrome'),
  args: ['--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({
  viewport: { width: 640, height: 420 },
  deviceScaleFactor: process.env.CI ? 0.5 : 1,
  serviceWorkers: 'block',
});
page.setDefaultTimeout(120000);
const errors = [];
page.on('pageerror', (err) => errors.push(err.message));
const position = () => page.evaluate(() => {
  const { x, z } = window.lb.U.uTorch.value;
  return { x, z };
});

async function marker(stage) {
  const url = new URL('/deployment.txt', origin);
  url.searchParams.set('v', expected);
  url.searchParams.set('check', stage + '-' + Date.now());
  const response = await page.request.get(url.href, { timeout: 20000, maxRedirects: 0 });
  assert.ok(response.ok(), 'Deployment marker returned HTTP ' + response.status());
  const actual = (await response.text()).trim();
  assert.equal(actual, expected, 'Unexpected deployment marker ' + stage + ' the walk');
  console.log('Deployment marker', stage, actual);
}

try {
  // Only read the game and its assets. Do not join the multiplayer room,
  // count as a live viewer or send analytics from the deployment check.
  await page.context().route('**/*', (route) => {
    const request = route.request(), url = new URL(request.url());
    if (request.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream')
      return route.abort();
    return route.continue();
  });
  await page.context().routeWebSocket('**/*', (socket) => socket.close());
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
    sessionStorage.setItem('lb.force', '1');
  });
  await marker('before');
  const home = await page.goto(origin + '/?v=' + expected, { waitUntil: 'domcontentloaded' });
  assert.ok(home?.ok(), 'Game returned HTTP ' + home?.status());
  await page.waitForFunction(() => window.lb?.fallback || window.lb?.e?.city.loadedOnce);
  assert.equal(await page.evaluate(() => window.lb.fallback), undefined, 'The browser showed the preview');
  const revision = await page.evaluate(() => window.lb.revision);
  assert.equal(revision, expected, 'The loaded JavaScript and deployment marker differ');
  await page.locator('.boot').waitFor({ state: 'detached' });
  await page.getByRole('button', { name: 'Free roam', exact: true }).click();
  await page.waitForSelector('.street-head span:text("Free roam")');
  const start = await position();
  assert.ok(Math.hypot(start.x - 95, start.z - 73) < 3, 'Unexpected spawn ' + JSON.stringify(start));
  await page.keyboard.down('w');
  try {
    await page.waitForFunction(({ x, z }) => {
      const { e, U } = window.lb;
      return U.uStreet.value > 0 && e.r.info.render.calls > 0 && !e.r.getContext().isContextLost() &&
        Math.hypot(U.uTorch.value.x - x, U.uTorch.value.z - z) >= 2;
    }, start, { timeout: 90000 });
  } finally {
    await page.keyboard.up('w');
  }
  const end = await position();
  const metres = Math.hypot(end.x - start.x, end.z - start.z);
  assert.ok(metres >= 2 && metres < 8, 'Unexpected walking distance ' + metres);
  await marker('after');
  assert.deepEqual(errors, []);
  console.log('Grote Markt', { start, end, metres });
} catch (error) {
  if (page.url() === 'about:blank')
    await page.evaluate((message) => { document.body.textContent = message; }, String(error)).catch(console.error);
  await page.screenshot({ path: join(out, 'failed.png'), timeout: 10000 }).catch(console.error);
  await writeFile(join(out, 'failure.txt'), [origin, expected, page.url(), error.stack, ...errors].join('\n'));
  throw error;
} finally {
  await browser.close();
}
