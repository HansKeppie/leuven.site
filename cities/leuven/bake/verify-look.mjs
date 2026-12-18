import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { deWerf } from '../../../shared/werf.ts';

const origin = process.argv[2] ?? 'http://localhost:8787';
const baseline = process.env.BASELINE === '1';
const wall = deWerf.point(1.54, 1.53);
await streetWalk('First look', async ({ page, shot, position }) => {
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', (socket) => socket.close());
  }
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('leuven.postcards', '["Rechtestraat"]');
  });
  await page.setViewportSize({ width: 375, height: 760 });
  for (const trial of ['clear', 'busy', 'touch']) {
    await page.goto(origin + '/?roam=' + [wall.x, wall.z, wall.yaw] + '&camera=first&pitch=0&light=day', {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForFunction(() => window.lb?.e?.streetFrame);
    await page.evaluate(
      ({ busy, wall, allow }) => {
        const e = window.lb.e,
          city = e.city,
          update = city.update,
          draw = e.post.render,
          street = e.streetFrame;
        let released = !busy,
          waiting = 0,
          built = 0,
          yaw,
          limit,
          calls = 0;
        window.samples = [];
        window.moves = [];
        // Let the landing tile through. Hold the remaining real worker
        // results until input, without delaying any other part of the game.
        city.update = function (cam, fr, focus, ms) {
          waiting = city.ready.length;
          const before = city.built;
          limit = !released && city.groundLoaded(wall.x, wall.z) && before >= allow ? 0 : ms;
          update.call(city, cam, fr, focus, limit);
          built = city.built - before;
        };
        addEventListener(
          'pointermove',
          (ev) => {
            if (ev.buttons) released = true;
            window.moves.push({ ts: ev.timeStamp, at: performance.now(), frame: window.samples.length });
          },
          true,
        );
        e.post.render = function (scene, cam, ...args) {
          yaw = cam.rotation.y;
          if (!window.werf) {
            window.werf = scene.getObjectByName('Werf_Room');
            if (window.werf) {
              const original = window.werf.onBeforeRender;
              window.werf.onBeforeRender = function (...a) {
                calls++;
                return original.apply(this, a);
              };
            }
          }
          draw.call(this, scene, cam, ...args);
        };
        e.streetFrame = function (...args) {
          const start = performance.now();
          calls = 0;
          street.apply(e, args);
          window.samples.push({ start, done: performance.now(), yaw, waiting, built, limit, calls });
        };
      },
      { busy: trial !== 'clear', wall, allow: process.env.STRESS === '1' ? 1 : 3 },
    );
    await page.waitForFunction(() => window.samples.length >= 150 && window.werf);
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    const ready = await page.evaluate(() => {
      const { city, r } = window.lb.e;
      return {
        road: r.properties.has(city.mats.farov),
        tiles: city.ready.length,
        room: r.properties.has(window.werf.material),
      };
    });
    console.log(trial, 'before input', ready);
    assert.ok(ready.room);
    if (!baseline) assert.ok(ready.road);
    if (trial !== 'clear') assert.ok(ready.tiles > 0);
    const here = await position();
    await page.keyboard.press('h');
    const touch = trial === 'touch';
    const cdp = await page.context().newCDPSession(page);
    if (touch) await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    const finger = (type, x) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ id: 1, x, y: 368 }] : [] });
    const move = (x) => (touch ? finger('touchMove', x) : page.mouse.move(x, 368));
    if (touch) await finger('touchStart', 78);
    else {
      await move(78);
      await page.waitForTimeout(380);
      await page.mouse.down();
    }
    await page.waitForTimeout(120);
    await move(285);
    await page.waitForTimeout(500);
    await shot(trial + '-pane');
    await move(78);
    if (touch) await finger('touchEnd');
    else await page.mouse.up();
    await page.waitForTimeout(500);
    await page.waitForFunction(() => window.lb.e.city.pending === 0);
    await shot(trial + '-wall');
    const result = await page.evaluate(() => {
      const frames = window.samples;
      const round = (value) => +value.toFixed(1);
      return window.moves.map(({ ts, at, frame }) => {
        const current = frames[frame];
        const interval = frames.slice(frame, frame + 15).map((s, i) => s.start - frames[i + frame - 1].start);
        return {
          wait: round(at - ts),
          submit: round(current.done - ts),
          work: round(current.done - current.start),
          longest: round(Math.max(...interval)),
          missed: interval.filter((ms) => ms > 25).length,
          queued: current.waiting,
          built: current.built,
          limit: current.limit,
          change: round((current.yaw - frames[frame - 1].yaw) * 1000),
          room: current.calls,
        };
      });
    });
    console.log(trial, JSON.stringify(result));
    assert.equal(result.length, touch ? 2 : 3);
    if (!touch) assert.equal(result[0].change, 0);
    for (const [i, frame] of result.slice(-2).entries()) {
      assert.equal(frame.change, i ? 828 : -828);
      assert.equal(frame.room > 0, i === 0);
      if (!baseline) {
        assert.equal(frame.limit, 0);
        assert.equal(frame.built, 0);
      }
    }
    assert.deepEqual(await position(), here);
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(() => window.samples.at(-1).calls > 0);
    await page.keyboard.up('ArrowRight');
    await page.keyboard.press('l');
    await page.waitForTimeout(600);
    await shot(trial + '-light');
    assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
      '["Boekarest"]',
      '["Rechtestraat"]',
    ]);
    await cdp.detach();
  }
});
