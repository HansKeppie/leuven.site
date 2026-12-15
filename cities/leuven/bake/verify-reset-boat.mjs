import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { landing, north, south, localQuay } from '../../../shared/vaartkom.ts';
import { afloat } from '../../../web/src/game/boating.ts';

const [base = 'http://localhost:8787', out = '/tmp/leuven-reset-boat'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
const page = await browser.newPage({ viewport: { width: 1060, height: 705 }, hasTouch: true });
page.setDefaultTimeout(75000);
page.on('pageerror', (err) => errors.push(err.message));
const button = (name) => page.getByRole('button', { name, exact: true });
const status = (text) => page.locator('.street-head span').first().filter({ hasText: text }).waitFor();
const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 83 });
const point = () => page.evaluate(() => window.hull);
try {
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', '"mini"');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.vaartkom', '25.2');
  });
  await page.goto(base + '/?roam=' + [landing.x, landing.z, landing.yaw].join(','), { waitUntil: 'domcontentloaded' });
  await button('Pilot boat (E)').waitFor();
  await page.evaluate(() => {
    const { e, U } = window.lb;
    const post = e.post,
      render = post.render;
    let boat;
    post.render = function (scene, cam, ...args) {
      boat ??= scene.getObjectByName('Vaarplezier');
      if (boat) {
        const { x, z } = U.uTorch.value;
        window.hull = {
          time: e.time,
          u: boat.position.x,
          d: boat.position.z,
          heading: -Math.PI / 2 - boat.rotation.y,
          x,
          z,
        };
      }
      return render.call(this, scene, cam, ...args);
    };
  });
  const reset = async (touch) => {
    if (touch) await button('Reset boat (F)').tap();
    else await page.keyboard.press('f');
    await status(/Electric boat · 0 km\/h · Best 25.2 s/);
    const { x, z, u, d, heading } = await point();
    const p = localQuay(x, z);
    assert.ok(Math.hypot(p.u - u, p.d - d) < 0.001);
    assert.ok(Math.abs((north(u) + south(u)) / 2 - d) < 0.001);
    assert.ok(afloat(u, d, heading) && Math.abs(heading) < 0.001);
    assert.equal(await page.evaluate(() => localStorage.getItem('leuven.vaartkom')), '25.2');
  };
  await page.keyboard.press('e');
  await status('Electric boat');
  await page.keyboard.press('z');
  await status('Gate 1');
  await page.keyboard.down('s');
  await status('Reverse or turn');
  await page.keyboard.up('s');
  console.log('Timed run at pier', await point());
  await reset(false);
  await page.keyboard.down('w');
  await page.keyboard.down('Shift');
  await page.waitForFunction(() => window.hull.u > 262);
  await page.keyboard.up('w');
  await page.keyboard.up('Shift');
  await reset(false);
  for (const [side, sign] of [
    ['south', 1],
    ['north', -1],
  ]) {
    for (const [drive, key, direction] of [
      ['forward', 'w', 1],
      ['reverse', 's', -1],
    ]) {
      const turn = sign * direction > 0 ? 'd' : 'a';
      await page.keyboard.down(turn);
      await page.waitForFunction(() => Math.abs(window.hull.heading) > 1.3);
      await page.keyboard.up(turn);
      await page.waitForFunction((t) => window.hull.time - t > 0.8, (await point()).time);
      await page.keyboard.down(key);
      await status('Reverse or turn');
      await page.keyboard.up(key);
      const { u, d, heading } = await point();
      const gap = sign === 1 ? south(u) - d : d - north(u);
      console.log({ side, drive, gap, u, d, heading });
      assert.ok(gap > 2.8 && gap < 3.9 && afloat(u, d, heading));
      await shot(side + '-' + drive);
      await reset(direction === 1);
    }
  }
  await page.setViewportSize({ width: 360, height: 740 });
  await button('Buoy run (Z)').tap();
  await page.keyboard.down('w');
  await status(/Gate 1.*1\.\d s/);
  await page.keyboard.up('w');
  await shot('race');
  await reset(true);
  await shot('reset');
  await button('Return to quay (E)').tap();
  await button('Pilot boat (E)').waitFor();
  assert.ok(!(await button('Reset boat (F)').isVisible()));
  assert.deepEqual(errors, []);
} catch (e) {
  console.error(await point(), await page.locator('.street-head span').first().textContent());
  await shot('failed');
  throw e;
} finally {
  await browser.close();
}
