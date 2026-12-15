import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright';
import { drapeOverlay } from '../../../web/src/engine/drapeOverlay.ts';
import { playableGrid } from '../tests/playableGrid.ts';
import { roadMesh } from './roadMesh.ts';

const [origin = 'http://127.0.0.1:8797', out = 'shots/first-step', count = '5'] = process.argv.slice(2);
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(new URL(origin).hostname));
await mkdir(out, { recursive: true });
const ground = roadMesh([500], [500], false, drapeOverlay);
const grid = playableGrid();
const runs = [];
// Merge overlapping parser intervals. An outer ParseProgram can include
// nested ParseFunction work. Count only blocking work on the page thread.
function parseTime(trace, mark) {
  const events = trace.filter((e) => e.pid === mark.pid && e.tid === mark.tid && e.dur && e.ts < mark.ts &&
    /^(V8\.Parse|V8\.PreParse)/.test(e.name)).sort((a, b) => a.ts - b.ts);
  let end = 0, total = 0;
  for (const e of events) {
    const until = Math.min(e.ts + e.dur, mark.ts);
    total += Math.max(0, until - Math.max(end, e.ts));
    end = Math.max(end, until);
  }
  assert.ok(total > 0, 'No V8 parser trace events');
  return Math.round(total / 1000);
}
for (let run = 1; run <= Number(count); run++) {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 600 }, serviceWorkers: 'block' });
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    const trace = [];
    cdp.on('Tracing.dataCollected', ({ value }) => trace.push(...value));
    const collected = new Promise((ok) => cdp.once('Tracing.tracingComplete', ok));
    await cdp.send('Tracing.start', { categories: 'v8,devtools.timeline,disabled-by-default-v8.compile,blink.user_timing' });
    await page.addInitScript(() => {
      localStorage.setItem('leuven.multiplayer', 'off');
      performance.setResourceTimingBufferSize(3000);
      window.walk = { shaders: [], frames: [] };
      const gl = WebGL2RenderingContext.prototype;
      for (const name of ['compileShader', 'linkProgram', 'getProgramParameter', 'getShaderParameter',
        'getActiveUniform', 'getActiveAttrib', 'getUniformLocation', 'getAttribLocation']) {
        const original = gl[name];
        gl[name] = function (...args) {
          const start = performance.now();
          const result = original.apply(this, args);
          const elapsed = performance.now() - start;
          if (elapsed || name === 'linkProgram')
            window.walk.shaders.push({ name, start, elapsed, street: document.body.classList.contains('street-active') });
          return result;
        };
      }
      window.addEventListener('keydown', (event) => {
        if (event.code === 'KeyW') window.walk.key ??= performance.now();
      }, true);
      function check() {
        const { U, e } = window.lb ?? {};
        if (e) {
          const { x, y, z } = U.uTorch.value;
          const ready = U.uStreet.value && e.r.info.render.calls > 0 && e.city.groundLoaded(x, z);
          const at = performance.now();
          window.walk.frames.push({ at, ready, x, y, z, street: U.uStreet.value, calls: e.r.info.render.calls });
          if (ready && !window.walk.start) window.walk.start = { at, x, y, z };
          if (ready && window.walk.key && Math.hypot(x - 95, z - 73) > 0.001) {
            window.walk.step = { at, x, y, z };
            performance.mark('first-walk-step');
            return;
          }
        }
        requestAnimationFrame(check);
      }
      requestAnimationFrame(check);
    });
    const url = new URL(origin);
    url.search = '?roam=95,73,2.22';
    await page.goto(url.href, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.walk.start);
    await page.keyboard.down('w');
    try {
      await page.waitForFunction(() => window.walk.step);
    } finally {
      await page.keyboard.up('w');
    }
    await cdp.send('Tracing.end');
    await collected;
    await writeFile(join(out, run + '.trace.json.gz'), gzipSync(JSON.stringify({ traceEvents: trace })));
    const data = await page.evaluate(() => ({
      ...window.walk, revision: window.lb.revision, gpu: window.lb.e.gpu, browser: navigator.userAgent,
      resources: performance.getEntriesByType('resource').map((r) => ({
        name: new URL(r.name).pathname, start: r.startTime, end: r.responseEnd, bytes: r.transferSize,
      })),
    }));
    await writeFile(join(out, run + '.json'), JSON.stringify(data, null, 2));
    assert.deepEqual(errors, []);
    assert.deepEqual([data.start.x, data.start.z], [95, 73]);
    const step = data.step;
    assert.ok(grid.positionOpen(step));
    // The light uniform is fixed 1.43 m above the feet. Compare against
    // the packed pavement triangles, independently of controller heights.
    const error = Math.abs((step.y - 1.43) - ground.elevation(step.x, step.z));
    assert.ok(error < 0.005, JSON.stringify(step));
    const nav = data.resources.filter((r) =>
      ['/city/game-nav.json', '/city/walk-clearance.bin', '/game/leuven.bin', '/city/footing.bin'].includes(r.name));
    assert.equal(nav.length, 4);
    assert.ok(nav.every((r) => r.bytes > 0), 'Navigation used a cached response');
    const mark = trace.find((e) => e.name === 'first-walk-step');
    const tile = trace.find((e) => e.name === 'ResourceSendRequest' && e.args.data.url.includes('/city/g/0_-1.bin'));
    const received = trace.find((e) => e.name === 'ResourceFinish' && e.args.data.requestId === tile.args.data.requestId);
    const at = (e) => Math.round(step.at + (e.ts - mark.ts) / 1000);
    const shaders = data.shaders.filter((s) => s.start < step.at);
    const shader = Math.round(shaders.reduce((n, s) => n + s.elapsed, 0));
    const row = {
      run, start: Math.round(data.start.at), key: Math.round(data.key), step: Math.round(step.at),
      navigation: Math.round(Math.max(...nav.map((r) => r.end)) - Math.min(...nav.map((r) => r.start))),
      navigationDone: Math.round(Math.max(...nav.map((r) => r.end))),
      tileRequest: at(tile), tileReceived: at(received), parse: parseTime(trace, mark), shader,
      missingGroundFrames: data.frames.filter((f) => f.street && f.calls && f.x === 95 && !f.ready).length,
      errorMm: +(error * 1000).toFixed(2), revision: data.revision,
    };
    console.log(row);
    runs.push(row);
  } finally {
    await browser.close();
  }
}
console.table(Object.keys(runs[0]).slice(1, -1).map((metric) => {
  const values = runs.map((r) => r[metric]).sort((a, b) => a - b);
  const mid = Math.floor(values.length / 2);
  return { metric, min: values[0], median: (values[mid] + values[values.length - mid - 1]) / 2, max: values.at(-1) };
}));
await writeFile(join(out, 'runs.json'), JSON.stringify(runs, null, 2));
