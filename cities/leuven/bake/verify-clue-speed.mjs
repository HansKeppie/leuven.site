import assert from 'node:assert/strict';
import { peacockRoom } from '../../../shared/raffat.ts';
import { bookshop } from '../../../shared/barboek.ts';
import { streetWalk } from './streetWalk.mjs';
const baseline = process.env.BASELINE === '1';

const origin = process.argv[2] ?? 'http://localhost:8787';
const booking = process.env.BOOKING === '1';
const activity = booking ? 'Find your table' : 'Lost bookmark';
const start = activity + ' (F)';
const cancel = booking ? 'Cancel reservation' : 'Cancel search';
await streetWalk(activity, async ({ page, shot, walk, syncAim }) => {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    window.name = 'small';
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('leuven.postcards', '["Rechtestraat"]');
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
  const till = booking ? peacockRoom.entry : bookshop.at(2.766, -8.92);
  const button = (name) => page.getByRole('button', { name, exact: true });
  for (const size of [1440, 375]) {
    await page.setViewportSize({ width: size, height: size === 375 ? 760 : 900 });
    await page.goto(origin + '/?roam=' + [till.x, till.z, till.yaw] + '&camera=first&pitch=-0.16&light=day');
    await button(start).waitFor();
    await page.evaluate(() => {
      const post = window.lb.e.post,
        render = post.render;
      post.render = function (scene, camera, ...args) {
        window.scene = scene;
        window.cam = camera;
        return render.call(this, scene, camera, ...args);
      };
    });
    await page.waitForFunction(() => window.scene && window.lb.e.city.pending === 0);
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    const light = (phase) => page.getByLabel('Street lighting').selectOption(phase, { force: true });
    await light('day');
    await page.waitForTimeout(500);
    await page.evaluate(
      ({ booking, start, cancel }) => {
        const { e } = window.lb;
        const panel = document.querySelector(booking ? '.reservation-card' : '.bookmark-game');
        const images = [...panel.querySelectorAll('canvas')];
        const draw = e.post.render,
          copy = CanvasRenderingContext2D.prototype.drawImage;
        const close = () => [...panel.querySelectorAll('button')].find((b) => b.textContent === cancel).click();
        let stats;
        // Count WebGL calls only while the photograph is being rendered.
        // Read the canvas back for comparison after the timed interval.
        const gl = WebGL2RenderingContext.prototype,
          read = gl.readPixels;
        gl.readPixels = function (...args) {
          if (stats?.inPhoto) stats.reads++;
          return read.apply(this, args);
        };
        const compile = gl.compileShader;
        gl.compileShader = function (...args) {
          if (stats?.inPhoto) stats.shaders++;
          return compile.apply(this, args);
        };
        const now = () => performance.now();
        e.post.render = function (...args) {
          const t = now();
          if (stats) stats.inPhoto = args[1] !== stats.street;
          const result = draw.apply(this, args);
          if (stats?.inPhoto) stats.render.push(now() - t);
          if (stats) stats.inPhoto = false;
          return result;
        };
        CanvasRenderingContext2D.prototype.drawImage = function (...args) {
          const t = now();
          copy.apply(this, args);
          if (stats && images.includes(this.canvas)) {
            stats.copy.push(now() - t);
            if (stats.cancel) queueMicrotask(close);
          }
        };
        window.profile = async (cancel) => {
          const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
          let t = await frame();
          const record = (stats = { cancel, shaders: 0, reads: 0, copy: [], render: [], street: window.cam });
          const begin = now();
          const names = [start, booking ? 'Reservation photo (F)' : 'Bookmark clue (F)'];
          const trigger = [...document.querySelectorAll('button')].find(
            (b) => !b.hidden && names.includes(b.textContent),
          );
          trigger.click();
          const dialog = now() - begin;
          let worst = 0,
            paint = 0;
          const footer = panel.querySelector('footer');
          const initial = footer.getBoundingClientRect().y;
          for (let i = 0; i < 20; i++) {
            const next = await frame();
            worst = Math.max(worst, next - t);
            t = next;
            if (
              !paint &&
              panel.open &&
              images.every((c) => !c.hidden && c.offsetWidth && getComputedStyle(c).visibility === 'visible')
            )
              paint = now() - begin;
            if (i >= 4 && (cancel || paint)) break;
          }
          stats = null;
          const data = images.map((c) => {
            const pixels = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
            let total = 0;
            for (let i = 0; i < pixels.length; i += 4) total += pixels[i] + pixels[i + 1] + pixels[i + 2];
            return total;
          });
          return {
            reads: record.reads,
            shaders: record.shaders,
            dialog,
            worst,
            paint,
            shift: Math.abs(footer.getBoundingClientRect().y - initial),
            render: record.render,
            copy: record.copy,
            area: images.map((c) => c.width * c.height),
            data,
            open: panel.open,
          };
        };
      },
      { booking, start, cancel },
    );
    const run = async (name, cancel = false) => {
      const sample = await page.evaluate((cancel) => window.profile(cancel), cancel);
      console.log(
        size,
        name,
        JSON.stringify(sample, (_, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v)),
      );
      assert.equal(sample.open, !cancel);
      if (booking && !baseline) {
        assert.equal(sample.reads, 0);
        assert.equal(sample.shaders, 0);
      }
      if (!cancel) {
        assert.ok(sample.paint > 0 && sample.data.every((v) => v > 1000000));
        if (!baseline) assert.ok(sample.shift < 1);
        await shot(name + '-' + size);
      }
      return sample;
    };
    const cold = await run('first');
    assert.equal(cold.copy.length, booking ? 1 : 2);
    await button('Keep looking').click();
    await page.waitForTimeout(240);
    const repeat = await run('repeat');
    assert.deepEqual(repeat.data, cold.data);
    assert.equal(repeat.copy.length, 0);
    await button('Keep looking').click();
    await light('night');
    await page.waitForTimeout(680);
    const changed = await run('night');
    if (!baseline) {
      assert.equal(changed.copy.length, booking ? 1 : 2);
      assert.notDeepEqual(changed.data, cold.data);
    }
    if (booking) {
      await button('Keep looking').click();
      await syncAim();
      const at = peacockRoom.at;
      await walk(at(0.06, -12.56));
      await walk(at(-1.53, -12.56));
      await walk(at(-1.52, -9.19));
      await light('day');
      await page.waitForTimeout(500);
    } else {
      await button(cancel).click();
      await button(start).waitFor();
    }
    const cancelled = await run('cancel', true);
    assert.equal(cancelled.copy.length, 1);
    if (booking) {
      const at = peacockRoom.at;
      await walk(at(-1.53, -12.56));
      await walk(at(0.06, -12.56));
      await walk(till);
    }
    await button(start).waitFor();
    const next = await run('restart');
    if (booking) {
      assert.equal(next.copy.length, 1);
      assert.notDeepEqual(next.data, cancelled.data);
      await button('Keep looking').click();
      const reopened = await run('reopen');
      assert.deepEqual(reopened.data, next.data);
      assert.equal(reopened.copy.length, 0);
    }
    await button(cancel).click();
    assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
      '["Boekarest"]',
      '["Rechtestraat"]',
    ]);
  }
});
