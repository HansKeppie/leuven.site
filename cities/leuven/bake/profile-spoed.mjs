import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { emergencyRoom as room } from '../../../shared/spoed.ts';
import { clinicStop } from '../../../shared/gasthuisberg.ts';

const [origin = 'http://127.0.0.1:8787', repeats = '5'] = process.argv.slice(2);
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(new URL(origin).hostname));
assert.ok(Number.isInteger(+repeats) && +repeats >= 0);
const bus = process.argv.includes('--bus');
const { x, z, yaw } = bus ? clinicStop : room.approach;

// Observe normal render calls and the actual material doing each link.
// Avoid synchronizing the GPU and keep scene traversal outside timed spans.
function record({ tier, noParallel, fallback }) {
  if (noParallel) {
    const gl = WebGL2RenderingContext.prototype,
      get = gl.getExtension;
    gl.getExtension = function (name) {
      return name.toUpperCase() === 'KHR_PARALLEL_SHADER_COMPILE' ? null : get.call(this, name);
    };
  }
  if (fallback) window.createImageBitmap = undefined;
  sessionStorage.setItem('lb.force', '1');
  localStorage.setItem('leuven.multiplayer', 'off');
  localStorage.setItem('leuven.language.v1', 'en');
  localStorage.setItem('lb.quality', JSON.stringify(tier));
  const links = [],
    frames = [];
  window.trace = { links, frames, drivers: [], uploads: [], decoding: [] };
  // Decode latency is asynchronous. Upload time is part of the call
  // which made it. Neither can be added to frame time.
  const decode = window.createImageBitmap;
  if (decode)
    window.createImageBitmap = async function (...args) {
      const t = performance.now();
      const image = await decode.apply(window, args);
      window.trace.decoding.push([t, image.width, image.height, +(performance.now() - t).toFixed(2)]);
      return image;
    };
  let value,
    mesh = '';
  Object.defineProperty(window, 'lb', {
    configurable: true,
    get: () => value,
    set(next) {
      value = next;
      const engine = next?.e;
      if (!engine?.post) return;
      const r = engine.r,
        gl = r.getContext();
      const render = engine.post.render,
        compile = r.compile,
        link = gl.linkProgram,
        draw = r.renderBufferDirect;
      const upload = gl.texSubImage2D;
      gl.texSubImage2D = function (...args) {
        const t = performance.now();
        const result = upload.apply(this, args);
        const ms = performance.now() - t;
        if (ms > 2) window.trace.uploads.push([t, mesh, args.at(-1)?.constructor?.name, +ms.toFixed(2)]);
        return result;
      };
      gl.linkProgram = function (...args) {
        links.push([performance.now(), mesh]);
        return link.apply(this, args);
      };
      r.compile = function (root, ...args) {
        mesh = 'prepare ' + (root.children[0]?.name ?? root.name ?? '');
        try {
          return compile.call(this, root, ...args);
        } finally {
          mesh = '';
        }
      };
      r.renderBufferDirect = function (...args) {
        mesh = args[4]?.name ?? '';
        const start = performance.now();
        try {
          return draw.apply(this, args);
        } finally {
          const ms = performance.now() - start;
          if (ms > 3) window.trace.drivers.push([start, mesh, +ms.toFixed(2)]);
          mesh = '';
        }
      };
      engine.post.render = function (scene, ...args) {
        window.scene = scene;
        const t = performance.now();
        const ret = render.call(this, scene, ...args);
        frames.push([t, performance.now() - t]);
        return ret;
      };
    },
  });
}

