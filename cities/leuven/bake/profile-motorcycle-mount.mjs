import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const [origin = 'http://127.0.0.1:8787', count = '1'] = process.argv.slice(2);
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(new URL(origin).hostname));
assert.ok(Number.isInteger(+count) && +count > 0);

// In the profiling browser only. Do not query the driver for completion.
// Record the calls that the page already makes, grouped by the current draw.
function observe(tier) {
  sessionStorage.setItem('lb.force', '1');
  localStorage.setItem('leuven.multiplayer', 'off');
  localStorage.setItem('leuven.language.v1', 'en');
  localStorage.setItem('lb.quality', JSON.stringify(tier));
  const now = () => +performance.now().toFixed(2);
  const data = (window.mountTrace = { marks: {}, long: [], calls: [], slow: [], supported: [] });
  const Context = window.AudioContext;
  data.sound = [];
  window.AudioContext = class extends Context {
    constructor(...args) {
      const start = now();
      super(...args);
      const row = {
        start,
        ms: +(now() - start).toFixed(2),
        routed: args[0]?.sinkId?.type === 'none',
        state: this.state,
      };
      data.sound.push(row);
      this.addEventListener('statechange', () => {
        row.state = this.state;
      });
    }
  };
  const route = Context.prototype.setSinkId;
  if (route)
    Context.prototype.setSinkId = async function (id) {
      const value = await route.call(this, id);
      if (id === '') mark('connected');
      return value;
    };
  const mark = (name) => {
    data.marks[name] ??= now();
  };
  for (const type of ['long-animation-frame', 'longtask']) {
    if (!PerformanceObserver.supportedEntryTypes.includes(type)) continue;
    data.supported.push(type);
    new PerformanceObserver((list) => {
      for (const e of list.getEntries())
        data.long.push({
          type,
          start: +e.startTime.toFixed(2),
          duration: +e.duration.toFixed(2),
          blocking: e.blockingDuration,
          render: e.renderStart,
          scripts: e.scripts
            ?.filter((s) => s.duration > 6)
            .map((s) => [s.invoker, s.sourceFunctionName, s.sourceCharPosition, s.duration]),
        });
    }).observe({ type, buffered: true });
  }
  window.addEventListener('keydown', (e) => mark(e.code), true);
  document.addEventListener('visibilitychange', () => mark(document.visibilityState));
  let draw = '',
    last = now(),
    wrapped = false;
  const gl = WebGL2RenderingContext.prototype;
  for (const name of [
    'compileShader',
    'linkProgram',
    'getProgramInfoLog',
    'getShaderInfoLog',
    'getProgramParameter',
    'getUniformLocation',
    'texImage2D',
    'texSubImage2D',
    'bufferData',
    'readPixels',
    'finish',
  ]) {
    const fn = gl[name];
    gl[name] = function (...args) {
      const start = performance.now();
      const result = fn.apply(this, args);
      const ms = performance.now() - start;
      if (ms > 2.5 || name === 'linkProgram')
        data.calls.push({ name, draw, start: +start.toFixed(2), ms: +ms.toFixed(2) });
      return result;
    };
  }
  function tick() {
    const t = now();
    if (t - last > 25) data.slow.push({ start: last, interval: +(t - last).toFixed(2) });
    last = t;
    const game = window.lb;
    if (game?.e && !wrapped) {
      wrapped = true;
      mark('engine');
      const { post, r } = game.e,
        render = post.render,
        direct = r.renderBufferDirect;
      r.renderBufferDirect = function (camera, scene, geometry, mat, obj) {
        const previous = draw;
        draw = obj.name || obj.parent?.name || mat.name || mat.type;
        try {
          return direct.apply(this, arguments);
        } finally {
          draw = previous;
        }
      };
      post.render = function () {
        mark('render');
        const start = now();
        try {
          return render.apply(this, arguments);
        } finally {
          const ms = now() - start;
          if (ms > 15) data.calls.push({ name: 'post.render', start, ms: +ms.toFixed(2) });
          if (game.U.uTorch.value.w > 110) mark('lamp');
          if (data.marks.KeyW && Math.hypot(game.U.uTorch.value.x - data.x, game.U.uTorch.value.z - data.z) > 0.03)
            mark('moving');
        }
      };
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
async function run(tier, mode) {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
  try {
    const page = await browser.newPage({
      viewport: tier === 'mini' ? { width: 320, height: 680 } : { width: 1120, height: 710 },
    });
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (m) => {
      if (/shader error|webgl.*invalid/i.test(m.text())) errors.push(m.text());
    });
    await page.addInitScript(observe, tier);
    await page.goto(origin + '/?roam=94.26742,75.98340,2.96706&camera=first&pitch=0.16&light=night&torch=off', {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForSelector('.street-head span:text("Free roam")');
    const select = (name, value) => page.getByLabel(name, { exact: true }).selectOption(value, { force: true });
    await select('Weather', 'rain');
    await select('Travel motion', 'full');
    await page.waitForFunction(() => !window.lb.e.city.pending);
    await page.getByRole('button', { name: 'Ride motorcycle (E)', exact: true }).waitFor();
    await page.evaluate(() => (window.mountTrace.marks.ready = performance.now()));
    if (mode === 'settled') await page.waitForTimeout(2400);
    await page.evaluate(() => (window.mountTrace.marks.start = performance.now()));
    if (mode !== 'walking') {
      await page.keyboard.press('e');
      await page.waitForFunction(() => !!window.mountTrace.marks.lamp);
    }
    await page.evaluate(() => {
      const { x, z } = window.lb.U.uTorch.value;
      Object.assign(window.mountTrace, { x, z });
    });
    await page.keyboard.down('w');
    try {
      await page.waitForFunction(() => !!window.mountTrace.marks.moving, null, { timeout: 3500 });
    } finally {
      await page.keyboard.up('w');
    }
    await page.waitForTimeout(1450);
    const trace = await page.evaluate(() => {
      const a = window.mountTrace;
      a.programs = window.lb.e.r.info.programs.length;
      a.tier = window.lb.e.tier;
      a.version = document.querySelector('script[type=module]').src.split('/').pop();
      a.models = performance
        .getEntriesByType('resource')
        .filter((e) => e.name.includes('Motorcycles.glb'))
        .map((e) => [e.startTime, e.responseEnd]);
      return a;
    });
    assert.equal(trace.tier, tier);
    assert.equal(trace.sound.length, 1);
    assert.equal(trace.sound[0].state, 'running');
    if (trace.sound[0].routed) assert.ok(trace.marks.connected);
    assert.ok(!trace.marks.hidden);
    assert.deepEqual(errors, []);
    return trace;
  } finally {
    await browser.close();
  }
}
for (let trial = 0; trial < +count; trial++) {
  const modes = ['early', 'settled', 'walking'];
  for (let j = 0; j < 3; j++)
    for (const tier of (trial + j) % 2 ? ['mini', 'high'] : ['high', 'mini']) {
      const mode = modes[(trial + j) % 3];
      console.log(JSON.stringify({ trial: trial + 1, mode, ...(await run(tier, mode)) }));
    }
}
