import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

const origin = process.argv[2] ?? 'http://localhost:8787';
const local = new URL(origin).protocol !== 'https:';
const count = local ? Number(process.env.TRIALS ?? 10) : 1;
assert.ok(Number.isInteger(count) && count > 0);
const samples = [];
for (let i = 0; i < count; i++) {
  await streetWalk('First drops', async ({ page, shot, position }) => {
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
    await page.goto(origin + '/?roam=211.03545,204.38792,0.70016&camera=first&pitch=-0.16&light=dusk', {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForFunction(() => window.lb?.e?.streetFrame);
    await page.evaluate(() => {
      const e = window.lb.e,
        r = e.r,
        gl = r.getContext();
      const run = e.streetFrame,
        draw = e.post.render,
        direct = r.renderBufferDirect;
      const trace = (window.trace = []);
      let f;
      let liquid;
      window.disposed = 0;
      e.post.render = function (scene) {
        if (!liquid) {
          liquid = scene.getObjectByName('Madmum_Shot');
          if (liquid) {
            const g = liquid.geometry;
            window.indexSize = g.index.array.byteLength;
            window.buffers = new Set([g.index, ...Object.values(g.attributes)].map((a) => (a.data ?? a).array.buffer));
            g.addEventListener('dispose', () => window.disposed++);
          }
        }
        if (f) f.visible = !!liquid?.visible;
        return draw.apply(this, arguments);
      };
      // Observe WebGL submissions without introducing a readback or a driver sync.
      for (const key of ['compileShader', 'getUniformLocation', 'bufferData']) {
        const original = gl[key];
        gl[key] = function () {
          if (f) {
            if (key === 'bufferData') {
              const data = arguments[1];
              if (window.buffers?.has(data?.buffer)) {
                if (arguments[0] === gl.ELEMENT_ARRAY_BUFFER) f.indices += data.byteLength;
                else f.bytes += data.byteLength;
              }
            } else f[key]++;
          }
          return original.apply(this, arguments);
        };
      }
      r.renderBufferDirect = function (camera, scene, geometry, material, obj) {
        if (!f || obj !== liquid) return direct.apply(this, arguments);
        const start = performance.now(),
          shaders = f.compileShader,
          uniforms = f.getUniformLocation;
        const result = direct.apply(this, arguments);
        f.shaders += f.compileShader - shaders;
        f.uniforms += f.getUniformLocation - uniforms;
        f.submit += performance.now() - start;
        f.draws++;
        return result;
      };
      e.streetFrame = function () {
        f = {
          start: performance.now(),
          tick: document.timeline.currentTime,
          bytes: 0,
          indices: 0,
          compileShader: 0,
          getUniformLocation: 0,
          shaders: 0,
          uniforms: 0,
          draws: 0,
          submit: 0,
        };
        run.apply(this, arguments);
        f.work = performance.now() - f.start;
        trace.push(f);
        f = undefined;
      };
    });
    const button = (name) => page.getByRole('button', { name, exact: true });
    await button('Dial in the espresso (F)').waitFor();
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    await page.waitForFunction(() => window.buffers && window.lb.e.city.pending === 0 && window.trace.length > 68);
    if (local && process.env.SLOW === '1') {
      const session = await page.context().newCDPSession(page);
      await session.send('Emulation.setCPUThrottlingRate', { rate: 2 });
    }
    const here = await position();
    assert.equal(await page.evaluate(() => window.trace.some((f) => f.draws || f.bytes)), false);
    await page.keyboard.press('f');
    await button('Start pump').waitFor();
    await page.waitForTimeout(330);
    for (const mode of ['cold', 'repeat']) {
      await page.evaluate(() => (window.trace.length = 0));
      await page.keyboard.press('1');
      await page.waitForFunction(() => window.trace.filter((f) => f.visible).length >= 8);
      const frames = await page.evaluate(() => window.trace);
      const idx = frames.findIndex((f) => f.visible);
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
        uniforms: first.uniforms,
        bytes: first.bytes,
        indices: first.indices,
        missed: missed(first, next),
        wetBytes: pre.reduce((n, f) => n + f.bytes, 0),
        wetLong: Math.max(...pre.map((f, j) => frames[j + 1].start - f.start)),
        wetMissed: pre.reduce((n, f, j) => n + missed(f, frames[j + 1]), 0),
      };
      console.log(JSON.stringify(row, (_, v) => (typeof v === 'number' ? +v.toFixed(2) : v)));
      // Three binds the index buffer on the first real draw. All
      // vertex attributes should already be present before that draw.
      assert.equal(row.bytes, 0);
      assert.equal(row.indices, mode === 'cold' ? await page.evaluate(() => window.indexSize) : 0);
      assert.equal(row.shaders, 0);
      assert.equal(row.uniforms, 0);
      assert.equal(
        pre.some((f) => f.draws > 0),
        false,
      );
      if (mode === 'cold') assert.ok(row.wetBytes > 0);
      else assert.equal(row.wetBytes, 0);
      samples.push(row);
      if (!i && mode === 'cold') await shot('first-drops');
      await page.keyboard.press('1');
      await button('Next shot').waitFor();
      await page.keyboard.press('1');
      await button('Start pump').waitFor();
      await page.waitForTimeout(170);
    }
    await page.keyboard.press('Escape');
    await button('Dial in the espresso (F)').waitFor();
    assert.deepEqual(await position(), here);
    assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
      '["Boekarest"]',
      '["Rechtestraat"]',
    ]);
    await button('Explore').click();
    await page.getByRole('searchbox').fill('Station');
    await button('Station Leuven').click({ timeout: 3000 });
    await page.waitForFunction(() => window.disposed > 0, null, { timeout: 5000 });
    assert.equal(await page.evaluate(() => window.disposed), 1);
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
