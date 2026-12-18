import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { deWerf } from '../../../shared/werf.ts';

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
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('lb.quality', '"mini"');
    const gl = WebGL2RenderingContext.prototype;
    // CPU submission cost only. Record the time between actual renders
    // separately so stalls in the driver are visible as well.
    window.stats = { shaders: 0, textures: 0, buffers: 0, ms: 0 };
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
  await page.setViewportSize({ width: 375, height: 760 });
  for (const { names, wall, face, pane } of rooms) {
    const tag = names[0].split('_')[0];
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
          window.samples.push({ ...window.stats, begin, done: performance.now(), calls, yaw: cam.rotation.y });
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
    if (!baseline) assert.ok(ready.every(Boolean));
    async function summary(label, target) {
      await page.evaluate(() => {
        window.samples = [];
      });
      await page.waitForFunction(() => window.samples.length >= 6);
      if (target) await aim(target);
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
        submit: +sum('ms').toFixed(2),
        worst: +Math.max(...intervals).toFixed(1),
        visible: first >= 0 && turn > 0 ? +(frames[first].done - frames[turn].begin).toFixed(2) : null,
      };
      console.log(tag, label, JSON.stringify(data));
      await shot(tag + '-' + label);
      if (target) {
        assert.ok(first > 0);
        assert.equal(frames[first].calls, names.length);
        assert.equal(frames.at(-1).calls, names.length);
        if (!baseline)
          assert.ok(!images.some((name) => name === 'werf-floor.png' || name === 'market-interiors.webp'));
        assert.equal(first, turn);
      } else assert.equal(data.draws, 0);
    }
    await summary('wall');
    await summary('first', pane);
    await aim(face);
    await summary('second-wall');
    await summary('repeat', pane);
    assert.equal(await page.evaluate(() => localStorage['leuven.stamps']), '["Boekarest"]');
  }
});
