import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { streetWalk } from './streetWalk.mjs';

const [origin = 'http://localhost:8787', out = 'shots/rainy-turn'] = process.argv.slice(2);
const sample = process.argv.includes('--sample');
const start = { x: 1005, z: -132 };
const stop = { x: 999.63, z: -143.35 };
await streetWalk('Rainy turn', async ({ page, arrive, aim, position, shot }) => {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
  });
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', (socket) => socket.close());
  }
  await arrive(start, stop, () => window.scene.children.some((o) => o.name === 'driving'), true);
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  await page.getByLabel('Street lighting').selectOption('dusk', { force: true });
  await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
  await aim(stop, -0.16);
  await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
  const cdp = await page.context().newCDPSession(page);
  async function memory() {
    await cdp.send('HeapProfiler.collectGarbage');
    const { usedSize } = await cdp.send('Runtime.getHeapUsage');
    const resources = await page.evaluate(() => {
      const { r } = window.lb.e;
      return { ...r.info.memory, programs: r.info.programs.length };
    });
    return { heapMiB: +(usedSize / 1048576).toFixed(2), ...resources };
  }
  await page.evaluate(() => {
    const { e, U } = window.lb;
    e.manual = true;
    let now = performance.now();
    // Exactly one turn of the walk camera at normal keyboard speed.
    const steps = 120,
      dt = (2 * Math.PI) / (1.57 * steps);
    window.circuits = async (count) => {
      const cpu = [],
        frame = [];
      const cars = new Set(),
        buses = new Set();
      let red = 0,
        white = 0,
        peak = 0,
        previous;
      for (let i = 0; i <= count * steps; i++) {
        const stamp = await new Promise((resolve) => requestAnimationFrame(resolve));
        if (previous !== undefined) frame.push(stamp - previous);
        if (i === count * steps) break;
        previous = stamp;
        const t = performance.now();
        e.frame(dt, (now += 1000 * dt));
        cpu.push(performance.now() - t);
        if (i % 12 === 0)
          for (const actor of window.scene.children) {
            if (!actor.visible) continue;
            if (actor.name === 'driving') cars.add(actor.id);
            else if (actor.name.startsWith('Bus ')) buses.add(actor.id);
          }
        const lamps = U.uWetLampCount.value;
        peak = Math.max(peak, lamps);
        for (let k = 0; k < lamps; k++) {
          if (U.uWetLamps.value[k].w < 0) red++;
          else white++;
        }
      }
      function stats(values) {
        values.sort((a, b) => a - b);
        return {
          p95: +values[Math.ceil(0.95 * values.length) - 1].toFixed(2),
          worst: +values.at(-1).toFixed(2),
          over33: values.filter((x) => x > 33.34).length,
        };
      }
      return {
        frames: frame.length,
        frame: stats(frame),
        cpu: stats(cpu),
        cars: cars.size,
        buses: buses.size,
        red,
        white,
        peak,
      };
    };
  });
  await page.keyboard.down('w');
  await page.keyboard.down('ArrowRight');
  const loop = (count) => page.evaluate((count) => window.circuits(count), count);
  console.log('Warm-up', await loop(2), await position());
  const before = await memory();
  if (sample)
    await cdp.send('HeapProfiler.startSampling', {
      samplingInterval: 8192,
      includeObjectsCollectedByMajorGC: true,
      includeObjectsCollectedByMinorGC: true,
    });
  const result = await loop(sample ? 4 : 20);
  if (sample) {
    const { profile } = await cdp.send('HeapProfiler.stopSampling');
    await writeFile(join(out, 'allocations.json'), JSON.stringify(profile));
  }
  const after = await memory();
  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('w');
  const finish = await position();
  console.log({ before, result, after, finish });
  await shot('last-turn');
  const lamps = await page.evaluate(() => {
    const { U } = window.lb;
    return U.uStreetLampLights.value.slice(0, U.uStreetLampCount.value).map((v) => v.toArray());
  });
  assert.ok(lamps.length > 0);
  await writeFile(join(out, 'lamps.json'), JSON.stringify(lamps));
  assert.ok(Math.hypot(finish.x - start.x, finish.z - start.z) < 0.25);
  assert.ok(result.peak <= 4 && result.red > 0 && result.white > 0);
  assert.equal(await page.evaluate(() => localStorage['leuven.stamps']), '["Boekarest"]');
  await page.evaluate(() => (window.lb.e.manual = false));
  await page.setViewportSize({ width: 375, height: 760 });
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await page.keyboard.press('h');
  const pad = await page.locator('.street-pad').boundingBox();
  const finger = { id: 1, x: pad.x + pad.width / 2, y: pad.y + pad.height / 2 };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [finger] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...finger, x: finger.x + 36 }] });
  await page.waitForTimeout(600);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const moved = await position();
  assert.ok(Math.hypot(moved.x - finish.x, moved.z - finish.z) > 0.22);
  await shot('phone');
});
