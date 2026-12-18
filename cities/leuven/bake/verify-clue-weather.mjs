import assert from 'node:assert/strict';
import { peacockRoom } from '../../../shared/raffat.ts';
import { bookshop } from '../../../shared/barboek.ts';
import { streetWalk } from './streetWalk.mjs';
const origin = process.argv[2] ?? 'http://localhost:8787';
const baseline = process.env.BASELINE === '1';

await streetWalk('Weather in photo clues', async ({ page, shot }) => {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('leuven.postcards', '["Rechtestraat"]');
    window.name = 'small';
    const start = Date.now();
    window.clock = 0;
    Date.now = () => start + window.clock;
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
  for (const booking of [true, false]) {
    const name = booking ? 'Raffat' : 'Books';
    const count = booking ? 1 : 2;
    const here = booking ? peacockRoom.entry : bookshop.at(2.766, -8.92);
    await page.setViewportSize({ width: 375, height: 760 });
    await page.goto(origin + '/?roam=' + [here.x, here.z, here.yaw] + '&camera=first&pitch=-0.16&light=day');
    await page
      .getByRole('button', { name: (booking ? 'Find your table' : 'Lost bookmark') + ' (F)', exact: true })
      .waitFor();
    await page.waitForFunction(() => window.lb.e.city.pending === 0);
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    await page.evaluate((booking) => {
      const panel = document.querySelector(booking ? '.reservation-card' : '.bookmark-game');
      const e = window.lb.e,
        draw = e.post.render,
        copy = CanvasRenderingContext2D.prototype.drawImage;
      const frame = () => new Promise(requestAnimationFrame);
      let street, last, record;
      e.post.render = function (scene, cam, ...args) {
        street ??= cam;
        last = cam;
        return draw.call(this, scene, cam, ...args);
      };
      CanvasRenderingContext2D.prototype.drawImage = function (...args) {
        copy.apply(this, args);
        if (!record || args[0] !== e.canvas || this.canvas.width !== (booking ? 660 : 540)) return;
        record.copies++;
        if (record.cancel && record.copies === 1)
          queueMicrotask(() => {
            const text = booking ? 'Cancel reservation' : 'Cancel search';
            [...panel.querySelectorAll('button')].find((b) => b.textContent === text).click();
          });
      };
      function change(label, value) {
        const select = document.querySelector('select[aria-label="' + label + '"]');
        select.value = value;
        select.dispatchEvent(new Event('change'));
      }
      window.sample = async (key) => {
        let t = await frame();
        const stats = (record = { copies: 0, worst: 0, long: 0, wrong: 0, partial: 0, cancel: key === 'cancel' });
        const shower = key === 'rain' || key === 'clear';
        if (key === 'open' || key === 'restart')
          document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF', key: 'f', bubbles: true }));
        if (key === 'minute') window.clock += 60000;
        if (shower) change('Weather', key);
        if (key === 'night' || key === 'cancel') change('Street lighting', key === 'night' ? 'night' : 'day');
        for (let i = 0; i < 180; i++) {
          const next = await frame();
          const dt = next - t;
          stats.worst = Math.max(stats.worst, Math.round(dt * 10) / 10);
          if (dt > 25) stats.long++;
          t = next;
          if (street !== last) stats.wrong++;
          const visible = [...panel.querySelectorAll('canvas')].filter(
            (c) => c.offsetWidth && !c.hidden && getComputedStyle(c).visibility === 'visible',
          ).length;
          if (visible === 1 && !booking) stats.partial++;
          if (i >= 12 && (!shower || Math.abs(window.lb.U.uShower.value - (key === 'rain' ? 1 : 0)) < 0.015)) break;
        }
        record = null;
        const sums = [...panel.querySelectorAll('canvas')].map((c) => {
          const p = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
          let total = 0;
          for (let i = 1; i < p.length; i += 4) total += p[i];
          return total;
        });
        return { ...stats, sums, open: panel.open };
      };
    }, booking);
    await page.waitForTimeout(600);
    let last;
    for (const key of ['open', 'minute', 'rain', 'clear', 'night', 'cancel', 'restart']) {
      const r = await page.evaluate((key) => window.sample(key), key);
      console.log(name, key, JSON.stringify(r));
      assert.equal(r.open, key !== 'cancel');
      if (!baseline) {
        assert.equal(r.copies, key === 'minute' ? 0 : key === 'cancel' ? 1 : count);
        assert.equal(r.wrong, 0);
        assert.equal(r.partial, 0);
        if (key === 'minute') assert.deepEqual(r.sums, last);
        if (['rain', 'clear', 'night'].includes(key)) assert.notDeepEqual(r.sums, last);
      }
      last = r.sums;
      if (['rain', 'night', 'restart'].includes(key)) await shot(name + '-' + key);
    }
    assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
      '["Boekarest"]',
      '["Rechtestraat"]',
    ]);
  }
});
