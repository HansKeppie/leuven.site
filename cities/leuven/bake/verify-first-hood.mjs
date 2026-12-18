import { watchFirstDraw } from './firstDraw.mjs';
import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

const origin = process.argv[2] ?? 'http://localhost:8787';
const local = new URL(origin).protocol !== 'https:';
const count = local ? Number(process.env.TRIALS ?? 10) : 1;
assert.ok(Number.isInteger(count) && count > 0);
const samples = [];
for (let i = 0; i < count; i++) {
  await streetWalk('First raincoat', async ({ page, shot, position }) => {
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

    await watchFirstDraw(page, 'Rain hood', 'Raincoat');
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    await page.waitForFunction(() => window.lb.e.city.pending === 0 && window.trace.length > 180);
    const weather = page.getByLabel('Weather', { exact: true });
    const here = await position();
    assert.ok(Math.hypot(here.x - 1005, here.z + 132) < 0.3);
    const cancel = local && process.env.CANCEL;
    if (cancel) {
      // Change our mind after precisely one wet frame. Stop through the
      // normal keyboard or selector handler while compilation is pending.
      await weather.evaluate((select, exit) => {
        const e = window.lb.e,
          run = e.streetFrame;
        e.streetFrame = function () {
          run.apply(this, arguments);
          if (!window.lb.U.uShower.value) return;
          e.streetFrame = run;
          if (exit)
            document.body.dispatchEvent(
              new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true }),
            );
          else {
            select.value = 'clear';
            select.dispatchEvent(new Event('change', { bubbles: true }));
          }
        };
      }, cancel === 'map');
      await weather.selectOption('rain', { force: true });
      if (cancel === 'map') {
        await page.waitForFunction(() => !window.lb.e.streetFrame, null, { timeout: 3500 });
        await page.waitForTimeout(320);
        assert.equal(await page.evaluate(() => window.lb.U.uShower.value), 0);
        console.log('Left for the map after one wet frame');
        return;
      }
      await page.waitForFunction(() => window.trace.some((f) => f.rain > 0) && window.lb.U.uShower.value < 0.003);
    }
    assert.equal(await page.evaluate(() => window.trace.some((f) => f.draws > 0)), false);
    for (const mode of ['cold', 'repeat']) {
      await page.evaluate(() => (window.trace.length = 0));
      await weather.selectOption('rain', { force: true });
      await page.waitForFunction(() => window.trace.some((f) => f.hoods) && window.lb.U.uShower.value > 0.52, null, {
        timeout: 7000,
      });
      const frames = await page.evaluate(() => window.trace);
      const start = frames.findIndex((f) => f.rain > 0.01);
      const index = frames.findIndex((f) => f.draws);
      const first = frames[index],
        next = frames[index + 1];
      assert.ok(start >= 0 && index >= start && next);
      const rows = frames.slice(start, index + 1);
      const skipped = (a, b) => Math.max(0, Math.round((b.tick - a.tick) * 0.06) - 1);
      const row = {
        i,
        mode,
        at: index - start,
        rain: first.rain,
        work: first.work,
        draw: first.submit,
        draws: first.draws,
        links: first.links,
        queries: first.uniforms,
        before: rows.slice(0, -1).flatMap((f) => f.programs),
        interval: next.start - first.start,
        previous: Math.max(0, ...rows.slice(0, -1).map((f) => f.work)),
        peak: Math.max(...rows.map((f, j) => frames[start + j + 1].start - f.start)),
        missed: skipped(first, next),
        allMissed: rows.reduce((n, f, j) => n + skipped(f, frames[start + j + 1]), 0),
      };
      console.log(JSON.stringify(row, (_, v) => (typeof v === 'number' ? +v.toFixed(2) : v)));
      samples.push(row);
      if (mode === 'repeat') assert.ok(frames.every((f) => !f.links && !f.uniforms));
      if (!i && mode === 'cold') await shot('hoods');
      await weather.selectOption('clear', { force: true });
      await page.waitForFunction(() => window.lb.U.uShower.value < 0.005);
      assert.equal(await page.evaluate(() => window.trace.at(-1).draws), 0);
    }
    assert.deepEqual(await position(), here);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !window.lb.e.streetFrame);
    assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
      '["Boekarest"]',
      '["Rechtestraat"]',
    ]);
  });
}
for (const mode of ['cold', 'repeat']) {
  const rows = samples.filter((r) => r.mode === mode);
  if (!rows.length) continue;
  const percentile = (key, q = 0.95) => {
    const values = rows.map((r) => r[key]).sort((a, b) => a - b);
    const mid = Math.floor(values.length / 2);
    if (q === 0.5 && values.length % 2 === 0) return +((values[mid - 1] + values[mid]) / 2).toFixed(2);
    return +values[Math.ceil(values.length * q) - 1].toFixed(2);
  };
  console.log(
    mode,
    JSON.stringify({
      count,
      p95: percentile('interval'),
      cpu: percentile('work', 0.5),
      draw: percentile('draw', 0.5),
      peak: percentile('peak'),
      prep: percentile('previous'),
      missed: rows.reduce((n, r) => n + r.missed, 0),
      allMissed: rows.reduce((n, r) => n + r.allMissed, 0),
    }),
  );
}
