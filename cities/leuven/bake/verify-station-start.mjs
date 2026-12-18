// Trace the first ten real street draws. Driver calls and submissions
// overlap, so their times must not be added to the frame duration.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
const origin = process.argv[2] ?? 'http://127.0.0.1:8787';
const local = new URL(origin).protocol !== 'https:';
const count = local ? Number(process.env.TRIALS ?? 1) : 1;
assert.ok(Number.isInteger(count) && count > 0);
const out = process.argv[3] ?? 'shots/station-start';
await mkdir(out, { recursive: true });
const results = [];
for (let run = 0; run < count; run++)
  for (const width of [375, 1440]) {
    await streetWalk('First station view', async ({ page, shot }) => {
      if (!local) {
        await page.route('**/*', (route) => {
          const req = route.request(),
            url = new URL(req.url());
          if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
          return route.continue();
        });
        await page.context().routeWebSocket('**/*', (socket) => socket.close());
      }
      await page.setViewportSize({ width, height: width === 375 ? 760 : 900 });
      await page.addInitScript(() => {
        localStorage.setItem('leuven.multiplayer', 'off');
        localStorage.setItem('lb.quality', '"mini"');
        localStorage.setItem('leuven.stamps', '["Boekarest"]');
        localStorage.setItem('leuven.postcards', '["Rechtestraat"]');
        const samples = (window.samples = []);
        let f, active, real, prev;
        const now = () => performance.now();
        window.readyTime = 0;
        window.inputTime = 0;
        window.viewTime = 0;
        window.firstComplete = 0;
        window.addEventListener(
          'keydown',
          (e) => {
            if (e.code === 'KeyW') {
              window.inputTime = now();
              window.eventTime = e.timeStamp;
            }
          },
          { capture: true },
        );
        function names(o) {
          const labels = [];
          for (; o; o = o.parent) if (o.name) labels.push(o.name);
          return labels.join('/');
        }
        // Attach at engine publication to catch the first street frame.
        Object.defineProperty(window, 'lb', {
          configurable: true,
          get() {
            return real;
          },
          set(lb) {
            real = lb;
            if (!lb?.e) return;
            const { e, U } = lb,
              r = e.r,
              gl = r.getContext();
            const render = e.post.render,
              direct = r.renderBufferDirect,
              update = e.city.update,
              loop = e.frame;
            const cityMaterials = new Map(Object.entries(e.city.mats).map(([k, v]) => [v, k]));
            // Tile buffers discard CPU arrays on upload. Tag the arrays
            // before that, including tiles which share one set of blocks.
            const packed = new WeakMap();
            function register(o) {
              const material = cityMaterials.get(o.material);
              if (!material || !o.geometry) return;
              const building = material === 'bld' || material === 'bldFar';
              for (const attribute of [o.geometry.index, ...Object.values(o.geometry.attributes)]) {
                if (attribute?.array) packed.set(attribute.array, building ? 'buildingBytes' : 'terrainBytes');
              }
            }
            e.city.group.children.forEach(register);
            e.city.group.addEventListener('childadded', ({ child }) => register(child));
            // Distinguish the driver inside a bus from people outside it.
            const inventory = new WeakMap();
            const category = (o, m) => {
              if (cityMaterials.has(m)) return 'tiles';
              for (let node = o; node; node = node.parent) {
                if (node.name.startsWith('Bus ')) return 'bus';
                if (node.name === 'walking' || node.name === 'cycling') return node.name;
                if (node.name === 'driving') return 'cars';
              }
              return o.isSkinnedMesh ? 'people' : 'other';
            };
            let uploads;
            const prepare = r.compile;
            r.compile = function (obj) {
              const t = now();
              const res = prepare.apply(this, arguments);
              (window.preflight ??= []).push([t, now() - t, obj.children.length]);
              return res;
            };
            for (const key of [
              'bufferData',
              'texImage2D',
              'texSubImage2D',
              'linkProgram',
              'compileShader',
              'getUniformLocation',
              'getProgramParameter',
            ]) {
              const original = gl[key];
              gl[key] = function () {
                if (!f) return original.apply(this, arguments);
                const start = now(),
                  result = original.apply(this, arguments),
                  elapsed = now() - start;
                const data = arguments[1];
                if (key === 'bufferData' && data?.byteLength) {
                  f.bytes += data.byteLength;
                  const kind = packed.get(data);
                  if (kind) f[kind] += data.byteLength;
                  else uploads.add(data);
                }
                if (key === 'linkProgram') f.links++;
                if (key === 'getUniformLocation') f.uniforms++;
                if (key === 'linkProgram' || key === 'compileShader' || key.startsWith('get')) f.shaders += elapsed;
                else f.upload += elapsed;
                if (elapsed > 1) f.slow.push([key, +elapsed.toFixed(1), active ? names(active) : 'pre']);
                return result;
              };
            }
            r.renderBufferDirect = function (camera, scene, g, m, o) {
              if (!f) return direct.apply(this, arguments);
              active = o;
              const start = now(),
                ln = f.links,
                us = f.uniforms;
              const res = direct.apply(this, arguments),
                ms = now() - start;
              active = undefined;
              f.draw += ms;
              f.n++;
              if (ln !== f.links || ms > 1 || f.uniforms - us > 5)
                f.hot.push([
                  cityMaterials.get(m) || names(o) || m.type,
                  +ms.toFixed(1),
                  f.links - ln,
                  f.uniforms - us,
                ]);
              if (o.isSkinnedMesh) f.skin++;
              let group = inventory.get(o);
              if (!group) {
                group = category(o, m);
                inventory.set(o, group);
              }
              const part = (f.groups[group] ??= { bytes: 0, ms: 0, n: 0, links: 0, skin: 0 });
              part.n++;
              if (o.isSkinnedMesh) part.skin++;
              part.ms += ms;
              part.links += f.links - ln;
              if (group === 'bus') f.bus++;
              if (uploads.size) {
                const take = (attr) => {
                  const a = (attr?.data ?? attr)?.array;
                  if (uploads.delete(a)) part.bytes += a.byteLength;
                };
                take(g.index);
                for (const k in g.attributes) take(g.attributes[k]);
              }
              return res;
            };
            e.city.update = function () {
              if (!f) return update.apply(this, arguments);
              const start = now();
              const res = update.apply(this, arguments);
              f.city += now() - start;
              return res;
            };
            e.post.render = function (scene, cam) {
              if (!f) return render.apply(this, arguments);
              if (!window.viewTime) window.viewTime = now();
              f.pre = now() - f.start;
              f.fleet = scene.children.filter((o) => o.name.startsWith('Bus ')).length;
              f.crowd = scene.children.filter((o) => o.name === 'walking').length;
              const ans = render.apply(this, arguments);
              f.drawn = now();
              f.post = f.drawn - f.start - f.pre;
              if (!window.readyTime) {
                window.readyTime = now();
                window.home = [U.uTorch.value.x, U.uTorch.value.z];
                window.reportStart?.();
              }
              if (
                !window.moved &&
                window.inputTime &&
                Math.hypot(U.uTorch.value.x - window.home[0], U.uTorch.value.z - window.home[1]) > 0.001
              )
                window.moved = now();
              if (f.bus) window.sawBus = true;
              if (f.groups.walking?.skin) window.sawWalker = true;
              if (!window.firstComplete && e.city.pending === 0 && window.sawBus && window.sawWalker)
                window.firstComplete = now();
              return ans;
            };
            e.frame = function () {
              if (!e.streetFrame || samples.length > 600) return loop.apply(this, arguments);
              const start = now();
              uploads = new Set();
              f = {
                groups: {},
                terrainBytes: 0,
                buildingBytes: 0,
                start,
                tick: prev ? start - prev : 0,
                city: 0,
                pre: 0,
                post: 0,
                draw: 0,
                n: 0,
                links: 0,
                uniforms: 0,
                bytes: 0,
                shaders: 0,
                upload: 0,
                hot: [],
                slow: [],
                skin: 0,
                bus: 0,
              };
              const res = loop.apply(this, arguments);
              f.work = now() - start;
              if (f.n) {
                prev = start;
                f.pending = e.city.pending;
                samples.push(f);
              }
              f = undefined;
              return res;
            };
          },
        });
      });
      let start;
      const began = new Promise((resolve) => {
        start = resolve;
      });
      await page.exposeFunction('reportStart', start);
      await page.goto(origin + '/?roam=1005,-132,0.44192&camera=first&pitch=-0.16&light=dusk&torch=off', {
        waitUntil: 'domcontentloaded',
      });
      await Promise.race([began, page.waitForFunction(() => window.readyTime > 0)]);
      await page.keyboard.down('w');
      await page.waitForFunction(() => window.moved > 0);
      await page.keyboard.up('w');
      await page.waitForFunction(() => window.samples.length > 70 && window.firstComplete > 0);
      const trace = await page.evaluate(() => {
        const stats = window.samples;
        const first = (test) => stats.findIndex(test);
        const bus = first((f) => f.bus);
        const walk = first((f) => f.groups.walking?.skin);
        const fleet = first((f) => f.fleet);
        const { x, z } = window.lb.U.uTorch.value;
        const progress = ['leuven.stamps', 'leuven.postcards'].map((k) => JSON.parse(localStorage.getItem(k)));

        return {
          preflight: window.preflight,
          eventTime: window.eventTime,
          ready: window.readyTime,
          view: window.viewTime,
          complete: window.firstComplete,
          input: window.inputTime,
          moved: window.moved,
          stats: stats.slice(0, 10),
          busAt: stats[bus].drawn,
          walkAt: stats[walk].drawn,
          fleetAt: stats[fleet].start + stats[fleet].pre,
          firstBus: bus,
          firstFleet: fleet,
          firstWalk: walk,
          home: window.home,
          distance: Math.hypot(x - window.home[0], z - window.home[1]),
          progress,
        };
      });
      if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
      assert.ok(Math.hypot(trace.home[0] - 1005, trace.home[1] + 132) < 0.3);
      assert.ok(trace.distance > 0.001);
      assert.deepEqual(trace.progress, [['Boekarest'], ['Rechtestraat']]);
      assert.ok(trace.firstBus >= trace.firstFleet && trace.firstWalk >= 0 && trace.firstFleet >= 0);
      const first = trace.stats[0];
      const peak = Math.max(...trace.stats.slice(1).map((f) => f.work));
      const key = trace.moved - trace.eventTime;
      console.log(
        width,
        'first, slowest following frame, key to movement, first bus, walker, complete ms',
        ...[first.work, peak, key, trace.busAt, trace.walkAt, trace.complete].map((x) => x.toFixed(1)),
      );
      results.push({ width, ...trace });
      if (run === 0) await shot('station-' + width);
    });
  }
await writeFile(join(out, 'frames.json'), JSON.stringify(results, null, 2));
