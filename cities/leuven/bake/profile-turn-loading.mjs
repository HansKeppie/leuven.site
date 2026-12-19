import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [url = 'http://127.0.0.1:8787', out = 'shots/turn-loading', flag] = process.argv.slice(2);
assert.ok(flag === undefined || flag === '--controlled');
const controlled = flag === '--controlled';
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
    let bytes = 0, delaying = !controlled;
    const context = page.context();
    // Context routing includes fetches by the tile workers. Delay requests
    // independently so the game's own queue controls concurrency.
    await context.route(tile, async route => {
      if (delaying) await new Promise(resolve => setTimeout(resolve, delayMs));
      if (!page.isClosed()) await route.continue();
    });
    context.on('response', response => {
      if (tile.test(response.url())) bytes += Number(response.headers()['content-length'] || 0);
    });
    await page.goto(origin + '/?turnTrace&roam=966.16,-152.60,-1.151&camera=third&pitch=-0.16&light=day&torch=off',
      { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.street-head span:text("Free roam")');
    if (controlled) {
      // Capture the real projection, then isolate the scheduler from play.
      // No rendering or player movement occurs in the timed interval.
      await page.evaluate(() => {
        const { post } = window.lb.e, render = post.render;
        post.render = function (scene, camera) {
          window.lens = camera.clone();
          post.render = render;
          return render.apply(this, arguments);
        };
      });
      await page.waitForFunction(() => {
        const { e } = window.lb, c = e.city;
        if (!window.lens || c.queue.length || c.inflight || c.ready.length) return false;
        e.manual = true;
        return true;
      });
      delaying = true;
      bytes = 0;
    }
    const startBytes = bytes;
    const { rows, initial } = await page.evaluate(async ({ key, controlled }) => {
      const { city, canvas } = window.lb.e;
      const press = type => canvas.dispatchEvent(new KeyboardEvent(type, { code: key, bubbles: true, cancelable: true }));
      const start = performance.now(), rows = [];
      let initial;
      const update = step => {
        const { e } = window.lb, camera = window.lens;
        const sign = key === 'ArrowLeft' ? 1 : -1;
        camera.position.set(966.16, 30.5, -152.6);
        camera.rotation.set(-0.16, -1.151 + sign * Math.min(step, 15) * Math.PI / 30, 0, 'YXZ');
        camera.updateMatrixWorld();
        e.frustum.setFromProjectionMatrix(camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse));
        city.update(camera, e.frustum, camera.position, 2);
      };
      if (controlled) {
        // Only this disposable page sees the empty tile cache.
        city.tiles = new Map();
        update(0);
        initial = [...city.tiles.keys()].sort();
      } else press('keydown');
      while (rows.length < 500) {
        await new Promise(requestAnimationFrame);
        if (controlled) update(rows.length + 1);
        rows.push({ ms: performance.now() - start, pending: city.pending, queued: city.queue.length, inflight: city.inflight });
        if (!controlled && rows.length === 15) press('keyup');
        if (rows.length >= 16 && !city.pending) break;
      }
      return { rows, initial };
    }, { key, controlled });
    if (controlled && results.length) assert.deepEqual(initial, results[0].initial, 'Initial tile demand changed');
    assert.equal(rows.at(-1).pending, 0, 'View never completed');
    assert.ok(bytes > 0, 'No tile response lengths recorded');
    const ms = rows.at(-1).ms;
    console.log(run, key, ms.toFixed(1), 'ms', bytes, 'tile bytes');
    results.push({ run, key, ms, startBytes, bytes, rows, initial });
    await writeFile(join(out, 'turns.json'), JSON.stringify({ delayMs, controlled, results }));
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
