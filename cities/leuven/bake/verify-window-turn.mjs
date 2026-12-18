import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { deWerf } from '../../../shared/werf.ts';

const geometry = process.env.BUFFERS === '1';
const baseline = process.env.BASELINE === '1';
const origin = process.argv[2] ?? 'http://localhost:8787';
const rooms = [
  {
    names: ['Werf_Room', 'Werf_Led'],
    wall: deWerf.point(1.54, 1.53),
    face: deWerf.point(1.54, 0),
    pane: deWerf.point(3.21, 0),
  },
  {
    names: ['Pepas_Room', 'Pepas_Counter', 'Pepas_Neon', 'Pepas_Light'],
    wall: { x: -8.96, z: 298.74 },
    face: { x: -8.57, z: 297.14 },
    pane: { x: -6.32, z: 297.79 },
  },
];

await streetWalk('First window turn', async ({ page, aim, syncAim, position, shot }) => {
  await page.addInitScript((geometry) => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('lb.quality', '"mini"');
    const gl = WebGL2RenderingContext.prototype;
    // CPU submission cost only. Record the time between actual renders
    // separately so stalls in the driver are visible as well.
    window.stats = { shaders: 0, textures: 0, buffers: 0, ms: 0 };
    if (geometry) {
      // Track allocated WebGL vertex and index bytes across frames.
      // No synchronous queries or GPU readbacks during the turn.
      const size = new WeakMap(),
        bound = new Map();
      const bind = gl.bindBuffer,
        remove = gl.deleteBuffer,
        data = gl.bufferData;
      window.bytes = window.peak = 0;
      gl.bindBuffer = function (target, buffer) {
        bound.set(target, buffer);
        return bind.apply(this, arguments);
      };
      gl.deleteBuffer = function (buffer) {
        window.bytes -= size.get(buffer) ?? 0;
        size.delete(buffer);
        return remove.apply(this, arguments);
      };
      gl.bufferData = function (target, value, usage, start, length) {
        const buffer = bound.get(target);
        if (buffer && (target === this.ARRAY_BUFFER || target === this.ELEMENT_ARRAY_BUFFER)) {
          const n =
            typeof value === 'number'
              ? value
              : length
                ? length * value.BYTES_PER_ELEMENT
                : value.byteLength - (start ?? 0) * (value.BYTES_PER_ELEMENT ?? 1);
          window.bytes += n - (size.get(buffer) ?? 0);
          size.set(buffer, n);
          window.peak = Math.max(window.peak, window.bytes);
        }
        return data.apply(this, arguments);
      };
    }
    for (const name of [
      'compileShader',
      'texImage2D',
      'texSubImage2D',
      'texStorage2D',
      'generateMipmap',
      'bufferData',
      'bufferSubData',
    ]) {
      const previous = gl[name];
      gl[name] = function (...args) {
        const t = performance.now();
        const result = previous.apply(this, args);
        const stats = window.stats;
        if (name.startsWith('tex') && args.at(-1)?.src) {
          (stats.uploads ??= []).push(args.at(-1)?.src.split('/').pop());
        }
        if (name === 'compileShader') stats.shaders++;
        else if (name.startsWith('buffer')) stats.buffers += args[1]?.byteLength ?? args[2]?.byteLength ?? 0;
        else stats.textures++;
        stats.ms += performance.now() - t;
        return result;
      };
    }
  }, geometry);
  if (new URL(origin).protocol === 'https:') {
    await page.route('**/*', (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
      return route.continue();
    });
    await page.context().routeWebSocket('**/*', (socket) => socket.close());
  }
  await page.setViewportSize({ width: 375, height: 760 });
  const past = deWerf.point(1.54, 2.6);
  const approach = deWerf.point(1.54, 1.87);
  const touch = { ...rooms[0], wall: deWerf.point(1.54, 1.53) };
  const routes = geometry
    ? [{ ...rooms[0], wall: approach }, rooms[1], { ...rooms[0], wall: past, face: deWerf.point(1.54, 4) }, touch]
    : rooms;
  for (const { names, wall, face, pane } of routes) {
    const tag = wall === touch.wall ? 'Touch' : names[0].split('_')[0];
    const yaw = Math.atan2(wall.x - face.x, wall.z - face.z);
    await page.goto(origin + '/?roam=' + [wall.x, wall.z, yaw] + '&camera=first&pitch=0&light=day', {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForSelector('.street-head span:text("Free roam")');
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    await page.evaluate((names) => {
      const { post, r } = window.lb.e,
        draw = post.render;
      let meshes;
      let calls = 0;
      window.samples = [];
      window.readiness = () => meshes?.map((m) => r.properties.has(m.material));
      post.render = function (scene, cam, ...args) {
        window.cam = cam;
        if (!meshes && scene.getObjectByName(names[0])) {
          meshes = names.map((n) => scene.getObjectByName(n));
          for (const mesh of meshes) {
            const render = mesh.onBeforeRender;
            mesh.onBeforeRender = function (...a) {
              calls++;
              return render.apply(this, a);
            };
          }
        }
        calls = 0;
        const begin = performance.now();
        const result = draw.call(this, scene, cam, ...args);
        if (meshes) {
          window.samples.push({
            ...window.stats,
            peak: window.peak,
            begin,
            done: performance.now(),
            calls,
            yaw: cam.rotation.y,
          });
          window.stats = { shaders: 0, textures: 0, buffers: 0, ms: 0 };
        }
        return result;
      };
    }, names);
    await page.waitForFunction(() => window.samples.length > 120 && window.lb.e.city.pending === 0);
    await page.keyboard.press('h');
    await syncAim();
    const ready = await page.evaluate(() => window.readiness());
    console.log(tag, await position(), 'ready', ready);
    assert.equal(await page.evaluate(() => window.lb.e.tier), 'mini');
    if (!baseline && wall !== past) assert.ok(ready.every(Boolean));
    if (wall === past) assert.ok(ready.every((v) => !v));
    if (geometry) {
      const samples = await page.evaluate(() => window.samples);
      // Exclude the very first street render and report the warm-up with
      // the pier still covering the room separately from the reveal.
      const intervals = samples.slice(2).map((f, i) => f.begin - samples[i + 1].begin);
      console.log(
        tag,
        wall === past ? 'facing out' : 'load',
        JSON.stringify({
          peakKiB: Math.round(samples.at(-1).peak / 1024),
          worst: +Math.max(...intervals).toFixed(1),
          draws: Math.max(...samples.map((f) => f.calls)),
        }),
      );
    }
    async function summary(label, target) {
      await page.evaluate(() => {
        window.samples = [];
      });
      await page.waitForFunction(() => window.samples.length >= 6);
      if (label === 'cursor') await page.mouse.move(78, 368);
      if (label === 'approach') {
        await page.keyboard.down('w');
        try {
          await page.waitForFunction(
            ([x, z]) => Math.hypot(window.lb.U.uTorch.value.x - x, window.lb.U.uTorch.value.z - z) > 0.29,
            [wall.x, wall.z],
            { timeout: 1800 },
          );
        } finally {
          await page.keyboard.up('w');
        }
      }
      if (target && tag === 'Touch') {
        const cdp = await page.context().newCDPSession(page);
        await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
        for (const [type, x] of [
          ['touchStart', 80],
          ['touchMove', 287],
          ['touchEnd', 0],
        ]) {
          await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: 367 }] : [] });
        }
        await cdp.detach();
      } else if (target) await aim(target);
      await page.evaluate(
        () =>
          new Promise((resolve) => {
            let i = 0;
            function tick() {
              if (++i === 47) resolve();
              else requestAnimationFrame(tick);
            }
            requestAnimationFrame(tick);
          }),
      );
      const frames = await page.evaluate(() => window.samples);
      const images = frames.flatMap((f) => f.uploads ?? []);
      const first = frames.findIndex((f) => f.calls > 0);
      const turn = frames.findIndex((f) => Math.abs(f.yaw - frames[0].yaw) > 0.005);
      const intervals = frames.slice(1).map((f, i) => f.begin - frames[i].begin);
      const sum = (key) => frames.reduce((n, f) => n + f[key], 0);
      const data = {
        draws: Math.max(...frames.map((f) => f.calls)),
        shaders: sum('shaders'),
        textures: sum('textures'),
        images,
        kb: Math.round(sum('buffers') / 1024),
        peakKiB: geometry ? Math.round(frames.at(-1).peak / 1024) : undefined,
        burstKiB: geometry ? Math.round(Math.max(...frames.map((f) => f.buffers)) / 1024) : undefined,
        submit: +sum('ms').toFixed(2),
        worst: +Math.max(...intervals).toFixed(1),
        visible: first >= 0 && turn > 0 ? +(frames[first].done - frames[turn].begin).toFixed(2) : null,
      };
      console.log(tag, label, JSON.stringify(data));
      await shot(tag + '-' + label);
      if (target) {
        if (geometry && !baseline && tag === 'Werf' && label === 'first') assert.ok(data.burstKiB < 7500);
        assert.ok(first > 0);
        assert.equal(frames[first].calls, names.length);
        assert.equal(frames.at(-1).calls, names.length);
        if (!baseline)
          assert.ok(!images.some((name) => name === 'werf-floor.png' || name === 'market-interiors.webp'));
        assert.equal(first, turn);
      } else assert.equal(data.draws, 0);
    }
    if (wall === past) {
      await page.keyboard.down('d');
      try {
        await summary('past');
      } finally {
        await page.keyboard.up('d');
      }
      const to = await position();
      assert.ok(Math.hypot(wall.x - to.x, wall.z - to.z) > 1.3);
      continue;
    }
    if (wall === approach) {
      // Moving the mouse over the canvas can itself delay the first
      // requestAnimationFrame in headless Chrome, even with no drag.
      await summary('cursor');
      await summary('approach');
      console.log(tag, 'after walking', await position());
    }
    await summary('wall');
    await summary('first', pane);
    if (tag === 'Touch') continue;
    await aim(face);
    await summary('second-wall');
    await summary('repeat', pane);
    assert.equal(await page.evaluate(() => localStorage['leuven.stamps']), '["Boekarest"]');
  }
});