async function run(tier) {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
  try {
    const mini = tier === 'mini';
    const page = await browser.newPage({
      viewport: mini ? { width: 320, height: 680 } : { width: 1120, height: 710 },
      hasTouch: mini,
    });
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.addInitScript(record, {
      tier,
      noParallel: process.argv.includes('--no-parallel'),
      fallback: process.argv.includes('--no-bitmaps'),
    });
    const mark = () => page.evaluate(() => performance.now());
    const settled = async () => {
      await page.waitForFunction(
        () =>
          window.scene?.getObjectByName('Spoed_Rider_Visitor') &&
          !!window.scene.getObjectByName('Spoed_Unit2_Fleet') &&
          !!window.scene.getObjectByName('Spoed_Transfer_Visitor') &&
          !window.lb.e.city.pending,
      );
      await page.waitForTimeout(500);
      const same = await page.evaluate(() => {
        const models = window.scene.getObjectsByProperty('name', 'Spoed');
        const bay = models[0];
        window.trace.bay ??= bay;
        return (
          models.length === 1 &&
          bay === window.trace.bay &&
          bay.getObjectsByProperty('isInstancedMesh', true).length === 3
        );
      });
      assert.ok(same, 'expected a single retained hospital and three instanced batches');
    };
    async function measure(name, from) {
      const data = await page.evaluate((from) => {
        const { frames, links } = window.trace;
        const a = frames.filter(([t]) => t >= from);
        const stats = (values) => {
          values.sort((a, b) => a - b);
          return [0.5, 0.95, 1].map((f) => +values[Math.floor(f * (values.length - 1))]?.toFixed(2));
        };
        const info = window.lb.e.r.info;
        const linked = links.filter(([t]) => t >= from);
        const unique = new Set(),
          assets = [];
        for (const m of window.scene.getObjectsByProperty('name', 'Spoed'))
          m.traverse((o) => {
            if (o.geometry && !unique.has(o.geometry)) {
              unique.add(o.geometry);
              for (const attr of [...Object.values(o.geometry.attributes), o.geometry.index])
                if (attr) assets.push(attr.array.byteLength);
              if (o.instanceMatrix) assets.push(o.instanceMatrix.array.byteLength);
            }
          });
        return {
          frames: a.length,
          firstFrame: a[0]?.[0],
          slowUploads: window.trace.uploads.filter((d) => d[0] >= from).map((d) => d.slice(1)),
          decodeLatency: window.trace.decoding.filter((d) => d[0] >= from).map((d) => d.slice(1)),
          wingLinks: linked.filter(([, id]) => id.startsWith('K1_')).length,
          frameMs: stats(a.slice(1).map(([t], i) => t - a[i][0])),
          renderMs: stats(a.map((p) => p[1])),
          slowDraws: window.trace.drivers.filter((d) => d[0] >= from).map((d) => d.slice(1)),
          links: linked.length,
          preparing: linked.filter(([, id]) => id.startsWith('prepare ')).map(([, id]) => id.slice(8)),
          spoedLinks: linked.filter(([, id]) => id.startsWith('Spoed')).map(([, id]) => id),
          programs: info.programs.length,
          ...info.memory,
          geometryBytes: assets.reduce((a, b) => a + b, 0),
          models: performance
            .getEntriesByType('resource')
            .filter((r) => r.name.includes('Spoed') && r.name.includes('.glb'))
            .map((r) => [new URL(r.name).pathname.split('/').pop(), r.decodedBodySize]),
        };
      }, from);
      assert.ok(data.frames > 5 && (bus || data.geometryBytes > 0));
      assert.equal(data.wingLinks, 0, 'hospital material linked on first draw');
      if (name.startsWith('return')) {
        assert.equal(data.spoedLinks.length, 0, 'linked on a return draw');
        assert.equal(data.models.length, 4, 'unexpected additional download');
      }
      console.log(JSON.stringify({ tier, name, ...data }));
    }
    await page.goto(origin + '/?roam=' + [x, z, yaw] + '&camera=first&pitch=-0.08&light=day&torch=off', {
      waitUntil: 'domcontentloaded',
    });
    await page.getByLabel('Travel motion', { exact: true }).selectOption('full', { force: true });
    await page.waitForFunction(
      () => window.scene?.getObjectByName('K1_Brick') && window.scene.getObjectByName('RunnerPortrait0'),
    );
    if (bus) {
      await page.waitForFunction(() => !window.lb.e.city.pending && window.trace.frames.length >= 35);
      await measure('bus', 0);
      assert.deepEqual(errors, []);
      return;
    }
    await settled();
    await measure('arrival', 0);
    const move = async (key, goal) => {
      await page.keyboard.down(key);
      try {
        await page.waitForFunction(
          ({ target, forward }) => {
            const { x, z } = window.lb.U.uTorch.value;
            const d = (x - target.x) * Math.sin(target.yaw) + (z - target.z) * Math.cos(target.yaw);
            return forward ? d < 0 : d > 0;
          },
          { target: room.at(0, goal), forward: key === 'w' },
          { timeout: 13000 },
        );
      } finally {
        await page.keyboard.up(key);
      }
    };
    const entry = await mark();
    await move('w', -6);
    // Look across the parked vehicles and back at the doors.
    for (const sign of [1, -1]) {
      for (let i = 0; i < 2; i++) {
        const dx = sign * 183;
        const start = page.viewportSize().width / 2 + dx / 2;
        await page.mouse.move(start, 280);
        await page.mouse.down();
        await page.mouse.move(start - dx, 280, { steps: 10 });
        await page.mouse.up();
      }
    }
    await measure('turn', entry);
    const exit = await mark();
    await move('s', 3.3);
    await measure('exit', exit);
    async function jump(query, name) {
      await page.getByRole('button', { name: 'Explore', exact: true }).click();
      await page.getByRole('searchbox').fill(query);
      const dialog = page.locator('.roam-guide[open]');
      await dialog.getByRole('button', { name, exact: true }).click();
      await dialog.waitFor({ state: 'hidden' });
    }
    for (let i = 1; i <= +repeats; i++) {
      await jump('lijn 11', clinicStop.name);
      await page.waitForFunction(() => !window.scene.getObjectByName('Spoed_Room') && !window.lb.e.city.pending);
      assert.ok(await page.evaluate(() => !window.trace.bay.parent && window.lb.U.uSpoedFloor.value.w === 0));
      const start = await mark();
      await jump('ER', 'Spoed UZ Leuven');
      await settled();
      await measure('return' + i, start);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
for (const tier of ['high', 'mini']) await run(tier);
