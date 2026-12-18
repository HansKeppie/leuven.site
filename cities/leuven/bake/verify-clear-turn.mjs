import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { deWerf } from '../../../shared/werf.ts';

const origin = process.argv[2] ?? 'http://localhost:8787';
const local = new URL(origin).protocol !== 'https:';
const count = local ? Number(process.env.TRIALS ?? 10) : 1;
assert.ok(Number.isInteger(count) && count > 0);
const wall = deWerf.point(1.54, 1.53);
const records = [];

// The same pier, 207 px drag and field of view as verify-look. Keep
// a distinct browser clock, WebGL context and storage for every start.
async function session(i, pane) {
  const turn = pane ? 'out' : 'in';
  await streetWalk('Clear turn', async ({ page, shot, position }) => {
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
    const angle = wall.yaw - (pane ? 0.828 : 0);
    await page.goto(origin + '/?roam=' + [wall.x, wall.z, angle] + '&camera=first&pitch=0&light=day', {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForFunction(() => window.lb?.e?.streetFrame);
    await page.evaluate(
      (other) => {
        const e = window.lb.e,
          r = e.r,
          run = e.streetFrame,
          post = e.post.render,
          direct = r.renderBufferDirect;
        const gl = r.getContext();
        const frames = (window.framesSeen = []),
          events = (window.eventsSeen = []);
        const seen = new WeakSet();
        let f;
        // Changing bearing also asks for new distant tiles. Queue the other
        // direction once without drawing it, then measure only after both
        // queues drain. No cloned cameras or extra city updates in the trace.
        const city = e.city,
          update = city.update;
        const names = new Map(Object.entries(city.mats).map(([name, material]) => [material, name]));
        city.update = function (cam, fr, focus, ms) {
          if (frames.length > 45 && window.room) {
            const next = cam.clone(false);
            next.rotation.y = other;
            next.updateMatrixWorld();
            update.call(
              city,
              next,
              fr.clone().setFromProjectionMatrix(next.projectionMatrix.clone().multiply(next.matrixWorldInverse)),
              focus,
              0,
            );
            city.update = update;
            window.preloaded = true;
          }
          return update.call(city, cam, fr, focus, ms);
        };
        // Observe calls without forcing a GPU readback or a compile status check.
        for (const key of [
          'compileShader',
          'getUniformLocation',
          'getAttribLocation',
          'bufferData',
          'createVertexArray',
        ]) {
          const original = gl[key];
          gl[key] = function () {
            if (f) {
              if (key === 'bufferData') f.bytes += arguments[1]?.byteLength ?? 0;
              else f[key]++;
            }
            return original.apply(this, arguments);
          };
        }
        r.renderBufferDirect = function (camera, scene, geometry, material, object) {
          if (f && camera === window.streetCamera) {
            if (object.name === 'Werf_Room') f.room++;
            if (object.name === 'Werf_Letters') f.sign++;
            if (!seen.has(object)) {
              seen.add(object);
              const first = performance.now(),
                shaders = f.compileShader,
                uniform = f.getUniformLocation;
              if (!f.fresh) f.first = first - f.start;
              const result = direct.apply(this, arguments);
              const cost = performance.now() - first;
              f.fresh++;
              if (cost > 1 || shaders !== f.compileShader || uniform !== f.getUniformLocation) {
                const name =
                  names.get(material) || object.name || object.parent?.name || material.name || material.type;
                f.setup.push([name, first - f.start, cost, f.compileShader - shaders, f.getUniformLocation - uniform]);
              }
              if (cost > f.slowest) {
                f.slowest = cost;
                f.mesh = names.get(material) || object.name || object.parent?.name || material.name || material.type;
              }
              return result;
            }
          }
          return direct.apply(this, arguments);
        };
        e.post.render = function (scene, camera) {
          if (f) {
            window.streetCamera = camera;
            f.yaw = camera.rotation.y;
            f.draw = performance.now();
            if (!window.room) {
              window.room = scene.getObjectByName('Werf_Room');
              window.sign = scene.getObjectByName('Werf_Letters');
            }
          }
          return post.apply(this, arguments);
        };
        e.streetFrame = function () {
          f = {
            start: performance.now(),
            tick: document.timeline.currentTime,
            pending: city.pending + city.inflight + city.queue.length,
            built: city.built,
            room: 0,
            sign: 0,
            bytes: 0,
            fresh: 0,
            first: 0,
            slowest: 0,
            setup: [],
            compileShader: 0,
            createVertexArray: 0,
            getUniformLocation: 0,
            getAttribLocation: 0,
          };
          run.apply(this, arguments);
          f.done = performance.now();
          frames.push(f);
          f = undefined;
        };
        addEventListener(
          'pointermove',
          (ev) => events.push({ buttons: ev.buttons, frame: frames.length, ts: ev.timeStamp, at: performance.now() }),
          true,
        );
      },
      pane ? wall.yaw : wall.yaw - 0.828,
    );
    await page.waitForFunction(
      () =>
        window.preloaded &&
        window.room &&
        window.sign &&
        window.framesSeen.length >= 150 &&
        window.framesSeen.slice(-20).every((s) => !s.pending),
    );
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    const here = await position();
    await page.keyboard.press('h');
    const start = pane ? 285 : 78,
      end = 363 - start;
    const move = async (x) => {
      await page.mouse.move(x, 368);
      await page.waitForTimeout(360);
    };
    await move(start);
    await page.mouse.down();
    await page.waitForTimeout(420);
    await move(end);
    await move(start);
    await page.mouse.up();
    const result = await page.evaluate(() => {
      const frames = window.framesSeen;
      return window.eventsSeen.map(({ buttons, frame, at, ts }) => ({
        buttons,
        delay: at - ts,
        frames: frames.slice(frame - 1, frame + 15),
      }));
    });
    assert.deepEqual(
      result.map((t) => t.buttons),
      [0, 1, 1],
    );
    for (const [k, { frames, delay }] of result.entries()) {
      assert.equal(frames.length, 16);
      const f = frames[1];
      assert.ok(
        frames.every((s) => !s.pending && s.built === f.built),
        JSON.stringify(frames.map((s) => [s.pending, s.built])),
      );
      const delta = Math.round(1000 * (f.yaw - frames[0].yaw));
      assert.equal(delta, [0, pane ? 828 : -828, pane ? -828 : 828][k]);
      assert.equal(f.room > 0, k === 1 ? !pane : pane);
      assert.equal(f.sign, 1);
      const ms = frames.slice(1).map((s, i) => s.start - frames[i].start);
      const tick = frames.slice(1).map((s, i) => s.tick - frames[i].tick);
      const slow = ms.indexOf(Math.max(...ms));
      const before = frames[slow],
        after = frames[slow + 1];
      const row = {
        trial: i,
        turn,
        move: ['cursor', 'drag', 'return'][k],
        delay,
        delta,
        room: f.room,
        sign: f.sign,
        work: f.done - f.start,
        draw: f.done - f.draw,
        first: f.first,
        fresh: f.fresh,
        mesh: f.mesh,
        setup: f.setup,
        slowest: f.slowest,
        shaders: f.compileShader,
        uniforms: f.getUniformLocation,
        attributes: f.getAttribLocation,
        arrays: f.createVertexArray,
        kib: f.bytes / 1024,
        longest: ms[slow],
        index: slow,
        tick: tick[slow],
        before: before.done - before.start,
        gap: after.start - before.done,
        skipped: tick.reduce((n, t) => n + Math.max(0, Math.round(t / (1000 / 60)) - 1), 0),
      };
      console.log(JSON.stringify(row, (_, v) => (typeof v === 'number' ? +v.toFixed(2) : v)));
      records.push({ ...row, intervals: ms });
    }
    assert.deepEqual(await position(), here);
    assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
      '["Boekarest"]',
      '["Rechtestraat"]',
    ]);
    if (!i) await shot(turn + '-start');
  });
}
for (let i = 0; i < count; i++) {
  await session(i, !!(i % 2));
  await session(i, !(i % 2));
}
const p95 = (values) => +values.sort((a, b) => a - b)[Math.ceil(0.95 * values.length) - 1].toFixed(2);
for (const turn of ['in', 'out'])
  for (const move of ['cursor', 'drag', 'return']) {
    const rows = records.filter((r) => r.turn === turn && r.move === move);
    console.log(
      turn,
      move,
      JSON.stringify({
        trials: rows.length,
        p95: p95(rows.flatMap((r) => r.intervals)),
        p95Worst: p95(rows.map((r) => r.longest)),
        p95Work: p95(rows.map((r) => r.work)),
        skipped: rows.reduce((n, r) => n + r.skipped, 0),
      }),
    );
  }
