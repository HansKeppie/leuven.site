import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [url = 'http://127.0.0.1:8787', out = 'shots/turn-loading'] = process.argv.slice(2);
const { hostname, origin } = new URL(url);
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(hostname), 'Use the local production server');
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL ?? 'chrome',
  args: process.env.LEUVEN_VULKAN ? ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=vulkan'] : ['--enable-unsafe-swiftshader'],
});
const results = [];
const tile = /\/city\/[gbmtlf]\/.*\.bin/;
const delayMs = 350;

async function turn(key, run) {
  const page = await browser.newPage({ viewport: { width: 640, height: 420 }, serviceWorkers: 'block' });
  try {
    page.setDefaultTimeout(120000);
    await page.addInitScript(() => {
      sessionStorage.setItem('lb.force', '1');
      localStorage.setItem('lb.quality', '"mini"');
      localStorage.setItem('leuven.multiplayer', 'off');
      localStorage.setItem('leuven.language.v1', 'en');
    });
    let bytes = 0;
    const context = page.context();
    // Context routing includes fetches by the tile workers. Delay requests
    // independently so the game's own queue controls concurrency.
    await context.route(tile, async route => {
      await new Promise(resolve => setTimeout(resolve, delayMs));
      if (!page.isClosed()) await route.continue();
    });
    context.on('response', response => {
      if (tile.test(response.url())) bytes += Number(response.headers()['content-length'] || 0);
    });
    await page.goto(origin + '/?turnTrace&roam=966.16,-152.60,-1.151&camera=third&pitch=-0.16&light=day&torch=off',
      { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.street-head span:text("Free roam")');
    const startBytes = bytes;
    const rows = await page.evaluate(async key => {
      const { city, canvas } = window.lb.e;
      const press = type => canvas.dispatchEvent(new KeyboardEvent(type, { code: key, bubbles: true, cancelable: true }));
      const start = performance.now(), rows = [];
      press('keydown');
      while (rows.length < 500) {
        await new Promise(requestAnimationFrame);
        rows.push({ ms: performance.now() - start, pending: city.pending, queued: city.queue.length, inflight: city.inflight });
        if (rows.length === 15) press('keyup');
        if (rows.length >= 16 && !city.pending) break;
      }
      return rows;
    }, key);
    assert.equal(rows.at(-1).pending, 0, 'View never completed');
    assert.ok(bytes > 0, 'No tile response lengths recorded');
    const ms = rows.at(-1).ms;
    console.log(run, key, ms.toFixed(1), 'ms', bytes, 'tile bytes');
    results.push({ run, key, ms, startBytes, bytes, rows });
    await writeFile(join(out, 'turns.json'), JSON.stringify({ delayMs, results }));
  } finally {
    await page.close();
  }
}

try {
  for (let run = 1; run <= 5; run++) {
    await turn('ArrowLeft', run);
    await turn('ArrowRight', run);
  }
  for (const key of ['ArrowLeft', 'ArrowRight']) {
    const group = results.filter(row => row.key === key);
    const median = field => group.map(row => row[field]).sort((a, b) => a - b)[2];
    console.log(key, 'median', median('ms').toFixed(1), 'ms', median('bytes'), 'tile bytes');
  }
} finally {
  await browser.close();
}
