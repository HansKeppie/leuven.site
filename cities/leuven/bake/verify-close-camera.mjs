import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { playableGrid } from '../tests/playableGrid.ts';

const [base = 'http://localhost:8787', out = 'shots/close-camera', tiers = 'mini,low,high'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const nav = playableGrid();
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const failures = [];
// These two edges of ’s Meiersstraat have small gaps between adjacent
// obstructions. Swing past each with one continuous turn, then reverse.
const routes = [
  ['walk', '139.454,182.78,1.3', 1.3, 4.12],
  ['bike', '142.1,190.63,0', 0, 1.82],
];
async function sweep(tier, [mode, drop, start, end]) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (err) => failures.push(err.message));
  const tag = tier + '-' + mode;
  try {
    if (new URL(base).protocol === 'https:') {
      await page.route('**/*', route => {
        const req = route.request(), url = new URL(req.url());
        if (req.method() !== 'GET' || url.origin !== base || url.pathname === '/api/stream') return route.abort();
        return route.continue();
      });
      await page.context().routeWebSocket('**/*', socket => socket.close());
    }
    await page.addInitScript((tier) => {
      sessionStorage.setItem('lb.force', '1');
      localStorage.setItem('leuven.multiplayer', 'off');
      localStorage.setItem('leuven.stamps', '["Boekarest"]');
      localStorage.setItem('lb.quality', JSON.stringify(tier));
    }, tier);
    await page.goto(base + '/?roam=' + drop, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.street-head span:text("Free roam")');
    if (process.env.REVISION) assert.equal(await page.evaluate(() => window.lb.revision), process.env.REVISION);
    if (mode === 'bike') {
      await page.keyboard.press('c');
      await page.waitForSelector('.street-head span:text("Cycling")');
    }
    await page.evaluate(() => {
      const { e } = window.lb;
      const draw = e.post.render;
      const trace = (window.traceBody = []);
      e.post.render = function (scene, cam, ...args) {
        const result = draw.call(this, scene, cam, ...args);
        const actor = scene.getObjectByName('Local player');
        const bag = actor?.getObjectByName('bag');
        if (bag) {
          const { x, z } = cam.position;
          trace.push({ t: e.time, yaw: cam.rotation.y, x, z, body: actor.visible, bag: actor.visible && bag.visible });
        }
        return result;
      };
    });
    const trace = () => page.evaluate(() => window.traceBody);
    await page.waitForFunction(() => window.traceBody.at(-1)?.body && window.lb.e.city.pending === 0);
    for (const [key, target] of [
      ['ArrowLeft', end],
      ['ArrowRight', start + 0.02],
    ]) {
      await page.keyboard.down(key);
      try {
        await page.waitForFunction(
          ([key, target]) => {
            const yaw = window.traceBody.at(-1).yaw;
            return key === 'ArrowLeft' ? yaw >= target : yaw <= target;
          },
          [key, target],
          { timeout: 10000 },
        );
      } finally {
        await page.keyboard.up(key);
      }
      await page.waitForTimeout(500);
    }
    const rows = await trace();
    const changes = rows.filter((r, i) => i && rows[i - 1].body !== r.body);
    const closed = rows.filter((r) => !nav.positionOpen(r)).length;
    console.log(
      tag,
      rows.length,
      'frames',
      closed,
      'closed',
      changes.map((r) => [+r.t.toFixed(2), r.body, +r.yaw.toFixed(2)]),
    );
    await writeFile(join(out, tag + '.json'), JSON.stringify(rows));
    assert.equal(closed, 0);
    assert.ok(
      rows.every((r) => r.body === r.bag),
      'pack changed independently',
    );
    assert.deepEqual(
      changes.map((r) => r.body),
      [false, true, false, true],
      'one hide and restore per turn',
    );
    assert.ok(rows.at(-1).body);
    if (mode === 'walk') {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.getByLabel('Travel motion').selectOption('reduced', { force: true });
      const cdp = await page.context().newCDPSession(page);
      const before = rows.at(-1).yaw;
      for (let i = 0; i <= 16; i++) {
        await cdp.send('Input.dispatchTouchEvent', {
          type: i === 0 ? 'touchStart' : 'touchMove',
          touchPoints: [{ x: 317 - i * 13, y: 370 }],
        });
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForFunction(a => Math.abs(window.traceBody.at(-1).yaw - a) > 0.3, before);
      assert.ok((await trace()).slice(rows.length).every(r => nav.positionOpen(r)));
      await page.screenshot({path: join(out, tag + '-touch.jpg')});
    }
    assert.equal(await page.evaluate(() => localStorage.getItem('leuven.stamps')), '["Boekarest"]');
  } finally {
    await page.close();
  }
}
try {
  for (const tier of tiers.split(','))
    for (const route of routes) {
      try {
        await sweep(tier, route);
      } catch (e) {
        failures.push(tier + ' ' + route[0] + ' ' + e.message);
      }
    }
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}
