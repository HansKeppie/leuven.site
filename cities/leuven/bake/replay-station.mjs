import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [url = 'http://127.0.0.1:8787', out = 'shots/replay', flag] = process.argv.slice(2);
const { hostname, origin } = new URL(url);
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(hostname), 'Use the local production server');
assert.ok(flag === undefined || flag === '--inject');
const inject = flag === '--inject';
await mkdir(out, { recursive: true });

// PERF01 used real frame deltas. Treat its pooled p95 as context only.
// See docs/STREET_VIEW.md for the hardware and sampling differences.
const baseline = { still: { cold: 124.3, warm: 93.3 }, drive: { cold: 199.2, warm: 191.7 } };
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL ?? 'chrome',
  args: process.env.LEUVEN_VULKAN ? ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=vulkan'] : ['--enable-unsafe-swiftshader'],
});
const results = [];
const errors = [];

async function replay(page, mode, cache, trial) {
  await page.goto(origin + '/?turnTrace&roam=966.16,-152.60,-1.151&camera=third&pitch=-0.16&light=day&torch=off',
    { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-head span:text("Free roam")');
  if (mode === 'drive') {
    await page.getByRole('button', { name: 'Drive car (E)', exact: true }).waitFor();
    await page.keyboard.press('e');
    await page.waitForSelector('.street-head span:text("Driving")');
  }
  const capture = await page.evaluate(async ({ mode, inject }) => {
    const { e, U } = window.lb;
    const drive = mode === 'drive';
    const keys = drive ? ['KeyA', 'KeyD', 'KeyA'] : ['ArrowLeft', 'ArrowRight', 'ArrowLeft'];
    const send = (type, code) => e.canvas.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }));
    const rows = [];
    const start = performance.now();
    // Use real display callbacks but keep every steering step at 1/15 s.
    // The engine's own loop skips work while manual is set.
    e.manual = true;
    const tick = () => new Promise(requestAnimationFrame);
    await tick();
    let at = performance.now();
    if (drive) send('keydown', 'KeyW');
    try {
      for (const [turn, key] of keys.entries()) {
        send('keydown', key);
        for (let frame = 0; frame < 18; frame++) {
          const injected = inject && turn === 1 && frame === 8;
          if (injected) {
            const end = performance.now() + 150;
            while (performance.now() < end) { /* Deliberate local main-thread stall. */ }
          }
          e.frame(1 / 15, at);
          const { x, z } = U.uTorch.value;
          const ground = e.city.groundLoaded(x, z);
          const building = e.city.tiles.get('b' + Math.floor(x / 1000) + '_' + Math.floor(-z / 1000))?.state === 2;
          await tick();
          const now = performance.now();
          rows.push({ turn, key, frame, ms: now - at, x, z, ground, building, pending: e.city.pending, injected });
          at = now;
        }
        send('keyup', key);
      }
    } finally {
      for (const key of new Set(keys)) send('keyup', key);
      if (drive) send('keyup', 'KeyW');
      e.manual = false;
    }
    return { start, rows, trace: window.turnTrace.snapshot() };
  }, { mode, inject });
  const id = [trial, mode, cache].join('-');
  await writeFile(join(out, id + '.json'), JSON.stringify(capture));
  assert.equal(capture.rows.length, 54);
  const first = capture.rows[0], last = capture.rows.at(-1);
  if (mode === 'drive') assert.ok(Math.hypot(last.x - first.x, last.z - first.z) > 1, 'Car never moved');
  for (let turn = 0; turn < 3; turn++) {
    const rows = capture.rows.filter(row => row.turn === turn);
    const sorted = rows.map(row => row.ms).sort((a, b) => a - b);
    const percentile = p => sorted[Math.ceil(sorted.length * p) - 1];
    const summary = {
      id, turn: turn + 1, key: rows[0].key, median: percentile(0.5), p95: percentile(0.95),
      p99: percentile(0.99), worst: sorted.at(-1), baselineP95: baseline[mode][cache],
      over33: sorted.filter(ms => ms > 33).length, over50: sorted.filter(ms => ms > 50).length,
      over100: sorted.filter(ms => ms > 100).length,
      missingGround: rows.filter(row => !row.ground).length,
      missingBuilding: rows.filter(row => !row.building).length,
      pendingFrames: rows.filter(row => row.pending > 0).length,
      injectedMs: rows.find(row => row.injected)?.ms,
    };
    results.push(summary);
    if (inject && turn === 1) assert.ok(summary.injectedMs >= 149 && summary.over100 > 0, 'Injected delay missing');
    console.log(id, turn + 1, summary.key, 'p95', summary.p95.toFixed(1), 'missing', summary.missingGround, summary.missingBuilding);
  }
  await writeFile(join(out, 'report.json'), JSON.stringify(results, null, 2));
}

try {
  for (let trial = 1; trial <= (inject ? 1 : 5); trial++) {
    for (const mode of ['drive', 'still']) {
      const page = await browser.newPage({ viewport: { width: 640, height: 420 }, serviceWorkers: 'block' });
      page.on('pageerror', err => errors.push(err.message));
      page.setDefaultTimeout(120000);
      await page.addInitScript(() => {
        sessionStorage.setItem('lb.force', '1');
        localStorage.setItem('lb.quality', '"mini"');
        localStorage.setItem('leuven.multiplayer', 'off');
        localStorage.setItem('leuven.language.v1', 'en');
      });
      for (const cache of ['cold', 'warm']) await replay(page, mode, cache, trial);
      await page.close();
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
