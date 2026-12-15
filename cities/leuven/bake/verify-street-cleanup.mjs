import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [origin = 'http://127.0.0.1:8787', out = 'shots/street-cleanup'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 820, height: 540 } });
page.setDefaultTimeout(75000);
const tools = await page.context().newCDPSession(page);
const errors = [];
page.on('pageerror', (err) => errors.push(err.message));
const button = (name) => page.getByRole('button', { name, exact: true });
const snapshot = () => page.evaluate(() => ({ ...window.audit }));

// Inspect actual registrations, including listeners removed by AbortSignal.
// Track function identity weakly so the check cannot retain old sessions.
async function listeners() {
  const { result, exceptionDetails } = await tools.send('Runtime.evaluate', {
    includeCommandLineAPI: true,
    returnByValue: true,
    expression: `(() => {
      const ids = window.handlerIds ??= new WeakMap();
      window.nextHandler ??= 0;
      const entries = [];
      for (const [name, node] of Object.entries({ window, document, body: document.body, canvas: window.lb.e.canvas, visualViewport })) {
        for (const [type, handlers] of Object.entries(getEventListeners(node))) {
          if (!/^(key|mouse|touch|pointer|wheel|blur|visibilitychange|pagehide|pageshow|resize|scroll)/.test(type)) continue;
          for (const { listener, useCapture } of handlers) {
            if (!ids.has(listener)) ids.set(listener, ++window.nextHandler);
            entries.push([name, type, useCapture, ids.get(listener)]);
          }
        }
      }
      return entries.sort();
    })()`,
  });
  assert.equal(exceptionDetails, undefined, JSON.stringify(exceptionDetails));
  return result.value;
}

try {
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
    const audit = window.audit = { contexts: 0, closed: 0, starts: 0, camera: 0, streetFrames: 0, mapFrames: 0 };
    window.AudioContext = new Proxy(AudioContext, {
      construct(target, args) {
        const ctx = new target(...args);
        audit.contexts++;
        function changed() {
          if (ctx.state !== 'closed') return;
          ctx.removeEventListener('statechange', changed);
          audit.closed++;
        }
        ctx.addEventListener('statechange', changed);
        return ctx;
      },
    });
    for (const source of [AudioBufferSourceNode, OscillatorNode]) {
      const start = source.prototype.start;
      source.prototype.start = function (...args) {
        audit.starts++;
        return start.apply(this, args);
      };
    }
    document.addEventListener('click', (event) => {
      if (event.target.closest('button[title="Change camera (V)"]')) audit.camera++;
    }, true);
  });
  await page.goto(origin + '/#95,73,650,40,52', { waitUntil: 'domcontentloaded' });
  await button('Free roam').waitFor();
  await page.waitForFunction(() => window.lb?.e.city.loadedOnce && !document.querySelector('.boot'));
  await page.evaluate(() => {
    const { e } = window.lb;
    const render = e.post.render;
    e.post.render = function (scene, ...args) {
      if (scene === e.scene) window.audit.mapFrames++;
      else window.audit.streetFrames++;
      return render.call(this, scene, ...args);
    };
  });
  const baseline = await listeners();
  const report = [];
  for (let visit = 1; visit <= 20; visit++) {
    const before = await snapshot();
    await button('Free roam').click();
    await page.waitForSelector('.street-head span:text("Free roam")');
    await button('First person').waitFor();
    const active = await listeners();
    const added = active.filter(([target, type]) => target === 'window' && type === 'keydown').length -
      baseline.filter(([target, type]) => target === 'window' && type === 'keydown').length;
    assert.equal(added, 1, 'Expected one street keydown handler');
    await page.keyboard.press('v');
    await button('Third person').waitFor();
    await page.waitForFunction((previous) => window.audit.starts > previous, before.starts);
    const street = await snapshot();
    assert.equal(street.camera, visit);
    assert.equal(street.contexts, visit);
    assert.ok(street.streetFrames > before.streetFrames);
    if (visit % 2) await button('Map').click();
    else await page.keyboard.press('Escape');
    await page.waitForFunction((n) => window.lb.e.streetFrame === null && !document.querySelector('.street-ui') &&
      window.lb.U.uStreet.value === 0 && window.audit.closed === n, visit);
    const left = await snapshot();
    await page.keyboard.press('v');
    await page.waitForFunction((n) => window.audit.mapFrames >= n + 4, left.mapFrames);
    const map = await snapshot();
    assert.deepEqual(await listeners(), baseline, 'Stale input handler on exit ' + visit);
    assert.equal(map.camera, visit);
    assert.equal(map.contexts, visit);
    assert.equal(map.closed, visit);
    assert.equal(map.starts, left.starts);
    assert.equal(map.streetFrames, left.streetFrames);
    const row = { visit, actions: map.camera, closed: map.closed, inputs: active.length - baseline.length,
      streetFrames: map.streetFrames - before.streetFrames, mapFrames: map.mapFrames - left.mapFrames };
    report.push(row);
    console.log(JSON.stringify(row));
    await writeFile(join(out, 'sessions.json'), JSON.stringify(report, null, 2));
  }
  assert.deepEqual(errors, []);
} catch (error) {
  console.error(await snapshot());
  await page.screenshot({ path: join(out, 'failed.jpg') });
  throw error;
} finally {
  await browser.close();
}
