import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const [base = 'http://localhost:8787', out = '/tmp/leuven-cyclist-prompt', filter = ''] = process.argv.slice(2);
const measure = process.argv.includes('--measure');
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
// These are ordinary links and controls. Don't pick a model, stop a
// rider or change the simulated time. Measure what is actually on screen.
const cases = [
  ['right', '-149.64,439.84,1.36', false],
  ['left', '-150.23,442.58,1.36', true],
  ['centre', '-149.85,440.82,1.36', false],
  ['pavement', '902.49,-122.91,-1.318', true],
  ['walk', '-149.48,439.06,-1.78', false],
  ['front', '-150.23,442.58,-1.78', true],
  ['ignore', '-149.64,439.84,1.36', false],
  ['leave', '-150.23,442.58,1.36', false],
];
async function run([label, drop, touch]) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 800 } : { width: 960, height: 680 },
    isMobile: touch,
    hasTouch: touch,
  });
  const shot = (name) => page.screenshot({ path: join(out, label + '-' + name + '.jpg'), quality: 86 });
  const button = page.getByRole('button', { name: 'Take bicycle (E)', exact: true });
  page.setDefaultTimeout(28000);
  page.on('pageerror', (err) => errors.push(err.message));
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
    localStorage.setItem('leuven.walkTips.v1', 'seen');
  });
  try {
    await page.goto(base + '/?roam=' + drop, { waitUntil: 'domcontentloaded' });
    await page.locator('.street-head span').first().filter({ hasText: 'Free roam' }).waitFor();
    await page.evaluate(() => {
      const { e, U } = window.lb;
      const render = e.post.render;
      const started = e.time;
      const rows = (window.promptFrames = []);
      e.post.render = function (scene, cam, ...args) {
        const p = U.uTorch.value;
        const cyclists = scene.children
          .filter((r) => r.visible && (r.name === 'cycling' || r.name === 'Taken bicycle'))
          .map((r) => ({
            id: r.userData.trafficId,
            distance: Math.hypot(r.position.x - p.x, r.position.z - p.z),
            passedBy: (r.position.x - p.x) * Math.cos(r.rotation.y) - (r.position.z - p.z) * Math.sin(r.rotation.y),
            taken: r.name === 'Taken bicycle',
          }))
          .sort((a, b) => a.distance - b.distance);
        const visible = [...document.querySelectorAll('.roam-interact button')].some(
          (b) => b.textContent === 'Take bicycle (E)' && b.offsetWidth > 0 && !b.disabled,
        );
        rows.push({ time: e.time - started, visible, ...cyclists[0] });
        return render.call(this, scene, cam, ...args);
      };
    });
    const until = (fn) => page.waitForFunction(fn);
    if (label === 'walk') {
      await until(() => window.promptFrames.at(-1)?.distance < 6);
      await page.keyboard.down('w');
      await until(() => window.promptFrames.at(-1)?.distance < 2.8);
      await page.keyboard.up('w');
    }
    if (measure) {
      await until(() => window.promptFrames.at(-1)?.time > 10);
    } else if (label === 'ignore') {
      await button.waitFor();
      await until(() => {
        const rows = window.promptFrames,
          first = rows.find((r) => r.visible),
          last = rows.at(-1);
        return first && !last.visible && first.id === last.id && last.passedBy > 1.8;
      });
    } else if (label === 'leave') {
      await button.waitFor();
      await page.keyboard.down('w');
      await until(() => window.promptFrames.at(-1)?.distance > 5);
      await page.keyboard.up('w');
      assert.ok(!(await button.isVisible()), 'walking away clears the prompt');
    } else {
      await button.waitFor();
      await until(() => {
        const a = window.promptFrames;
        return a.at(-1).time - a.find((r) => r.visible).time > 1.5;
      });
      if (label === 'centre') {
        await page.keyboard.down('a');
        await page.waitForTimeout(170);
        await page.keyboard.up('a');
      }
      await shot('offer');
      assert.ok(await button.isVisible(), 'still selectable after a reaction delay');
      if (touch) await button.tap();
      else await page.keyboard.press('e');
      await page.locator('.street-head span').first().filter({ hasText: 'Cycling' }).waitFor({ timeout: 9000 });
      await shot('riding');
    }
    const rows = await page.evaluate(() => window.promptFrames);
    let length = 0,
      start;
    for (const r of rows) {
      if (!r.visible) {
        start = undefined;
        continue;
      }
      start ??= r.time;
      length = Math.max(length, r.time - start);
    }
    console.log(
      'Transitions',
      rows
        .filter((r, i) => i > 0 && r.visible !== rows[i - 1].visible)
        .map((r) => [r.time.toFixed(2), r.visible, r.id, r.distance?.toFixed(2)])
        .slice(0, 8),
    );
    const first = rows.find((r) => r.visible);
    console.log(
      label,
      JSON.stringify({
        window: +length.toFixed(2),
        first: first?.id,
        range: first?.distance,
        min: Math.min(...rows.map((r) => r.distance ?? Infinity)),
      }),
    );
    if (!measure) {
      if (label === 'leave') {
        assert.ok(first && !rows.some((r) => r.taken), 'walking away leaves the rider in charge');
        return;
      }
      assert.ok(length > 1.45, 'reaction time');
      if (label === 'ignore')
        assert.ok(
          first.passedBy < 0 && rows.at(-1).passedBy > 1.8 && !rows.some((r) => r.taken),
          'ignored rider passes',
        );
      else assert.equal(rows.find((r) => r.taken)?.id, first.id, 'same bicycle');
    }
  } catch (err) {
    console.error(label, await page.evaluate(() => window.promptFrames?.slice(-1)));
    await shot('error');
    throw err;
  } finally {
    await page.close();
  }
}
try {
  for (const entry of cases) if (new RegExp(filter).test(entry[0])) await run(entry);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
