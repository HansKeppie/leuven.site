import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { peacockRoom } from '../../../shared/raffat.ts';
const origin = process.argv[2] ?? 'http://localhost:8787';
const scenarios = ['key', 'click', 'touch', 'muted', 'legacy'];
const baseline = process.env.BASELINE === '1';
// Launch a new browser for each input so the previous output device cannot
// warm the next run. Sample the compressor, never system audio or a microphone.
for (const method of scenarios) {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 375, height: 760 }, hasTouch: method === 'touch' });
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    if (new URL(origin).protocol === 'https:') {
      await page.route('**/*', (route) => {
        const req = route.request(),
          url = new URL(req.url());
        if (req.method() !== 'GET' || url.origin !== origin || url.pathname === '/api/stream') return route.abort();
        return route.continue();
      });
      await page.context().routeWebSocket('**/*', (socket) => socket.close());
    }
    await page.addInitScript((method) => {
      localStorage.setItem('leuven.multiplayer', 'off');
      localStorage.setItem('leuven.stamps', '["Boekarest"]');
      localStorage.setItem('leuven.postcards', '["Rechtestraat"]');
      if (method === 'muted') localStorage.setItem('leuven.street.audio.v1', '{"muted":true}');
      window.name = 'small';
      const stats = (window.stats = {
        ctor: 0,
        contexts: 0,
        started: null,
        running: null,
        sound: null,
        photo: 0,
        copy: 0,
        images: 0,
        scene: 0,
        worst: 0,
        long: 0,
        ready: null,
      });
      const now = () => performance.now();
      for (const action of ['keydown', 'click']) {
        window.addEventListener(
          action,
          (e) => {
            if (!e.isTrusted || window.initial) return;
            window.initial = now();
            stats.start = action;
            stats.eventLag = window.initial - e.timeStamp;
          },
          { capture: true },
        );
      }
      const make = window.AudioContext;
      if (method === 'legacy') delete make.prototype.setSinkId;
      const select = make.prototype.setSinkId;
      stats.routed = !!select && 'sinkId' in make.prototype;
      if (select)
        make.prototype.setSinkId = async function (id) {
          stats.output = id;
          await select.call(this, id);
          stats.connected = now() - window.initial;
        };
      window.AudioContext = class extends make {
        constructor(...args) {
          const t = now();
          super(...args);
          stats.ctor += now() - t;
          stats.contexts++;
          window.context = this;
          stats.rate = this.sampleRate;
          stats.allowed = navigator.userActivation.hasBeenActive;
          if (this.state === 'running') stats.running = now() - window.initial;
          this.addEventListener('statechange', () => {
            if (this.state === 'running') stats.running ??= now() - window.initial;
          });
        }
      };
      const connect = AudioNode.prototype.connect;
      AudioNode.prototype.connect = function (node, ...args) {
        if (this instanceof DynamicsCompressorNode && node === this.context.destination) {
          window.meter = this.context.createAnalyser();
          window.meter.fftSize = 1024;
          connect.call(this, window.meter);
        }
        return connect.call(this, node, ...args);
      };
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        stats.started ??= now() - window.initial;
        return start.apply(this, args);
      };
    }, method);
    const p = peacockRoom.entry;
    await page.goto(origin + '/?roam=' + [p.x, p.z, p.yaw] + '&camera=first&pitch=-0.16&light=day');
    const start = page.getByRole('button', { name: 'Find your table (F)', exact: true });
    await start.waitFor();
    await page.waitForFunction(() => window.lb.e.city.pending === 0);
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    await page.waitForTimeout(620);
    await page.evaluate(() => {
      const stats = window.stats;
      const panel = document.querySelector('.reservation-card');
      const picture = panel.querySelector('canvas');
      const post = window.lb.e.post,
        render = post.render,
        copy = CanvasRenderingContext2D.prototype.drawImage;
      let street;
      const now = () => performance.now();
      post.render = function (...args) {
        street ??= args[1];
        const t = now();
        const ret = render.apply(this, args);
        if (window.initial) {
          const d = now() - t;
          if (args[1] === street) stats.scene = Math.max(stats.scene, d);
          else stats.photo += d;
        }
        return ret;
      };
      CanvasRenderingContext2D.prototype.drawImage = function (...args) {
        const t = now();
        copy.apply(this, args);
        if (this.canvas === picture && args[0] === window.lb.e.canvas) {
          stats.images++;
          stats.copy += now() - t;
        }
      };
      const samples = new Float32Array(1024);
      let last;
      function frame(t) {
        if (window.initial) {
          const age = now() - window.initial,
            delta = t - last;
          stats.worst = Math.max(stats.worst, delta);
          if (delta > 25) stats.long++;
          if (stats.images && panel.open && getComputedStyle(picture).visibility === 'visible') stats.ready ??= age;
          if (window.meter && stats.sound === null) {
            window.meter.getFloatTimeDomainData(samples);
            if (samples.some((x) => Math.abs(x) > 1e-6)) stats.sound = age;
          }
          if (age > 810) {
            window.done = true;
            return;
          }
        }
        last = t;
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
    await page.waitForTimeout(183);
    if (method === 'touch') await start.tap();
    else if (method === 'click') await start.click();
    else await page.keyboard.press('f');
    await page.waitForFunction(() => window.done, undefined, { timeout: 5000 });
    const stats = await page.evaluate(() => window.stats);
    console.log(
      method,
      JSON.stringify(stats, (k, v) => (typeof v === 'number' ? Math.round(v * 10) / 10 : v)),
    );
    assert.equal(stats.images, 1);
    assert.ok(stats.ready > 0);
    assert.deepEqual(errors, []);
    if (method === 'key' || method === 'legacy') {
      assert.equal(stats.contexts, 1);
      assert.ok(stats.sound > 0 && stats.allowed);
      if (!baseline && stats.routed) {
        assert.equal(stats.output, '');
        assert.ok(stats.connected > 0 && stats.started >= stats.connected);
      }
    } else {
      assert.equal(stats.sound, null);
      if (!baseline) assert.equal(stats.contexts, 0);
    }
    assert.deepEqual(await page.evaluate(() => [localStorage['leuven.stamps'], localStorage['leuven.postcards']]), [
      '["Boekarest"]',
      '["Rechtestraat"]',
    ]);
  } finally {
    await browser.close();
  }
}
