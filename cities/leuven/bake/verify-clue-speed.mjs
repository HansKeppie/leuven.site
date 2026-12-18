import assert from 'node:assert/strict';
import { bookshop } from '../../../shared/barboek.ts';
import { streetWalk } from './streetWalk.mjs';
const baseline = process.env.BASELINE === '1';

const origin = process.argv[2] ?? 'http://localhost:8787';
await streetWalk('Lost bookmark', async ({ page, shot }) => {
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
  const till = bookshop.at(2.766, -8.92);
  const button = (name) => page.getByRole('button', { name, exact: true });
  for (const size of [1440, 375]) {
    await page.setViewportSize({ width: size, height: size === 375 ? 760 : 900 });
    await page.goto(origin + '/?roam=' + [till.x, till.z, till.yaw] + '&camera=first&pitch=-0.16&light=day');
    await button('Lost bookmark (F)').waitFor();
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
    await page.evaluate(() => {
      const { e } = window.lb;
      const panel = document.querySelector('.bookmark-game');
      const images = [...panel.querySelectorAll('canvas')];
      const draw = e.post.render,
        copy = CanvasRenderingContext2D.prototype.drawImage;
      const close = () => [...panel.querySelectorAll('button')].find((b) => b.textContent === 'Cancel search').click();
      let stats;
      const now = () => performance.now();
      e.post.render = function (...args) {
        const t = now();
        const result = draw.apply(this, args);
        if (stats && window.cam !== stats.street) stats.render.push(now() - t);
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
        const record = (stats = { cancel, copy: [], render: [], street: window.cam });
        const start = now();
        const trigger = [...document.querySelectorAll('button')].find(
          (b) =>
            b.textContent ===
            (window.scene.getObjectByName('Lost bookmark') ? 'Bookmark clue (F)' : 'Lost bookmark (F)'),
        );
        trigger.click();
        const dialog = now() - start;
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
            paint = now() - start;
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
    });
    const run = async (name, cancel = false) => {
      const sample = await page.evaluate((cancel) => window.profile(cancel), cancel);
      console.log(
        size,
        name,
        JSON.stringify(sample, (_, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v)),
      );
      assert.equal(sample.open, !cancel);
      if (!cancel) {
        assert.ok(sample.paint > 0 && sample.data.every((v) => v > 1000000));
        if (!baseline) assert.ok(sample.shift < 1);
        await shot(name + '-' + size);
      }
      return sample;
    };
    const cold = await run('first');
    assert.equal(cold.copy.length, 2);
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
      assert.equal(changed.copy.length, 2);
      assert.notDeepEqual(changed.data, cold.data);
    }
    await button('Cancel search').click();
    await button('Lost bookmark (F)').waitFor();
    const cancelled = await run('cancel', true);
    assert.equal(cancelled.copy.length, 1);
    await button('Lost bookmark (F)').waitFor();
    await run('restart');
    await button('Cancel search').click();
    assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
      '["Boekarest"]',
      '["Rechtestraat"]',
    ]);
  }
});
