import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
const origin = process.argv[2] ?? 'http://localhost:8787';
const local = new URL(origin).protocol !== 'https:';
const count = local ? Number(process.env.TRIALS ?? 3) : 1;
const baseline = process.argv.includes('--baseline');
for (let trial = 0; trial < count; trial++)
  await streetWalk('Bagel camera', async ({ page, shot }) => {
    if (!local) {
      await page.route('**/*', (route) => {
        const req = route.request(),
          url = new URL(req.url());
        if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
        return route.continue();
      });
      await page.context().routeWebSocket('**/*', (socket) => socket.close());
    }
    // Sample one exposure per choice, including the finished seal.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 320, height: 640 });
    await page.addInitScript(() => {
      localStorage.setItem('leuven.multiplayer', 'off');
      localStorage.setItem('lb.quality', '"mini"');
      localStorage.setItem('leuven.stamps', '["Boekarest"]');
      localStorage.setItem('leuven.postcards', '["Rechtestraat"]');
    });
    const button = (name) => page.getByRole('button', { name, exact: true });
    const panel = page.locator('.bagel-counter[open]');
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    async function tap(el) {
      const b = await el.boundingBox();
      assert.ok(b);
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 }],
      });
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    await page.goto(origin + '/?roam=10.10565,146.45980,1.29974&camera=first&pitch=-0.16&light=day&torch=off');
    const start = button('Take bagel order (F)'),
      make = button('Build a bagel (F)');
    await start.waitFor();
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    await tap(start);
    await button('Take ticket').waitFor();
    await tap(button('Take ticket'));
    await panel.waitFor({ state: 'hidden' });
    await page.keyboard.down('w');
    try {
      await make.waitFor({ timeout: 8000 });
    } finally {
      await page.keyboard.up('w');
    }
    await page.evaluate(() => {
      const { e } = window.lb,
        gl = e.r.getContext();
      const image = document.querySelector('.bagel-counter canvas');
      const render = e.post.render,
        submit = e.r.renderBufferDirect,
        copy = CanvasRenderingContext2D.prototype.drawImage;
      let active = false,
        record;
      window.exposures = [];
      // Time a real tap through the copy, without forcing a GPU readback.
      document.addEventListener(
        'pointerdown',
        (event) => {
          if (!event.target.closest('.bagel-choices')) return;
          record = {
            start: performance.now(),
            copies: 0,
            rooms: 0,
            others: 0,
            links: 0,
            queries: 0,
            parts: [],
            render: 0,
          };
        },
        true,
      );
      for (const [key, field] of [
        ['linkProgram', 'links'],
        ['getUniformLocation', 'queries'],
      ]) {
        const old = gl[key];
        gl[key] = function () {
          if (active) record[field]++;
          return old.apply(this, arguments);
        };
      }
      e.r.renderBufferDirect = function (camera, scene, g, m, o) {
        if (active && !m.isMeshDepthMaterial) {
          if (o.name.startsWith('Nosh_Bagel')) record.parts.push(o.name);
          else if (o.name.startsWith('Nosh_')) record.rooms++;
          else if (!camera.isOrthographicCamera) record.others++;
        }
        return submit.apply(this, arguments);
      };
      e.post.render = function (scene, cam) {
        active = !!record && cam.far <= 1.31;
        const t = performance.now();
        try {
          return render.apply(this, arguments);
        } finally {
          if (active) record.render += performance.now() - t;
          active = false;
        }
      };
      CanvasRenderingContext2D.prototype.drawImage = function () {
        const t = performance.now();
        const ret = copy.apply(this, arguments);
        if (this.canvas === image) {
          window.copies = (window.copies ?? 0) + 1;
          if (record) {
            record.copy = performance.now() - t;
            record.ms = performance.now() - record.start;
            record.copies++;
            window.exposures.push(record);
            record = undefined;
          }
        }
        return ret;
      };
    });
    await tap(make);
    await page.waitForFunction(() => window.copies === 1);
    const choice = (i) => panel.locator('.bagel-choices button').nth(i - 1);
    async function pick(i) {
      const from = await page.evaluate(() => window.exposures.length);
      await tap(choice(i));
      await page.waitForFunction((n) => window.exposures.length > n, from, { timeout: 4000 });
    }
    await pick(1);
    await pick(2);
    if (!trial) await shot('first-spread');
    // Choosing avocado a second time keeps the board unchanged.
    const before = await page.evaluate(() => window.copies);
    await tap(choice(2));
    await page.waitForTimeout(150);
    const retry = (await page.evaluate(() => window.copies)) - before;
    if (!baseline) assert.equal(retry, 0);
    assert.match(await panel.getByRole('status').textContent(), /Try again/);
    for (const i of [1, 1, 2, 1]) await pick(i);
    if (!trial) await shot('tomato');
    await pick(1);
    await pick(1);
    await pick(2);
    for (const i of [1, 2, 2, 1, 1]) await pick(i);
    const exposures = await page.evaluate(() => window.exposures);
    const spreads = exposures.filter((r) => r.parts.some((name) => /Bagel(Cheese|Avocado)/.test(name)));
    if (baseline && retry) spreads.splice(1, 1);
    assert.equal(spreads.length, 10);
    for (const r of spreads) {
      assert.equal(r.copies, 1);
      assert.ok(r.rooms >= 1);
      if (!baseline) assert.equal(r.others, 0);
    }
    console.log(
      JSON.stringify({ trial, retry, first: spreads[0], swaps: spreads.slice(1) }, (_, v) =>
        typeof v === 'number' ? +v.toFixed(2) : v,
      ),
    );
    // Cancel in the same task as the action, before its next scheduled exposure.
    const copies = await page.evaluate(() => {
      const dialog = document.querySelector('.bagel-counter[open]');
      dialog.querySelector('.bagel-choices button').click();
      dialog.close();
      return window.copies;
    });
    await page.setViewportSize({ width: 720, height: 340 });
    await page.waitForTimeout(170);
    assert.equal(await page.evaluate(() => window.copies), copies);
    await tap(button('Back to the glass booth (F)'));
    await panel.waitFor();
    await page.waitForFunction((n) => window.copies === n + 1, copies);
    assert.match(await panel.locator('canvas').getAttribute('aria-label'), /◆ 02/);
    if (!trial) await shot('reopened');
    await tap(button('Close'));
    await panel.waitFor({ state: 'hidden' });
    assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
      '["Boekarest"]',
      '["Rechtestraat"]',
    ]);
  });
