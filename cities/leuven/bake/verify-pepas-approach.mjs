import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { chipShop, shopPoint } from '../../../shared/pepas.ts';

const origin = process.argv[2] ?? 'http://localhost:8787';
const baseline = process.env.BASELINE === '1';
const start = { x: -0.53, z: 403 };
const till = shopPoint(0.7, -4.55);
await streetWalk('First visit to Pepas', async ({ page, arrive, walk, aim, position, shot }) => {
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
  await arrive(start, chipShop.approach, undefined, true);
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  assert.equal(await page.evaluate(() => window.lb.e.tier), 'mini');
  await page.getByLabel('Street lighting').selectOption('day', { force: true });
  await page.waitForTimeout(1400);
  const watch = () =>
    page.evaluate(() => {
      const { r } = window.lb.e;
      const compile = r.compileAsync;
      window.prep = { requests: [], pending: 0 };
      r.compileAsync = function (obj, ...rest) {
        if (!obj.name.startsWith('Pepas')) return compile.call(this, obj, ...rest);
        const event = { name: obj.name, z: window.lb.U.uTorch.value.z };
        window.prep.requests.push(event);
        window.prep.pending++;
        return compile.call(this, obj, ...rest).finally(() => {
          window.prep.pending--;
          event.endZ = window.lb.U.uTorch.value.z;
        });
      };
      let last, steam;
      function frame(t) {
        if (window.framesSeen && last) {
          const { z } = window.lb.U.uTorch.value;
          if (!steam && z < 385) steam = window.scene.getObjectByName('Pepas · hot tray');
          window.framesSeen.push({
            z,
            ms: t - last,
            heap: performance.memory?.usedJSHeapSize / 1048576 || 0,
            programs: r.info.programs.length,
            visible: !!steam?.visible,
            ready: !!steam && !!r.properties.get(steam.material).currentProgram,
          });
        }
        last = t;
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  async function runTo(z) {
    const from = await position();
    const sign = Math.sign(z - from.z);
    await aim({ x: start.x, z });
    await page.keyboard.down('Shift');
    await page.keyboard.down('w');
    try {
      await page.waitForFunction(
        ({ z, sign }) => (window.lb.U.uTorch.value.z - z) * sign >= 0,
        { z, sign },
        { timeout: 40000 },
      );
    } finally {
      await page.keyboard.up('w');
      await page.keyboard.up('Shift');
    }
  }
  await watch();
  for (const phase of ['first', 'repeat']) {
    await page.evaluate(() => (window.framesSeen = []));
    await runTo(306);
    await walk(chipShop.approach);
    await walk(chipShop.entry);
    await aim(till, -0.09);
    await page.waitForTimeout(850);
    const { samples, prep } = await page.evaluate(() => {
      const samples = window.framesSeen;
      window.framesSeen = null;
      return { samples, prep: window.prep };
    });
    assert.ok(chipShop.visit(await position())?.inside);
    const visible = samples.find((f) => f.visible);
    const ready = samples.find((f) => f.ready);
    assert.ok(visible && ready);
    console.log(phase, 'first visible at', visible.z.toFixed(2), 'compiled at', ready.z.toFixed(2), prep);
    for (const [name, frames] of [
      ['route', samples],
      ['door', samples.filter((f) => f.z < 303)],
    ]) {
      const times = frames.map((f) => f.ms).sort((a, b) => a - b);
      console.log(
        name,
        frames.length,
        'frames, >33 ms',
        times.filter((t) => t > 33).length,
        'p95',
        times[Math.floor(0.95 * times.length)].toFixed(2),
        'max',
        times.at(-1).toFixed(2),
        'peak JS heap MiB',
        Math.round(Math.max(...frames.map((f) => f.heap))),
        'programs',
        Math.max(...frames.map((f) => f.programs)),
      );
    }
    if (!baseline) {
      assert.ok(ready.z > visible.z + 2);
      assert.equal(prep.requests.length, 1);
      assert.ok(prep.requests[0].endZ > visible.z);
      assert.equal(prep.pending, 0);
    }
    await shot(phase);
    await walk(chipShop.approach);
    await runTo(start.z);
    await page.waitForFunction(() => !window.scene.getObjectByName('Pepas_Counter'));
  }
  if (!baseline) {
    // A separate visit leaves before crossing the sill. The only job
    // should finish with no new work further down the street.
    await arrive({ x: start.x, z: 310 }, chipShop.approach, () => window.scene.getObjectByName('Pepas_Counter'), true);
    await watch();
    await page.evaluate(() => (window.framesSeen = []));
    await walk(chipShop.approach);
    await walk(chipShop.point(0, 2.4));
    await walk(chipShop.approach);
    await walk({ x: start.x, z: 310 });
    const result = await page.evaluate(() => ({ ...window.prep, drawn: window.framesSeen.some((f) => f.visible) }));
    console.log('Turn back', result);
    assert.equal(result.requests.length, 1);
    assert.equal(result.pending, 0);
    assert.equal(result.drawn, false);
  }
  assert.equal(await page.evaluate(() => localStorage['leuven.stamps']), '["Boekarest"]');
});
