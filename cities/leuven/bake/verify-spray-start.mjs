import { watchFirstDraw } from './firstDraw.mjs';
import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

const origin = process.argv[2] ?? 'http://localhost:8787';
const local = new URL(origin).protocol !== 'https:';
const count = local ? Number(process.env.TRIALS ?? 10) : 1;
assert.ok(Number.isInteger(count) && count > 0);
const samples = [];
for (let i = 0; i < count; i++) {
  await streetWalk('First tyre spray', async ({ page, shot, position }) => {
    if (!local) {
      await page.route('**/*', (route) => {
        const req = route.request(),
          url = new URL(req.url());
        if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
        return route.continue();
      });
      await page.context().routeWebSocket('**/*', (socket) => socket.close());
    }
    await page.setViewportSize({ width: 375, height: 760 });
    await page.addInitScript(() => {
      localStorage.setItem('leuven.multiplayer', 'off');
      localStorage.setItem('lb.quality', '"mini"');
      localStorage.setItem('leuven.stamps', '["Boekarest"]');
      localStorage.setItem('leuven.postcards', '["Rechtestraat"]');
    });
    await page.goto(origin + '/?roam=1005,-132,0.44192&camera=first&pitch=-0.16&light=dusk&torch=off', {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForFunction(() => window.lb?.e?.streetFrame);
    await watchFirstDraw(page, 'Tyre spray');
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    await page.waitForFunction(() => window.buffers && window.lb.e.city.pending === 0 && window.trace.length > 80);
    if (local && process.env.SLOW === '1') {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 2 });
    }
    if (process.env.DRY === '1') {
      // Hold the weather steady past the first traffic refresh. The
      // car can become visible just as the weather selector is used.
      await page.waitForFunction(() => window.trace.length >= 180);
      const vehicles = await page.evaluate(() =>
        window.trace
          .filter((f) => f.programs.some((name) => name.includes('driving')))
          .map(({ programs, work, rain, draws }) => ({ programs, work, rain, draws })),
      );
      assert.ok(vehicles.every((f) => !f.rain && !f.draws));
      console.log('Dry arrivals', JSON.stringify(vehicles));
    }
    const weather = page.getByLabel('Weather', { exact: true });
    const here = await position();
    assert.equal(await page.evaluate(() => window.trace.some((f) => f.draws || f.bytes)), false);
    for (const mode of ['cold', 'repeat']) {
      await page.evaluate(() => (window.trace.length = 0));
      await weather.selectOption('rain', { force: true });
      await page.waitForFunction(
        () =>
          window.trace.findIndex((f) => f.draws > 0) >= 0 &&
          window.trace.length - window.trace.findIndex((f) => f.draws > 0) > 5,
        null,
        { timeout: 16000 },
      );
      const frames = await page.evaluate(() => window.trace);
      const idx = frames.findIndex((f) => f.draws > 0);
      const first = frames[idx];
      assert.equal(first.draws, 1);
      const next = frames[idx + 1];
      const pre = frames.slice(0, idx);
      const missed = (a, b) => Math.max(0, Math.round((b.tick - a.tick) * 0.06) - 1);
      const row = {
        i,
        mode,
        frames: idx,
        firstMs: next.start - first.start,
        work: first.work,
        draw: first.submit,
        shaders: first.shaders,
        links: first.links,
        uniforms: first.uniforms,
        bytes: first.bytes,
        indices: first.indices,
        missed: missed(first, next),
        wetPeak: pre.reduce(
          (worst, f, j) =>
            f.work > worst.work
              ? {
                  at: j,
                  rain: f.rain,
                  work: f.work,
                  links: f.linkProgram,
                  programs: f.programs,
                  queries: f.getUniformLocation,
                }
              : worst,
          { work: 0 },
        ),
        wetBytes: pre.reduce((n, f) => n + f.bytes, 0),
        wetLong: Math.max(...pre.map((f, j) => frames[j + 1].start - f.start)),
        wetMissed: pre.reduce((n, f, j) => n + missed(f, frames[j + 1]), 0),
      };
      console.log(JSON.stringify(row, (_, v) => (typeof v === 'number' ? +v.toFixed(2) : v)));

      // Timings vary with the hardware. Only the repeated WebGL work
      // and the resource lifetimes are correctness assertions.
      if (mode === 'repeat') {
        assert.equal(row.shaders, 0);
        assert.equal(row.uniforms, 0);
        assert.equal(row.bytes, 0);
        assert.equal(row.links, 0);
        assert.equal(row.indices, 0);
      }
      samples.push(row);
      if (!i && mode === 'cold') await shot('first-spray');
      await weather.selectOption('clear', { force: true });
      await page.waitForFunction(() => window.lb.U.uShower.value < 0.01);
      await page.waitForTimeout(320);
      assert.equal(await page.evaluate(() => window.trace.at(-1).visible), false);
    }
    assert.deepEqual(await position(), here);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !window.lb.e.streetFrame);
    assert.equal(await page.evaluate(() => window.disposed), 1);
    assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
      '["Boekarest"]',
      '["Rechtestraat"]',
    ]);
  });
}
for (const mode of ['cold', 'repeat']) {
  const rows = samples.filter((r) => r.mode === mode);
  const p95 = (key) =>
    +rows
      .map((r) => r[key])
      .sort((a, b) => a - b)
      [Math.ceil(rows.length * 0.95) - 1].toFixed(2);
  console.log(
    mode,
    JSON.stringify({
      count,
      p95: p95('firstMs'),
      cpu: p95('work'),
      submit: p95('draw'),
      wet: p95('wetLong'),
      missed: rows.reduce((n, r) => n + r.missed, 0),
      wetMissed: rows.reduce((n, r) => n + r.wetMissed, 0),
    }),
  );
}
