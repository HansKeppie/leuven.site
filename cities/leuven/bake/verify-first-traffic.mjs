import { streetWalk } from './streetWalk.mjs';
import { watchFirstDraw } from './firstDraw.mjs';
import assert from 'node:assert/strict';
const origin = process.argv[2] ?? 'http://localhost:8787';
const local = new URL(origin).protocol !== 'https:';
const slow = process.argv.includes('--slow');
const reuse = process.argv.includes('--reuse');
const bounded = process.argv.includes('--bounds');
const preparedOnly = process.argv.includes('--prepared');
const count = local ? Number(process.env.TRIALS ?? 10) : 1;
assert.ok(Number.isInteger(count) && count > 0);
const sample = [];
for (let i = 0; i < count; i++) {
  await streetWalk('First traffic', async ({ page, shot, position }) => {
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
    // Simulate an overloaded map-to-street transition without altering
    // routes, spawn rules or materials. Let asset callbacks finish before
    // the first frame and use the engine's own 100 ms limit on slow ticks.
    if (slow)
      await page.addInitScript(() => {
        let real;
        Object.defineProperty(window, 'lb', {
          configurable: true,
          get() {
            return real;
          },
          set(lb) {
            real = lb;
            if (!lb?.e) return;
            const engine = lb.e,
              run = engine.frame;
            let last = 0;
            engine.frame = function (dt, now) {
              if (!this.streetFrame || window.cars?.length >= 16) return run.apply(this, arguments);
              if (!window.trafficArmed || now - last < 100) return;
              last = now;
              return run.call(this, 0.1, now);
            };
          },
        });
      });
    await page.goto(origin + '/?roam=1005,-132,0.44192&camera=first&pitch=-0.16&light=dusk&torch=off', {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForFunction(() => window.lb?.e?.streetFrame);
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    if (slow) await page.waitForTimeout(2100);
    await watchFirstDraw(page, 'Tyre spray');
    await page.evaluate(() => {
      const e = window.lb.e,
        r = e.r,
        direct = r.renderBufferDirect,
        run = e.streetFrame,
        draw = e.post.render;
      let frame,
        vehicle = false;
      const gl = r.getContext();
      for (const key of ['linkProgram', 'getUniformLocation']) {
        const original = gl[key];
        gl[key] = function () {
          if (vehicle) frame[key]++;
          return original.apply(this, arguments);
        };
      }
      // Only count the main pass. Shadow casters can be outside the camera.
      const traffic = new WeakSet();
      const prepare = r.compileAsync;
      r.compileAsync = function (batch) {
        if (frame && batch.children.length === 1 && traffic.has(batch.children[0]))
          frame.part = batch.children[0].name || 'glass';
        return prepare.apply(this, arguments);
      };
      const known = new WeakSet();
      const shells = new WeakSet();
      r.renderBufferDirect = function (camera, scene, g, m, o) {
        if (frame && o.isSkinnedMesh && !m.isMeshDepthMaterial) frame.people++;
        if (!frame || !traffic.has(o) || m.isMeshDepthMaterial) return direct.apply(this, arguments);
        const start = performance.now();
        vehicle = true;
        const result = direct.apply(this, arguments);
        vehicle = false;
        const ms = performance.now() - start;
        frame.draws++;
        frame.draw += ms;
        if (ms > 0.37) frame.slow.push([o.name || o.parent?.name, m.type, +ms.toFixed(1)]);
        return result;
      };
      e.post.render = function (scene) {
        if (frame) {
          frame.work = performance.now() - frame.start;
          const cars = scene.children.filter((c) => c.name === 'driving');
          frame.count = cars.length;
          if (frame.index === 15)
            frame.lanes = cars.map((car) => [
              car.userData.trafficId,
              car.children[0].name,
              +car.position.x.toFixed(2),
              +car.position.z.toFixed(2),
            ]);
          // Driver meshes attach between the route refresh and the next frame.
          // Inspect the bounds before the main camera can compute missing ones.
          if (frame.index === 16) {
            for (const car of cars) {
              const driver = car.getObjectByName('Motorist');
              if (!driver?.children.length) continue;
              frame.drivers++;
              driver.traverseVisible((part) => {
                if (part.isSkinnedMesh && !part.boundingSphere) frame.unbounded++;
              });
            }
          }
          for (const car of cars)
            if (!known.has(car)) {
              known.add(car);
              const shell = car.children[0].geometry;
              if (shells.has(shell)) frame.reused++;
              else shells.add(shell);
              car.traverse((o) => {
                if (o.isMesh) traffic.add(o);
              });
              frame.arrivals++;
            }
        }
        return draw.apply(this, arguments);
      };
      window.cars = [];
      window.trafficArmed = true;
      e.streetFrame = function () {
        frame = {
          index: window.cars.length,
          start: performance.now(),
          draws: 0,
          drivers: 0,
          people: 0,
          unbounded: 0,
          draw: 0,
          linkProgram: 0,
          getUniformLocation: 0,
          arrivals: 0,
          reused: 0,
          slow: [],
        };
        run.apply(this, arguments);
        const f = window.trace.at(-1);
        frame.total = f.work;
        frame.programs = f.programs;
        frame.queries = f.getUniformLocation;
        frame.tick = f.tick;
        window.cars.push(frame);
        frame = undefined;
      };
    });
    await page.waitForFunction(() => window.cars.length > 132 && window.cars.slice(0, -1).some((f) => f.draws > 0));
    const frames = await page.evaluate(() => window.cars);
    const first = frames.findIndex((f) => f.draws > 0);
    const prepared = frames.filter((f) => f.part);
    const here = await position();
    assert.ok(Math.hypot(here.x - 1005, here.z + 132) < 0.3);
    const lost = (f, next) => Math.max(0, Math.round((next.tick - f.tick) * 0.06) - 1);
    const f = frames[first],
      next = frames[first + 1];
    const recent = frames.slice(Math.max(first - 30, 0), first + 1);
    const result = {
      i,
      at: first,
      cars: f.count,
      arrivals: f.arrivals,
      reused: f.reused,
      carLinks: f.linkProgram,
      carLookups: f.getUniformLocation,
      firstFrame: frames[0].total,
      firstCrowd: frames[1].total,
      afterArrival: next.total,
      people: next.people,
      drivers: frames[16].drivers,
      unbounded: frames[16].unbounded,
      work: f.total,
      beforeDraw: f.work,
      draw: f.draw,
      draws: f.draws,
      links: f.programs.length,
      uniforms: f.queries,
      interval: next.start - f.start,
      skips: lost(f, next),
      preparation: Math.max(0, ...prepared.map((f) => f.total)),
      prepSkips: prepared.reduce((n, f) => n + lost(f, frames[f.index + 1]), 0),
      max: Math.max(...recent.map((f) => f.total)),
    };
    console.log(JSON.stringify(result, (_, v) => (typeof v === 'number' ? +v.toFixed(2) : v)));
    if (!i) {
      console.log(
        'arrivals',
        frames.filter((f) => f.arrivals).map((f) => [f.index, f.count, f.arrivals]),
      );
      console.log(
        'preparation',
        prepared.map((f) => [f.index, f.part, f.total, f.programs.length]),
      );
      console.log('draw', f);
      // The diagnostic also runs on older builds. Leave timings informational.
      assert.ok(f.draws > 0 && f.count > 0);
      await shot('vehicles');
    }
    if (slow) assert.ok(first < 24, 'Expected vehicles during initial loading');
    if (slow) console.log('Lanes', JSON.stringify(frames[15].lanes));
    if (reuse) {
      assert.ok(slow, 'Use --slow with --reuse');
      assert.equal(first, 15);
      assert.equal(f.count, 9);
      assert.equal(f.arrivals, 5);
      assert.equal(f.reused, f.arrivals, 'Rebuilt a vehicle shell between traffic updates');
      assert.equal(new Set(f.lanes.map(([id]) => id)).size, f.count);
    }
    if (bounded) {
      assert.ok(reuse, 'Use --slow --reuse with --bounds');
      assert.equal(next.drivers, f.count);
      assert.equal(next.unbounded, 0);
      assert.ok(next.people > 0);
    }
    if (preparedOnly) {
      assert.equal(f.linkProgram, 0);
      assert.equal(f.getUniformLocation, 0);
    }
    sample.push(result);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !window.lb.e.streetFrame);
    assert.equal(await page.evaluate(() => window.disposed), 1);
    assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
      '["Boekarest"]',
      '["Rechtestraat"]',
    ]);
  });
}
for (const key of [
  'firstFrame',
  'firstCrowd',
  'afterArrival',
  'carLinks',
  'carLookups',
  'work',
  'beforeDraw',
  'draw',
  'links',
  'uniforms',
  'interval',
  'max',
  'preparation',
]) {
  const values = sample.map((row) => row[key]).sort((a, b) => a - b);
  console.log(
    key,
    'median',
    ((values[Math.floor((values.length - 1) / 2)] + values[Math.floor(values.length / 2)]) / 2).toFixed(2),
    'p95',
    values[Math.ceil(0.95 * count) - 1].toFixed(2),
  );
}
console.log(
  'missed',
  sample.reduce((n, r) => n + r.skips, 0),
  'on preparation',
  sample.reduce((n, r) => n + r.prepSkips, 0),
);

