import assert from 'node:assert/strict';
import { bookshop } from '../../../shared/barboek.ts';
import { taproom } from '../../../shared/domus.ts';
import { streetWalk } from './streetWalk.mjs';

const origin = process.argv[2] ?? 'http://localhost:8787';
const baseline = process.env.BASELINE === '1';

await streetWalk('Indoor draws', async ({ page, arrive, walk, aim, position, shot }) => {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    window.shaders = 0;
    const gl = WebGL2RenderingContext.prototype,
      compile = gl.compileShader;
    gl.compileShader = function (shader) {
      window.shaders++;
      return compile.call(this, shader);
    };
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
  for (const [name, room, counter, path] of [
    ['Domus', taproom, taproom.point(0, -9.6), []],
    [
      'Barboek',
      bookshop,
      bookshop.at(2.77, -8.92),
      [bookshop.at(0.55, -8.92), bookshop.at(0.55, -6.17), bookshop.point(0, -6.17)],
    ],
  ]) {
    const wall = room === bookshop ? room.at(2.77, -12) : room.point(0, -12);
    const windows = room === bookshop ? room.at(2.81, 0) : room.approach;
    await arrive(room.approach, wall, undefined, true);
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);

    await page.evaluate(() => {
      const { post, city, r } = window.lb.e;
      const draw = post.render;
      const prepare = r.compileAsync;
      window.prepared = 0;
      r.compileAsync = function (...args) {
        const before = window.shaders;
        const result = prepare.apply(this, args);
        window.prepared += window.shaders - before;
        return result;
      };
      post.render = function (...args) {
        const { calls, triangles } = r.info.render;
        const time = performance.now();
        draw.apply(this, args);
        const data = window.samples;
        data?.push({
          calls: r.info.render.calls - calls,
          triangles: r.info.render.triangles - triangles,
          ms: performance.now() - time,
          tiles: city.group.visible,
        });
        if (!window.compare) return;
        // Hold the entire scene, time and lighting fixed. Draw this same
        // frame again with just the tile layer restored.
        const canvas = r.domElement;
        const c = document.createElement('canvas');
        c.width = canvas.width;
        c.height = canvas.height;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        const capture = () => {
          ctx.drawImage(canvas, 0, 0);
          return ctx.getImageData(0, 0, c.width, c.height).data;
        };
        const before = capture(),
          state = city.group.visible;
        city.group.visible = true;
        const full = r.info.render.calls;
        draw.apply(this, args);
        city.group.visible = state;
        const after = capture();
        let delta = 0;
        for (let i = 0; i < before.length; i++) if (Math.abs(before[i] - after[i]) > 2) delta++;
        window.comparison = { delta, full: r.info.render.calls - full };
        window.compare = false;
      };
    });
    async function measure(lap, view, move, show) {
      await page.evaluate(() => {
        window.samples = [];
        window.start = window.shaders;
        window.early = window.prepared;
        window.intervals = [];
        let last;
        function tick(time) {
          if (!window.samples) return;
          if (last) window.intervals.push(time - last);
          last = time;
          requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
      await move();
      const stats = await page.evaluate(async () => {
        const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
        for (let i = 0; i < 45; i++) await frame();
        const samples = window.samples.slice(-40);
        window.samples = null;
        const median = (key) => samples.map((s) => s[key]).sort((a, b) => a - b)[20];
        const intervals = window.intervals.sort((a, b) => a - b);
        const compiles = window.shaders - window.start;
        window.compare = true;
        while (window.compare) await frame();
        return {
          ...window.comparison,
          calls: median('calls'),
          triangles: median('triangles'),
          renderMs: +median('ms').toFixed(2),
          tiles: samples.filter((s) => s.tiles).length,
          compiles,
          prepared: window.prepared - window.early,
          worst: +intervals.at(-1).toFixed(1),
          p95: +intervals[Math.floor(intervals.length * 0.95)].toFixed(1),
        };
      });
      console.log(name, lap, view, JSON.stringify(stats));
      if (process.env.PREPARE === '1' && lap === 'cold') {
        if (view === 'wall') assert.ok(stats.prepared > 0);
        if (view === 'windows') assert.ok(stats.compiles - stats.prepared < 16);
      }
      if (lap === 'cold') await shot(name + '-' + view);
      assert.equal(stats.tiles, show || baseline ? 40 : 0);
      assert.equal(stats.delta, 0);
      if (!show && !baseline) assert.ok(stats.full > stats.calls);
      assert.ok(await page.evaluate(() => window.lb.e.city.group.visible));
    }
    for (const lap of ['cold', 'warm']) {
      await measure(
        lap,
        'wall',
        async () => {
          for (const target of [...path].reverse()) await walk(target);
          await walk(counter);
          assert.ok(room.visit(await position())?.inside);
          await aim(wall, -0.09);
        },
        false,
      );
      await measure(lap, 'windows', () => aim(windows, -0.04), true);
      if (lap === 'warm') {
        const [left, right] = room === bookshop ? [-1.32, 6.04] : [-2.39, 2.39];
        await measure(lap, 'left', () => aim(room.at(left, 0), -0.04), true);
        await measure(lap, 'right', () => aim(room.at(right, 0), -0.04), true);
      }
      await measure(
        lap,
        'exit',
        async () => {
          for (const target of path) await walk(target);
          await walk(room.approach);
        },
        true,
      );
      assert.equal(room.visit(await position())?.inside, false);
    }
    assert.equal(await page.evaluate(() => localStorage['leuven.stamps']), '["Boekarest"]');
  }
});
