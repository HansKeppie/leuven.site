import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { musselRoom, valckPlan } from '../../../shared/valck.ts';

const origin = process.argv[2] ?? 'http://127.0.0.1:8787';
await streetWalk('First lift', async ({ page, shot }) => {
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', (route) => {
      const r = route.request(),
        url = new URL(r.url());
      if (r.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', (socket) => socket.close());
  }
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.language.v1', 'en');
    localStorage.setItem('lb.quality', '"mini"');
  });
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await page.setViewportSize({ width: 320, height: 640 });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const touch = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
  async function tap(b) {
    await b.waitFor({ timeout: 8000 });
    const box = await b.boundingBox();
    assert.ok(box);
    await touch('touchStart', { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 2 });
    await touch('touchEnd');
  }
  async function move(forward, goal) {
    const box = await page.locator('.street-pad').boundingBox();
    const finger = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 };
    await touch('touchStart', finger);
    await touch('touchMove', { ...finger, y: finger.y + (forward ? -32 : 32) });
    try {
      await goal.waitFor({ timeout: 6000 });
    } finally {
      await touch('touchEnd');
    }
  }
  const { x, z, yaw } = musselRoom.at(0.08, valckPlan.tables[3], -Math.atan(valckPlan.skew));
  const order = button('Take the order (F)'),
    bar = button('Pick up the pot (F)'),
    serve = button('Serve this table (F)'),
    lift = button('Lift the lid (F)');
  const action = page.locator('.mussel-ticket[open] > button:enabled');
  await page.goto(origin + '/?roam=' + [x, z, yaw].join(',') + '&camera=first&pitch=-0.26&light=day&torch=off');
  await order.waitFor({ timeout: 18000 });
  if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
  await page.evaluate(() => {
    const { e } = window.lb,
      render = e.post.render,
      gl = e.r.getContext();
    const copy = CanvasRenderingContext2D.prototype.drawImage;
    let start,
      count = 0,
      scene,
      stats,
      previousFrame = performance.now();
    const frame = () => {
      // Measure actual animation intervals independently from tap latency.
      const t = performance.now();
      if (stats && !stats.done) stats.intervals.push(t - previousFrame);
      previousFrame = t;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    document.addEventListener(
      'pointerdown',
      (event) => {
        if (!event.target.closest('button')?.textContent.includes('Lift the lid')) return;
        const t = performance.now();
        stats = {
          start: t,
          copies: 0,
          links: 0,
          linkMs: 0,
          render: 0,
          copy: 0,
          intervals: [],
          positions: 0,
          build: 0,
          done: false,
        };
        window.result = stats;
        // A position attribute is a proxy for a geometry allocation.
        // Count only the interval from the first attribute to the pot update.
        const pot = scene.getObjectByName('De Valck · Mosselen');
        if (!pot.getObjectByName('De Valck · Open shells')) {
          const proto = pot.getObjectByName('De Valck · Lid').geometry.constructor.prototype;
          const set = proto.setAttribute,
            add = pot.add;
          proto.setAttribute = function (name) {
            if (name === 'position') {
              if (!count) start = performance.now();
              count++;
            }
            return set.apply(this, arguments);
          };
          pot.add = function () {
            const r = add.apply(this, arguments);
            if (this.getObjectByName('De Valck · Open shells')) {
              stats.build = performance.now() - start;
              stats.positions = count;
              proto.setAttribute = set;
              pot.add = add;
            }
            return r;
          };
        }
      },
      true,
    );
    const link = gl.linkProgram;
    gl.linkProgram = function () {
      if (!stats || stats.done) return link.apply(this, arguments);
      stats.links++;
      const t = performance.now();
      const ret = link.apply(this, arguments);
      stats.linkMs += performance.now() - t;
      return ret;
    };
    e.post.render = function (s, c) {
      scene = s;
      window.meal = s;
      if (c.far !== 5.2 || !stats || stats.done) return render.apply(this, arguments);
      const t = performance.now();
      const ret = render.apply(this, arguments);
      stats.render += performance.now() - t;
      return ret;
    };
    CanvasRenderingContext2D.prototype.drawImage = function () {
      const t = performance.now();
      const ret = copy.apply(this, arguments);
      if (stats && !stats.done && this.canvas.closest('.mussel-ticket')) {
        const now = performance.now();
        if (stats.copies++ === 0) stats.first = now - stats.start;
        stats.copy += now - t;
        const lid = scene.getObjectByName('De Valck · Lid');
        if (lid.rotation.z === Math.PI && !scene.getObjectByName('De Valck · Steam').visible) {
          const g = scene.getObjectByName('De Valck · Open shells').geometry;
          stats.bytes = Object.values(g.attributes).reduce((n, a) => n + a.array.byteLength, g.index.array.byteLength);
          stats.id = g.id;
          stats.done = true;
        }
      }
      return ret;
    };
  });
  await page.waitForFunction(() => window.meal && window.lb.e.city.pending === 0);
  assert.ok(await page.evaluate(() => !window.meal.getObjectByName('De Valck · Open shells')));
  let previous;
  for (let trial = 0; trial < (process.argv.includes('--repeat') ? 2 : 1); trial++) {
    await tap(order);
    await tap(action);
    await move(true, bar);
    await tap(bar);
    await tap(action);
    await move(false, serve);
    await tap(serve);
    await tap(action);
    await tap(lift);
    await page.waitForFunction((n) => window.result?.done && window.result.start !== n, previous?.start, {
      timeout: 7500,
    });
    const record = await page.evaluate(() => window.result);
    assert.ok(record.copies > 8);
    if (previous) {
      assert.equal(record.id, previous.id);
      assert.equal(record.positions, 0);
    } else assert.ok(record.positions > 0);
    previous = record;
    const { intervals, ...rest } = record;
    console.log(
      JSON.stringify({ trial, ...rest, slow: intervals.sort((a, b) => b - a).slice(0, 5) }, (_, v) =>
        typeof v === 'number' ? Math.round(100 * v) / 100 : v,
      ),
    );
    if (process.argv.includes('--compact')) assert.ok(record.positions < 64);
    if (!trial) await shot('dish');
    await tap(action);
    await order.waitFor();
  }
});
