import { chromium } from 'playwright';
import { join } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

// Profile and time in separate runs. Allocation sampling changes CPU cost.
// Keep simulation steps fixed while display intervals follow the real clock.
const args = process.argv.slice(2);
const heap = args.includes('--heap');
const [url = 'http://127.0.0.1:8787', outDir = 'shots/station-drive', tier = 'high', archive] = args.filter(
  (v) => v !== '--heap',
);
const origin = new URL(url).origin;
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname));
assert.ok(['high', 'mini'].includes(tier));
await mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
try {
  const page = await browser.newPage({
    viewport: tier === 'high' ? { width: 1120, height: 710 } : { width: 320, height: 680 },
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript((tier) => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', JSON.stringify(tier));
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.language.v1', 'en');
  }, tier);
  if (archive)
    await page.route('**/*', (r) => {
      const u = new URL(r.request().url()),
        path = u.pathname;
      if (u.origin === origin && (path === '/' || /^\/assets\/[\w.-]+$/.test(path)))
        return r.fulfill({ path: join(archive, path === '/' ? 'index.html' : path) });
      return r.continue();
    });
  await page.goto(origin + '/?roam=966.16,-152.60,-1.151&camera=third&pitch=-0.16&light=day&torch=off', {
    waitUntil: 'domcontentloaded',
  });
  await page.waitForSelector('.street-head span:text("Free roam")');
  const select = (key, value) => page.getByLabel(key, { exact: true }).selectOption(value, { force: true });
  await select('Travel motion', 'full');
  await select('Weather', 'clear');
  await page.waitForFunction(() => window.lb.e.city.pending === 0);
  await page.getByRole('button', { name: 'Drive car (E)', exact: true }).waitFor({ timeout: 6000 });
  await page.keyboard.press('e');
  await page.waitForSelector('.street-head span:text("Driving")', { timeout: 26000 });
  await page.waitForTimeout(600);
  const cdp = await page.context().newCDPSession(page);
  const events = [];
  if (heap) {
    cdp.on('Tracing.dataCollected', (e) => {
      for (const { name, ts, dur } of e.value)
        if (/^(MinorGC|MajorGC|drive-start|drive-end)$/.test(name)) events.push({ name, ts, dur });
    });
    await cdp.send('HeapProfiler.enable');
    await cdp.send('HeapProfiler.startSampling', {
      samplingInterval: 2048,
      includeObjectsCollectedByMajorGC: true,
      includeObjectsCollectedByMinorGC: true,
    });
    await cdp.send('Tracing.start', {
      categories: 'v8,blink.user_timing,devtools.timeline',
      transferMode: 'ReportEvents',
    });
  }
  const out = await page.evaluate(async () => {
    const e = window.lb.e,
      draw = e.post.render,
      frame = e.frame;
    const n = 360;
    const rows = new Float64Array(n * 10);
    const key = (type, code) =>
      e.canvas.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }));
    const start = (...keys) => keys.forEach((k) => key('keydown', k)),
      end = (...keys) => keys.forEach((k) => key('keyup', k));
    let index = -1,
      car,
      body,
      head,
      player,
      tyre;
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Station drive did not finish')), 30000);
      e.post.render = function (scene, camera, ...args) {
        if (!car) {
          car = scene.getObjectByName('Station estate');
          body = car.getObjectByName('Car 2');
          tyre = car.getObjectByName('Front left');
          player = scene.getObjectByName('Local player');
          head = player.getObjectByName('head');
        }
        const a = 10 * index;
        rows[a + 2] = car.position.x;
        rows[a + 3] = car.position.z;
        rows[a + 4] = car.rotation.y;
        rows[a + 5] = tyre.rotation.z;
        rows[a + 6] = head.matrixWorld.elements[13];
        rows[a + 7] = body.rotation.z;
        rows[a + 8] = camera.position.y;
        rows[a + 9] = player.position.x;
        return draw.call(this, scene, camera, ...args);
      };
      e.frame = function (dt, now) {
        index++;
        if (index === n) {
          e.frame = frame;
          e.post.render = draw;
          clearTimeout(timeout);
          resolve();
          return;
        }
        if (index === 0) {
          performance.mark('drive-start');
          start('KeyW', 'KeyA');
        }
        if (index === 106) {
          end('KeyW', 'KeyA');
          start('Space');
        }
        if (index === 110) end('Space');
        if (index === 182) start('KeyS');
        if (index === 251) {
          end('KeyS');
          start('Space');
        }
        if (index === 255) end('Space');
        const before = performance.now();
        frame.call(this, 1 / 60, now);
        rows[index * 10] = before;
        rows[index * 10 + 1] = performance.now() - before;
        if (index === n - 1) performance.mark('drive-end');
      };
    });
    return {
      rows: Array.from(rows),
      tier: e.quality,
      src: performance.getEntriesByType('mark').find((v) => v.name === 'drive-start').startTime,
    };
  });
  await writeFile(
    join(outDir, 'frames.json'),
    JSON.stringify({
      ...out,
      columns: ['start', 'cpu', 'carX', 'carZ', 'yaw', 'wheelSpin', 'headY', 'pitch', 'eyeY', 'playerX'],
    }),
  );
  if (heap) {
    const complete = new Promise((resolve) => cdp.once('Tracing.tracingComplete', resolve));
    await cdp.send('Tracing.end');
    await complete;
    const { profile } = await cdp.send('HeapProfiler.stopSampling');
    await writeFile(join(outDir, 'allocations.json'), JSON.stringify({ events, profile }));
  }
  const rows = out.rows;
  const ts = rows.filter((_, i) => i % 10 === 0),
    ms = ts.slice(1).map((v, i) => v - ts[i]),
    cpu = rows.filter((_, i) => i % 10 === 1);
  const stats = (a) => [0.5, 0.95, 1].map((q) => +a.sort((x, y) => x - y)[Math.ceil(a.length * q) - 1].toFixed(2));
  console.log(
    JSON.stringify({
      tier: out.tier,
      heap,
      intervalMs: stats(ms),
      cpuMs: stats(cpu),
      pose: [0, 105, 182, 251, 359].map((i) => rows.slice(i * 10 + 2, i * 10 + 6).map((x) => +x.toFixed(3))),
    }),
  );
  assert.deepEqual(errors, []);
  assert.equal(out.tier, tier);
  const yaw = (i) => rows[10 * i + 4],
    wheel = (i) => rows[10 * i + 5];
  assert.ok(yaw(105) - yaw(0) > 0.5 && wheel(105) < wheel(0) - 3 && wheel(359) > wheel(182) + 1);
} finally {
  await browser.close();
}