// Leave during the approach, before the first vehicle reaches this
// narrow view. Use the same renderer for the return from the map.
if (local && !slow)
  await streetWalk('Early station exit', async ({ page, position }) => {
    await page.setViewportSize({ width: 375, height: 760 });
    await page.addInitScript(() => {
      localStorage.setItem('leuven.multiplayer', 'off');
      localStorage.setItem('lb.quality', '"mini"');
      localStorage.setItem('leuven.return.v1', JSON.stringify({ x: 1005, z: -132, yaw: 0.44192 }));
      // Hold just the first decoded route list. Counting frames alone
      // races a fast download or an expensive first street render.
      const fetch = window.fetch;
      window.fetch = async (...args) => {
        const response = await fetch.apply(window, args);
        if (!window.waitingRoutes && new URL(response.url).pathname === '/game/streets.json') {
          const read = response.json.bind(response);
          response.json = async () => {
            const streets = await read();
            await new Promise((resume) => {
              window.waitingRoutes = { resume, signal: args[1].signal };
            });
            return streets;
          };
        }
        return response;
      };
    });
    await page.goto(origin + '/?roam=1005,-132,0.44192&camera=first&pitch=-0.16&light=dusk&torch=off', {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForFunction(() => window.lb?.e?.streetFrame);
    await page.evaluate(() => {
      const e = window.lb.e,
        r = e.r,
        direct = r.renderBufferDirect,
        draw = e.post.render;
      window.draws = window.frames = 0;
      e.post.render = function () {
        window.frames++;
        return draw.apply(this, arguments);
      };
      r.renderBufferDirect = function (camera, scene, g, m, o) {
        if (!m.isMeshDepthMaterial && o.name === 'Front left' && o.parent?.name === 'driving') window.draws++;
        return direct.apply(this, arguments);
      };
    });
    await page.waitForFunction(() => window.frames >= 24 && !!window.waitingRoutes);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !window.lb.e.streetFrame);
    assert.equal(await page.evaluate(() => window.draws), 0);
    const cancelled = await page.evaluate(() => {
      const { resume, signal } = window.waitingRoutes;
      resume();
      return signal.aborted;
    });
    assert.ok(cancelled, 'Leaving the street should cancel the pending route index');
    await page.locator('.resume-walk').click({ timeout: 5000 });
    await page.waitForFunction(() => window.lb.e.streetFrame && window.draws > 0, null, { timeout: 16000 });
    const here = await position();
    assert.ok(Math.hypot(here.x - 1005, here.z + 132) < 0.3, JSON.stringify(here));
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !window.lb.e.streetFrame);
    console.log('Resumed at station and saw traffic after early exit');
  });
