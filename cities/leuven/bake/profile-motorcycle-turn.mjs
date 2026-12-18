import { chromium } from 'playwright';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const [origin = 'http://127.0.0.1:8787', count = '1', ...archives] = process.argv.slice(2);
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(new URL(origin).hostname));
assert.ok(Number.isInteger(+count) && +count > 0);

// In the test context only. Observe the actual GL draw, not just the
// Three material selection. Never request synchronous link status.
async function turn() {
  const { e } = window.lb;
  const { r, post } = e,
    gl = r.getContext();
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const originals = new Map(),
    programs = new Map(),
    pending = new Set();
  const frames = [],
    stalls = [];
  const now = () => +performance.now().toFixed(2);
  let frame = -1,
    active = '',
    current;
  const stamp = () => ({ frame, ms: now(), object: active });
  function hook(name, fn) {
    const original = gl[name];
    originals.set(name, original);
    gl[name] = function (...args) {
      return fn(original, args);
    };
  }
  function poll(program) {
    if (!parallel || !pending.has(program)) return;
    if (gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
      programs.get(program).ready = stamp();
      pending.delete(program);
    }
  }
  hook('linkProgram', (original, args) => {
    const program = args[0];
    const record = { id: programs.size, link: stamp() };
    programs.set(program, record);
    original.apply(gl, args);
    if (parallel) {
      pending.add(program);
      poll(program);
    }
  });
  hook('deleteProgram', (original, args) => {
    pending.delete(args[0]);
    original.apply(gl, args);
  });
  hook('useProgram', (original, args) => {
    current = args[0];
    original.apply(gl, args);
  });
  for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
    hook(name, (original, args) => {
      const q = programs.get(current);
      if (q && !q.draw) {
        poll(current);
        q.draw = stamp();
      }
      return original.apply(gl, args);
    });
  }
  for (const name of [
    'getProgramInfoLog',
    'getShaderInfoLog',
    'getUniformLocation',
    'getProgramParameter',
    'getActiveUniform',
  ]) {
    hook(name, (original, args) => {
      const start = performance.now();
      const ret = original.apply(gl, args);
      const cost = performance.now() - start;
      if (cost > 1) stalls.push({ ...stamp(), name, cost: +cost.toFixed(2), id: programs.get(args[0])?.id });
      return ret;
    });
  }
  const draw = r.renderBufferDirect,
    render = post.render;
  const saved = window.cam.quaternion.clone();
  r.renderBufferDirect = function (camera, scene, geometry, mat, object) {
    active = object.name || object.parent?.name || mat.name || mat.type;
    const start = performance.now();
    try {
      return draw.apply(this, arguments);
    } finally {
      const cost = performance.now() - start;
      if (cost > 5) stalls.push({ ...stamp(), name: 'renderBufferDirect', cost: +cost.toFixed(2) });
      active = '';
    }
  };
  try {
    await new Promise((resolve) => {
      post.render = function (scene, cam, ...args) {
        frame++;
        const start = now();
        saved.copy(cam.quaternion);
        cam.rotateY(0.65 * Math.sin((frame * Math.PI) / 60));
        cam.updateMatrixWorld(true);
        try {
          render.call(this, scene, cam, ...args);
        } finally {
          cam.quaternion.copy(saved);
          cam.updateMatrixWorld(true);
        }
        for (const program of pending) poll(program);
        frames.push({ frame, start, cpu: +(now() - start).toFixed(2) });
        if (frame === 120) resolve();
      };
    });
    const intervals = frames
      .slice(0, 120)
      .map((q, i) => ({ ...q, interval: +(frames[i + 1].start - q.start).toFixed(2) }));
    const sorted = intervals.map((q) => q.interval).sort((a, b) => a - b);
    return {
      version: document.querySelector('script[type=module]').src.split('/').pop(),
      parallel: !!parallel,
      tier: e.tier,
      median: sorted[59],
      p95: sorted[113],
      worst: sorted[119],
      misses: intervals.filter((q) => q.interval > 25),
      programs: Array.from(programs.values()),
      stalls,
    };
  } finally {
    for (const [name, fn] of originals) gl[name] = fn;
    r.renderBufferDirect = draw;
    post.render = render;
  }
}

async function trial(archive, disable) {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 1120, height: 710 } });
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (m) => {
      if (/shader error|webgl.*invalid/i.test(m.text())) errors.push(m.text());
    });
    await page.addInitScript((disable) => {
      sessionStorage.setItem('lb.force', '1');
      localStorage.setItem('lb.quality', '"high"');
      localStorage.setItem('leuven.multiplayer', 'off');
      localStorage.setItem('leuven.language.v1', 'en');
      if (!disable) return;
      const gl = WebGL2RenderingContext.prototype,
        get = gl.getExtension;
      gl.getExtension = function (name) {
        return name === 'KHR_parallel_shader_compile' ? null : get.apply(this, arguments);
      };
    }, disable);
    // Compare saved production bundles on one map and one local server.
    // The test runner must not serve arbitrary paths from the archive.
    if (archive)
      await page.route('**/*', (route) => {
        const url = new URL(route.request().url()),
          path = url.pathname;
        if (url.origin === new URL(origin).origin && (path === '/' || /^\/assets\/[\w.-]+$/.test(path)))
          return route.fulfill({ path: join(archive, path === '/' ? 'index.html' : path) });
        return route.continue();
      });
    await page.goto(origin + '/?roam=94.26742,75.98340,2.96706&camera=first&pitch=0.16&light=night&torch=off', {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForSelector('.street-head span:text("Free roam")');
    const select = (name, value) => page.getByLabel(name, { exact: true }).selectOption(value, { force: true });
    await select('Weather', 'rain');
    await select('Travel motion', 'full');
    await page.waitForFunction(() => !window.lb.e.city.pending);
    await page.getByRole('button', { name: 'Ride motorcycle (E)', exact: true }).waitFor();
    await page.keyboard.press('e');
    await page.waitForFunction(() => window.lb.U.uTorch.value.w > 110);
    await page.evaluate(() => {
      const post = window.lb.e.post,
        render = post.render;
      post.render = function (scene, cam, ...args) {
        window.cam = cam;
        post.render = render;
        return render.call(this, scene, cam, ...args);
      };
    });
    await page.waitForTimeout(1200);
    const result = await page.evaluate(turn);
    assert.deepEqual(errors, []);
    assert.equal(result.tier, 'high');
    if (disable) assert.equal(result.parallel, false);
    return result;
  } finally {
    await browser.close();
  }
}

// Alternate the order to keep first-run effects from favouring a build.
const versions = archives.length ? archives : [undefined];
for (let i = 0; i < +count; i++) {
  for (const disable of i % 2 ? [true, false] : [false, true]) {
    for (const archive of (i + Number(disable)) % 2 ? [...versions].reverse() : versions) {
      console.log(JSON.stringify({ trial: i + 1, disable, ...(await trial(archive, disable)) }));
    }
  }
}
