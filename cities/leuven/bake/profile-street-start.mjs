import { passClock } from '../../../web/src/engine/passTimings.ts';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { SourceMap } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';

// Local builds only. Run without a capture directory for the baseline.
// A capture directory enables CPU samples, GL timings and long frames.
// An optional Vite build with hidden source maps names the sampled code.
const turn = process.argv.includes('--turn');
const present = process.argv.includes('--present');
const [origin = 'http://127.0.0.1:8787', runs = '1', out, build] = process.argv
  .slice(2)
  .filter((arg) => arg !== '--turn' && arg !== '--present');
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(new URL(origin).hostname));
assert.ok(Number.isInteger(+runs) && +runs > 0);
if (present) assert.ok(out, '--present needs a capture directory');
if (out) await mkdir(out, { recursive: true });

// Install before the engine is exposed. Track when each frame starts,
// when the renderer receives it, and how much time passes between them.
// GL calls are nested inside passes. Never force a sync or sum nested spans.
function setup({ tier, detail, turn, present }) {
  sessionStorage.setItem('lb.force', '1');
  localStorage.setItem('lb.quality', JSON.stringify(tier));
  localStorage.setItem('leuven.multiplayer', 'off');
  localStorage.setItem('leuven.language.v1', 'en');
  const draws = [],
    spans = [],
    long = [];
  let engine, current, mesh;
  const uploads = [],
    firstFace = {};
  const now = () => performance.now();
  if (detail) {
    if (PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')) {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries())
          long.push({ at: e.startTime, ms: e.duration, blocked: e.blockingDuration, render: e.renderStart });
      }).observe({ type: 'long-animation-frame' });
    }
    const idle = window.requestIdleCallback;
    if (idle)
      window.requestIdleCallback = (fn, options) =>
        idle((deadline) => {
          const at = now();
          fn(deadline);
          spans.push({ name: 'idle', at, ms: now() - at });
        }, options);
  }
  function time(obj, name) {
    const original = obj[name];
    if (typeof original !== 'function') return;
    obj[name] = function (...args) {
      const at = now();
      const value = original.apply(this, args);
      const ms = now() - at;
      if (name === 'texSubImage2D' || name === 'texImage2D') {
        // Image sources for these materials use RGBA8 or sRGB8_ALPHA8.
        // Count level zero only. The driver can allocate additional mips.
        const image = args.at(-1);
        if (args[1] === 0 && image?.width && image?.height) {
          const { width, height } = image;
          const bytes = args.at(-2) === 5121 && args.at(-3) === 6408 ? width * height * 4 : undefined;
          uploads.push({
            draw: draws.length + 1,
            at,
            ms,
            width,
            height,
            bytes,
            source: image.constructor.name,
            material: mesh?.material?.name,
            mesh: mesh?.name,
          });
        }
      }
      if (ms >= 0.5) {
        const label =
          mesh &&
          (mesh.name || mesh.parent?.name || mesh.material?.name || Object.keys(mesh.geometry.attributes).join(' '));
        spans.push({ name, at, ms, mesh: label });
      }
      return value;
    };
  }
  Object.defineProperty(window, 'lb', {
    configurable: true,
    get: () => current,
    set(value) {
      current = value;
      if (!value?.e?.post || value.e === engine) return;
      engine = value.e;
      const { post, r } = engine;
      const render = post.render;
      const clock = present && window.k1Clock(r.getContext());
      if (detail) {
        for (const name of ['frame', 'shadow', 'streetReflection']) time(engine, name);
        time(engine.city, 'update');
        for (const name of ['initTexture', 'render', 'compile', 'setRenderTarget']) time(r, name);
        const direct = r.renderBufferDirect;
        r.renderBufferDirect = function (camera, scene, g, m, o, group) {
          mesh = o;
          if (!firstFace.draw && /^Runner [0-3] photographed skin/.test(m?.name)) {
            Object.assign(firstFace, { draw: draws.length + 1, at: now(), name: m.name });
          }
          try {
            return direct.call(this, camera, scene, g, m, o, group);
          } finally {
            mesh = undefined;
          }
        };
        const gl = r.getContext();
        for (const name of [
          'texSubImage2D',
          'texImage2D',
          'bufferData',
          'bufferSubData',
          'linkProgram',
          'compileShader',
          'getProgramParameter',
          'getUniformLocation',
          'getProgramInfoLog',
          'getShaderInfoLog',
          'getAttribLocation',
        ])
          time(gl, name);
      }
      post.render = function (...args) {
        if (!engine.streetFrame) return render.apply(this, args);
        const index = draws.length;
        const sample = {};
        if (clock && index < 65) {
          clock.poll();
          if (index < 16) {
            performance.mark('street-draw-' + index);
            clock.begin(sample);
          } else if (index === 64) clock.dispose();
        }
        const at = now();
        const ret = render.apply(this, args);
        const ms = now() - at;
        if (clock && index < 16) clock.end();
        // Dispatch the same relative motion immediately after draw four.
        // Keep the pointer-lock stand-in local to this one handler call.
        if (turn && draws.length === 3) {
          const look = document.querySelector('.street-look');
          Object.defineProperty(document, 'pointerLockElement', { value: look, configurable: true });
          try {
            look.onpointermove({ movementX: 782, movementY: 0 });
          } finally {
            delete document.pointerLockElement;
          }
        }
        draws.push(
          Object.assign(sample, {
            at,
            ms,
            calls: r.info.render.calls,
            programs: r.info.programs.length,
            textures: r.info.memory.textures,
          }),
        );
        return ret;
      };
      window.arrival = { draws, long, spans, firstFace, uploads };
    },
  });
}

