import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [base = 'http://127.0.0.1:8797', out = 'shots/organ-entry', option] = process.argv.slice(2);
assert.ok(!option || option === '--baseline');
const url = new URL(base);
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(url.hostname));
url.search = '?roam=979,-127,2.04';
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 900, height: 600 }, serviceWorkers: 'block' });
const errors = [];
page.on('pageerror', (err) => errors.push(err.message));
const button = (name) => page.getByRole('button', { name, exact: true });
try {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.goto(url.href, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-head span:text("Free roam")');
  await page.waitForFunction(() => window.lb.e.city.groundLoaded(979, -127) && !window.lb.e.city.pending);
  await button('Explore').click();
  const play = button('Play organ · Sint-Michielskerk');
  await play.waitFor();
  await play.evaluate((entry) => {
    const { e } = window.lb;
    const gl = e.r.getContext();
    const trace = window.trace = { frames: [], tones: [] };
    const now = () => performance.now();
    let phase = 'other', frame;
    entry.addEventListener('click', () => { trace.at = now(); }, { capture: true });
    const tick = e.frame;
    e.frame = function (...args) {
      if (!trace.at) return tick.apply(this, args);
      frame = { start: now(), passes: {}, uploads: [] };
      const result = tick.apply(this, args);
      frame.end = now();
      trace.frames.push(frame);
      frame = undefined;
      return result;
    };
    function observe(target, method, name) {
      const original = target[method];
      target[method] = function (...args) {
        if (!frame) return original.apply(this, args);
        const start = now();
        if (method === 'render') {
          window.scene = args[0];
          frame.nave = args[1].layers.mask === 64;
        }
        phase = frame.nave ? 'nave' : name;
        const result = original.apply(this, args);
        frame.passes[phase] = now() - start;
        if (frame.nave) trace.firstDraw ??= now();
        phase = 'other';
        return result;
      };
    }
    observe(e, 'streetShadow', 'shadow');
    observe(e, 'streetReflection', 'reflection');
    observe(e.post, 'render', 'street');
    for (const name of ['bufferData', 'bufferSubData', 'texImage2D', 'texSubImage2D']) {
      const original = gl[name];
      gl[name] = function (...args) {
        const start = now();
        const result = original.apply(this, args);
        if (frame) {
          const data = name === 'bufferData' ? args[1] : name === 'bufferSubData' ? args[2] : args.at(-1);
          const bytes = typeof data === 'number' ? data : data?.byteLength ?? 4 * (data?.width ?? 0) * (data?.height ?? 0);
          const print = (data?.width === 384 && data.height === 576) || (data?.width === 360 && data.height === 270);
          frame.uploads.push({ name, phase, bytes, print, elapsed: now() - start });
        }
        return result;
      };
    }
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      // Exclude the much lower traffic oscillators from the street.
      if (this.type === 'custom' && this.frequency.value > 200 && document.querySelector('.organ-console[open]')) {
        const note = { hz: Math.round(this.frequency.value), ended: false, at: now() };
        trace.tones.push(note);
        this.addEventListener('ended', () => { note.ended = true; });
      }
      return start.apply(this, args);
    };
  });
  await play.click();
  await button('Leave organ').waitFor();
  for (const key of 'adg') await page.keyboard.down(key);
  await page.waitForFunction(() => document.querySelectorAll('.organ-console button.lit').length === 3);
  assert.deepEqual(await page.evaluate(() => window.trace.tones.filter((n) => !n.ended).map((n) => n.hz)), [262, 330, 392]);
  for (const key of 'adg') await page.keyboard.up(key);
  await page.waitForFunction(() => window.trace.tones.every((n) => n.ended) && window.trace.frames.filter((f) => f.nave).length >= 6);
  const trace = await page.evaluate(() => {
    const root = window.scene.getObjectByName('Sint-Michielskerk');
    const nave = root.getObjectByName('Vredeskerk');
    const chairs = nave.getObjectByName('Stoel');
    const roof = root.getObjectByName('LeienDaken');
    const placements = new Set();
    for (let i = 0; i < chairs.count; i++) {
      const matrix = chairs.matrix.clone();
      chairs.getMatrixAt(i, matrix);
      placements.add(matrix.elements.slice(12, 15).join(','));
    }
    roof.computeBoundingBox();
    const draw = roof.onBeforeRender;
    roof.onBeforeRender = function (...args) {
      if (args[2].isPerspectiveCamera && args[2].layers.mask === 1) window.roofSeen = true;
      return draw.apply(this, args);
    };
    return {
      ...window.trace,
      revision: window.lb.revision,
      gpu: window.lb.e.gpu,
      chairs: chairs.count, placements: placements.size,
      pipes: nave.getObjectByName('Pijpwerk').count, arches: nave.getObjectByName('Gordelboog').count,
      roof: roof.boundingBox.max.y, browser: navigator.userAgent,
      downloaded: performance.getEntriesByType('resource').filter((r) => r.name.includes('/SintMichiel.glb')).map((r) => r.startTime),
      art: performance.getEntriesByType('resource').some((r) => r.name.includes('/Kunsten.glb')),
    };
  });
  await writeFile(join(out, 'trace.json'), JSON.stringify(trace, null, 2));
  assert.deepEqual([trace.chairs, trace.placements, trace.pipes, trace.arches], [294, 294, 102, 7]);
  assert.ok(trace.roof > 28 && trace.roof < 29);
  assert.equal(trace.downloaded.length, 1);
  assert.ok(trace.downloaded[0] >= trace.at);
  const frames = trace.frames.slice(0, trace.frames.findIndex((f) => f.nave) + 6);
  const indoor = frames.filter((f) => f.nave);
  const uploads = indoor.flatMap((f) => f.uploads);
  const amounts = Object.fromEntries(['shadow', 'nave', 'other'].map((name) => {
    const calls = uploads.filter((u) => u.phase === name);
    return [name, { calls: calls.length, bytes: calls.reduce((n, u) => n + u.bytes, 0), ms: calls.reduce((n, u) => n + u.elapsed, 0) }];
  }));
  const summary = {
    entry: Math.round(trace.firstDraw - trace.at), firstFrame: Math.round(indoor[0].end - indoor[0].start),
    firstNote: Math.round(trace.tones[0].at - trace.at),
    longFrames: frames.filter((f) => f.end - f.start > 50).length,
    peak: Math.round(Math.max(...frames.map((f) => f.end - f.start))),
    artwork: frames.flatMap((f) => f.uploads).filter((u) => u.print).reduce((sum, u) => sum + u.bytes, 0),
    streetUploads: frames.filter((f) => !f.nave).flatMap((f) => f.uploads).reduce((sum, u) => sum + u.bytes, 0),
    amounts, roof: trace.roof, chairs: trace.placements,
  };
  console.log(summary);
  await writeFile(join(out, 'summary.json'), JSON.stringify(summary, null, 2));
  if (option !== '--baseline') {
    assert.equal(trace.art, false);
    assert.equal(summary.artwork, 0);
    assert.equal(amounts.shadow.calls, 0);
  }
  await page.screenshot({ path: join(out, 'organ.jpg'), quality: 87 });
  await button('Leave organ').click();
  await button('Exit church (Z)').click();
  await page.waitForFunction(() => window.roofSeen);
  await page.screenshot({ path: join(out, 'outside.jpg'), quality: 87 });
  await button('Explore').click();
  await button('M Leuven').click();
  await button('Enter M Leuven (E)').waitFor();
  // The trip to M must still install both sets of posters and all three flags.
  const decorations = await page.evaluate(() => {
    const sizes = [];
    for (const name of ['M Leuven', 'Bondgenotenlaan 21 · 30CC/Schouwburg']) {
      const group = window.scene.getObjectByName(name);
      for (const child of group.children) {
        const canvas = child.material?.map?.image;
        if (canvas instanceof HTMLCanvasElement) sizes.push([canvas.width, canvas.height].join('x'));
      }
    }
    return sizes;
  });
  assert.equal(decorations.filter((s) => s === '384x576').length, 6);
  assert.equal(decorations.filter((s) => s === '360x270').length, 3);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
