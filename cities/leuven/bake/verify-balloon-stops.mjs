import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { views } from '../../../web/src/game/balloon.ts';
import { basketFloor } from '../../../web/src/game/basketMotion.ts';
import { boardingLawn } from '../../../shared/arenberg.ts';

const [base = 'http://localhost:8787', out = '/tmp/leuven-balloon-stops'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 716 }, hasTouch: true });
  page.on('pageerror', (err) => errors.push(err.message));
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
    localStorage.setItem('leuven.flightTips.v1', 'seen');
  });
  const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 86 });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const menu = page.getByLabel('Balloon stops');
  await page.goto(base + '/?roam=' + [boardingLawn.x, boardingLawn.z, boardingLawn.yaw].join(','), {
    waitUntil: 'domcontentloaded',
  });
  await button('Fly balloon (E)').waitFor();
  assert.equal(await menu.isVisible(), false);
  await page.evaluate((floor) => {
    const { e, U } = window.lb;
    const post = e.post,
      render = post.render;
    const rows = (window.basketRows = []);
    const flight = (window.release = []);
    let balloon, pilot;
    post.render = function (scene, cam, ...args) {
      balloon ??= scene.getObjectByName('Luchtballon');
      pilot ??= scene.getObjectByName('Local player');
      const { x, y, z } = U.uTorch.value;
      if (document.querySelector('.street-ui.on-balloon')) {
        const foot = balloon.worldToLocal(pilot.getWorldPosition(pilot.position.clone()));
        const p = balloon.position;
        rows.push({
          x,
          z,
          y: y - 1.43,
          time: e.time,
          visible: balloon.visible,
          seat: Math.hypot(foot.x, foot.y - floor, foot.z + 0.542),
          error: Math.hypot(p.x - x, p.z - z, p.y - y + 1.43),
        });
      } else if (rows.length && !flight.length) flight.push({ x, z, y: y - 1.43 });
      return render.call(this, scene, cam, ...args);
    };
  }, basketFloor);
  await button('Fly balloon (E)').tap();
  await menu.waitFor();
  assert.deepEqual(
    (await menu.locator('option').allTextContents()).slice(1),
    views.map((v) => v.name),
  );
  const stop = async (index) => {
    await menu.selectOption({ label: views[index].name });
    await button('Resume (F)').waitFor();
    await page.waitForFunction(
      ({ x, z }) => Math.hypot(window.basketRows.at(-1).x - x, window.basketRows.at(-1).z - z) < 0.001,
      views[index],
    );
  };
  await stop(6);
  await shot('vaartkom');
  await button('Basket view').tap();
  await stop(2);
  await button('Outside view').tap();
  await page.setViewportSize({ width: 360, height: 740 });
  await stop(4);
  await shot('ladeuze');
  await stop(6);
  await page.waitForFunction(
    () => window.basketRows.at(-1).time - window.basketRows.findLast((r) => r.x !== -11).time > 6.25,
  );
  await button('Resume (F)').tap();
  await page.waitForFunction(
    ({ x, z }) => Math.hypot(window.basketRows.at(-1).x - x, window.basketRows.at(-1).z - z) > 8,
    views[6],
  );
  await shot('towards-kruidtuin');
  await button('Paraglide (E)').tap();
  await menu.waitFor({ state: 'hidden' });
  await page.waitForFunction(() => window.release.length > 0);
  const { rows, release } = await page.evaluate(() => ({ rows: window.basketRows, release: window.release[0] }));
  const last = rows.at(-1);
  const max = (key) => Math.max(...rows.map((r) => r[key]));
  const jump = Math.hypot(last.x - release.x, last.z - release.z, last.y - release.y);
  console.log({ frames: rows.length, seat: max('seat'), error: max('error'), jump, last, release });
  assert.ok(max('error') < 0.001 && max('seat') < 0.001 && rows.every((r) => r.visible));
  assert.ok(jump < 1.6);
  await page.locator('.street-head span').first().filter({ hasText: 'Paraglide' }).waitFor();
  await shot('glider');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
