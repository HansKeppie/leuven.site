// Run against a Leuven production build. Set CORNER_TRACE=1 for a separate diagnostic run.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [origin = 'http://localhost:8787', output = '/tmp/leuven-corners', repetitions = '5'] = process.argv.slice(2);
const routes = [
  { name: 'grote-markt', x: 13, z: 71, yaw: Math.PI * 7 / 8 },
  { name: 'mechelsestraat', x: -28, z: -83, yaw: Math.PI / 2 },
];
const trace = process.env.CORNER_TRACE === '1';
const runs = Number(repetitions);
assert.ok(Number.isInteger(runs) && runs > 0, 'Specify a positive run count');
const browser = await chromium.launch({ channel: 'chrome' });
const reports = [];
await mkdir(output, { recursive: true });

async function run(route, runIndex) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.setDefaultTimeout(45000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', e => {
    if (/shader error|webgl.*invalid/i.test(e.text())) errors.push(e.text());
  });
  const result = { route: route.name, run: runIndex, phases: [] };
  let cdp;
  try {
    await page.addInitScript(() => {
      localStorage.setItem('lb.quality', '"medium"');
      const sample = window.corner = {};
      function recordFrame(now) {
        if (sample.prior && sample.times) sample.times.push(now - sample.prior);
        sample.prior = now;
        requestAnimationFrame(recordFrame);
      }
      function observeStreet() {
        const engine = window.lb?.e;
        if (!engine?.post) { requestAnimationFrame(observeStreet); return; }
        const render = engine.post.render;
        engine.post.render = function(scene, camera, ...args) {
          const result = render.call(this, scene, camera, ...args);
          if (engine.streetFrame) {
            sample.camera = camera;
            sample.scene = scene;
            if (!sample.playable && document.querySelector('.street-head span')?.textContent==='Free roam') {
              sample.playable = performance.now();
            }
          }
          return result;
        };
      }
      requestAnimationFrame(recordFrame);
      requestAnimationFrame(observeStreet);
    });
    if (trace) {
      cdp = await page.context().newCDPSession(page);
      await cdp.send('Tracing.start', { categories: 'devtools.timeline,v8,gpu,blink.user_timing,disabled-by-default-v8.cpu_profiler', transferMode: 'ReturnAsStream' });
    }
    const url = new URL(origin);
    url.searchParams.set('roam', [route.x, route.z, route.yaw].join(','));
    await page.goto(url.href, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.corner.playable && window.lb?.e.streetFrame);
    await page.keyboard.press('v');

    await page.waitForFunction(() => window.corner.camera && window.lb.U.uHour.value === 14.25);
    Object.assign(result, await page.evaluate(() => ({
      playableMs: Math.round(window.corner.playable), gpu: window.lb.e.gpu,
      renderSize: [window.lb.e.post.w, window.lb.e.post.h],
    })));
    assert.doesNotMatch(result.gpu, /swiftshader|llvmpipe|software/i);
    const pose = () => page.evaluate(() => {
      const c = window.corner.camera;
      return { x: c.position.x, z: c.position.z, yaw: c.rotation.y };
    });
    async function turn(right) {
      // At the game's mouse sensitivity, 393 pixels turns the player 90 degrees.
      const x = right ? 320 : 713;
      await page.mouse.move(x, 400);
      await page.mouse.down({ button: 'right' });
      await page.mouse.move(right ? 713 : 320, 400, { steps: 6 });
      await page.mouse.up({ button: 'right' });
    }
    async function walkTo(x, z, key) {
      await page.keyboard.down(key);
      try {
        await page.waitForFunction(({ x, z, sign }) => {
          const p = window.corner.camera.position;
          const yaw = window.corner.camera.rotation.y;
          return sign * ((p.x - x) * Math.sin(yaw) + (p.z - z) * Math.cos(yaw)) < .12;
        }, { x, z, sign: key === 'KeyS' ? -1 : 1 }, { timeout: 8000 });
      } catch (cause) {
        throw new Error('Corner route missed its waypoint: ' + JSON.stringify({ route, x, z, actual: await pose() }), { cause });
      } finally {
        await page.keyboard.up(key);
      }
    }
    async function capture(name, action) {
      await page.evaluate(name => { performance.mark(name); window.corner.times = []; }, name);
      await action();
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const times = await page.evaluate(name => {
        performance.mark(name + '-end');
        const times = window.corner.times;
        window.corner.times = null;
        return times;
      }, name);
      result.phases.push({ name, worstMs: +Math.max(...times).toFixed(1), over33: times.filter(t => t > 33).length, frames: times.length });
    }
    // Unlock gesture-driven audio before measuring a camera movement.
    await page.keyboard.press('Shift');
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const start = await pose(), length = 6.5;
    assert.ok(Math.hypot(start.x - route.x, start.z - route.z) < 2, 'Unexpected solo spawn');
    const bend = { x: start.x - length * Math.sin(start.yaw), z: start.z - length * Math.cos(start.yaw) };
    const end = { x: bend.x + length * Math.cos(start.yaw), z: bend.z - length * Math.sin(start.yaw) };
    for (const pass of ['first', 'repeat']) {
      await capture('turn-' + pass, () => turn(true));
      const turned = await pose();
      const error = turned.yaw - start.yaw + Math.PI / 2;
      assert.ok(Math.abs(Math.atan2(Math.sin(error), Math.cos(error))) < .025, 'Expected a 90° turn');
      await turn(false);
    }
    for (const pass of ['first', 'repeat']) {
      await capture('walk-' + pass, async () => {
        await walkTo(bend.x, bend.z, 'KeyW');
        await turn(true);
        await walkTo(end.x, end.z, 'KeyW');
      });
      const finish = await pose();
      assert.ok(Math.hypot(finish.x - end.x, finish.z - end.z) < 2, 'Expected to round the corner');
      if (pass === 'first') {
        await walkTo(bend.x, bend.z, 'KeyS');
        await turn(false);
        await walkTo(start.x, start.z, 'KeyS');
      }
    }
    await page.waitForFunction(() => window.corner.scene.getObjectByName('walking') !== undefined);
    if (runIndex === 1) {
      for (const mode of ['day', 'night']) {
        await page.locator('.roam-options>summary').click();
        await page.getByLabel('Street lighting').selectOption(mode);
        await page.locator('.roam-options>summary').click();
        await page.waitForFunction(hour => window.lb.U.uHour.value === hour, mode === 'day' ? 14.25 : 0);
        await page.screenshot({ path: join(output, route.name + '-' + mode + '.jpg'), quality: 85 });
      }
    }
    assert.deepEqual(errors, []);
    return result;
  } finally {
    if (cdp) {
      const finished = new Promise(resolve => cdp.once('Tracing.tracingComplete', resolve));
      await cdp.send('Tracing.end');
      const { stream } = await finished;
      let json = '', part;
      do { part = await cdp.send('IO.read', { handle: stream }); json += part.data; } while (!part.eof);
      await writeFile(join(output, route.name + '-' + runIndex + '-trace.json'), json);
    }
    await page.close();
  }
}

try {
  for (let i = 1; i <= runs; i++) {
    for (const route of routes) {
      const report = await run(route, i);
      console.log(JSON.stringify(report));
      reports.push(report);
      await writeFile(join(output, 'frames.json'), JSON.stringify(reports, null, 2));
    }
  }
} finally { await browser.close(); }