// Attribute samples to the outermost application call. Using a single
// category per sample keeps nested loaders from counting the same work
// twice. V8 timestamps and NavigationStart use the same monotonic clock.
function samples(profile, epoch) {
  const files = new Map(),
    byId = new Map(),
    parent = new Map();
  for (const n of profile.nodes) {
    byId.set(n.id, n.callFrame);
    for (const child of n.children ?? []) parent.set(child, n.id);
  }
  function label(node) {
    const f = byId.get(node);
    const file = f.url.split('/').pop();
    if (build && file.endsWith('.js')) {
      if (!files.has(file)) {
        const path = join(build, 'assets', file + '.map');
        files.set(file, existsSync(path) ? new SourceMap(JSON.parse(readFileSync(path, 'utf8'))) : null);
      }
      const entry = files.get(file)?.findEntry(f.lineNumber, f.columnNumber);
      if (entry?.originalSource) return entry.originalSource.split('/').pop() + ':' + (entry.originalLine + 1);
    }
    return f.functionName || file || '(anonymous)';
  }
  const elapsed = new Map();
  const names = new Map();
  return (start, end) => {
    elapsed.clear();
    let at = profile.startTime / 1000 - epoch;
    for (const [i, id] of profile.samples.entries()) {
      const from = at;
      at += profile.timeDeltas[i] / 1000;
      const ms = Math.min(end, at) - Math.max(start, from);
      if (ms <= 0) continue;
      let node = id;
      while (parent.has(node) && parent.has(parent.get(node))) node = parent.get(node);
      if (!names.has(node)) names.set(node, label(node));
      const key = names.get(node);
      elapsed.set(key, (elapsed.get(key) ?? 0) + ms);
    }
    return [...elapsed.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  };
}
// Match the mark inside the animation frame on the same renderer thread.
// A presentation can arrive after another frame starts. Join on Chrome's
// animation frame id, never on whichever presentation is nearest in time.
function presentations(events, draws) {
  const shown = new Map();
  for (const e of events) if (e.name === 'AnimationFrame::Presentation' && e.args.id) shown.set(e.args.id, e.ts);
  const frames = events
    .filter((e) => e.name === 'AnimationFrame' && e.ph === 'b' && e.args.id)
    .sort((a, b) => a.ts - b.ts);
  let previous;
  return draws.slice(0, 16).map((draw, index) => {
    const mark = events.find((e) => e.name === 'street-draw-' + index);
    const here = (e) => e.pid === mark.pid && e.tid === mark.tid && e.ts <= mark.ts;
    const frame = mark && frames.findLast(here);
    const end = frame && shown.get(frame.args.id);
    const at =
      end &&
      end >= mark.ts &&
      !events.some((e) => e.name === 'AnimationFrame' && e.ph === 'e' && e.ts > frame.ts && here(e))
        ? end
        : null;
    const gap = at && previous && at > previous ? (at - previous) / 1000 : null;
    previous = at;
    return {
      draw: index + 1,
      submittedGap: index ? draw.at + draw.ms - draws[index - 1].at - draws[index - 1].ms : null,
      presentedGap: gap,
      presentation: at ? mark.args.data.startTime + (at - mark.ts) / 1000 : null,
      cpu: draw.ms,
      gpu: draw.gpuMs ?? null,
    };
  });
}
async function start(tier, trial) {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
  try {
    const page = await browser.newPage({
      viewport: tier === 'mini' ? { width: 320, height: 680 } : { width: 1120, height: 710 },
      hasTouch: tier === 'mini',
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => {
      if (/shader error|webgl.*invalid/i.test(m.text())) errors.push(m.text());
    });
    if (present) await page.addInitScript({ content: 'window.k1Clock = ' + passClock.toString() });
    await page.addInitScript(setup, { tier, detail: !!out, turn, present });
    if (build)
      await page.route('**/*', (route) => {
        const path = new URL(route.request().url()).pathname;
        if (path === '/' || path.startsWith('/assets/'))
          return route.fulfill({ path: join(build, path === '/' ? 'index.html' : path) });
        return route.continue();
      });
    const events = [];
    const cdp = out && (await page.context().newCDPSession(page));
    if (cdp) {
      await cdp.send('Performance.enable');
      await cdp.send('Profiler.enable');
      await cdp.send('Profiler.setSamplingInterval', { interval: 250 });
      await cdp.send('Profiler.start');
      if (present) {
        cdp.on('Tracing.dataCollected', ({ value }) => {
          for (const e of value)
            if (
              e.name.startsWith('street-draw-') ||
              e.name === 'AnimationFrame::Presentation' ||
              e.name === 'AnimationFrame'
            )
              events.push(e);
        });
        await cdp.send('Tracing.start', {
          categories: 'blink.user_timing,devtools.timeline',
          transferMode: 'ReportEvents',
        });
      }
    }
    await page.goto(origin + '/?roam=-1972.61316,344.61557,1.12170&camera=first&pitch=.16&light=day&torch=off', {
      waitUntil: 'domcontentloaded',
    });
    await page.waitForFunction(
      () => window.arrival?.draws.length >= 65 && performance.now() - window.arrival.draws[0].at >= 1050,
    );
    const result = await page.evaluate(() => window.arrival);
    assert.deepEqual(errors, []);
    const { draws, spans, long } = result;
    assert.ok(draws[0].calls > 0 && draws[0].programs > 0);
    assert.ok(draws.slice(1).every((d, i) => d.at >= draws[i].at));
    let profileData, display;
    if (cdp) {
      if (present) {
        const finished = new Promise((resolve) => cdp.once('Tracing.tracingComplete', resolve));
        await cdp.send('Tracing.end');
        await finished;
        display = presentations(events, draws);
      }
      const { profile } = await cdp.send('Profiler.stop');
      const { metrics } = await cdp.send('Performance.getMetrics');
      const epoch = metrics.find((m) => m.name === 'NavigationStart').value * 1000;
      assert.ok(Number.isFinite(epoch) && profile.samples?.length > 0);
      profileData = { profile, epoch };
      await writeFile(join(out, tier + '-' + trial + '.json'), JSON.stringify({ ...result, profile, epoch, display }));
    }
    const frames = draws.slice(1, 65).map((d, i) => ({
      after: i + 1,
      gap: d.at - draws[i].at,
      render: draws[i].ms,
      programs: d.programs - draws[i].programs,
      textures: d.textures - draws[i].textures,
    }));
    frames.sort((a, b) => b.gap - a.gap);
    const peak = frames[0],
      from = draws[peak.after - 1].at;
    const costs = spans.filter((s) => s.at >= from && s.at < from + peak.gap).sort((a, b) => b.ms - a.ms);
    const idle = spans.find((s) => s.name === 'idle' && s.at > draws[0].at);
    const measure = profileData && samples(profileData.profile, profileData.epoch);
    const early = measure?.(draws[0].at, draws[0].at + 1000);
    const hitch =
      measure &&
      frames.slice(0, 5).map((f) => {
        const start = draws[f.after - 1].at;
        const gl = spans.filter((s) => s.at >= start && s.at < start + f.gap && s.mesh).sort((a, b) => b.ms - a.ms)[0];
        return { after: f.after, gap: f.gap, cpu: measure(start, start + f.gap), gl };
      });
    console.log(
      JSON.stringify({
        tier,
        trial,
        turn,
        first: draws[0],
        ...(out && { firstFace: result.firstFace.at, firstFaceDraw: result.firstFace.draw }),
        firstNine: draws[9].at - draws[0].at,
        peak,
        early,
        hitch,
        display,
        p95: frames[3].gap,
        ...(out && {
          idle: idle?.at,
          slow: long.filter((s) => s.at + s.ms > draws[0].at && s.at < draws[0].at + 1000).length,
          costs: costs.slice(0, 5),
        }),
      }),
    );
  } finally {
    await browser.close();
  }
}
for (let i = 0; i < +runs; i++) for (const tier of i % 2 ? ['mini', 'high'] : ['high', 'mini']) await start(tier, i);
