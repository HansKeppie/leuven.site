import assert from 'node:assert/strict';
import { lightingWalk } from './lightingWalk.mjs';
import { rennesPoint, motorwayPoint } from '../../../shared/rennes.ts';

await lightingWalk('Bridge location links', async ({ page, arrive, aim, position, phone, shot }) => {
  // Intercept the write in the test context, leaving the system clipboard alone.
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        async writeText(link) {
          window.bridgeLink = link;
        },
      },
    }),
  );
  async function copy(label, touch = false) {
    const summary = page.locator('.roam-options > summary');
    const button = page.getByRole('button', { name: 'Copy location', exact: true });
    const press = async (target) => {
      if (!touch) return target.click();
      await target.scrollIntoViewIfNeeded();
      const bounds = await target.boundingBox();
      const cdp = await page.context().newCDPSession(page);
      const finger = { id: 1, x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [finger] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await cdp.detach();
    };
    await press(summary);
    await press(button);
    await page.waitForFunction(() => window.bridgeLink);
    const url = new URL(await page.evaluate(() => window.bridgeLink));
    console.log(label, url.searchParams.get('level'), url.searchParams.get('roam'));
    return url;
  }
  async function restore(label, level, touch = false) {
    const before = await position();
    const height = await page.evaluate(() => window.cam.position.y);
    const link = await copy(label, touch);
    assert.equal(link.searchParams.get('level'), level);
    await page.goto(link.href, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.street-head span:text("Free roam")');
    await page.evaluate(() => {
      const post = window.lb.e.post,
        render = post.render;
      post.render = function (scene, cam, ...args) {
        window.cam = cam;
        return render.call(this, scene, cam, ...args);
      };
    });
    await page.waitForFunction(() => window.cam && !window.lb.e.city.pending);
    await page.waitForTimeout(720);
    const after = await position();
    const y = await page.evaluate(() => window.cam.position.y);
    console.log(label, 'before and after', height, y);
    assert.ok(Math.hypot(before.x - after.x, before.z - after.z) < 0.06);
    assert.ok(Math.abs(y - height) < 0.16);
    await shot(label);
  }
  for (const [name, at, u, split] of [
    ['ring', rennesPoint, 0, 52],
    ['motorway', motorwayPoint, 6, 64],
  ]) {
    const p = at(u, 4);
    for (const upper of [true, false]) {
      const across = at(u, -20),
        along = at(30, 4);
      await arrive(p, upper ? along : across);
      await aim(upper ? across : along, -0.22);
      await page.waitForTimeout(420);
      const y = await page.evaluate(() => window.cam.position.y);
      assert.equal(y > split, upper);
      await page.keyboard.press('h');
      const level = upper ? 'upper' : 'lower';
      await restore(name + '-' + level, level);
    }
    await arrive(at(-32, 4), p);
    await page.keyboard.press('h');
    assert.equal((await copy(name + '-ramp')).searchParams.get('level'), null);
  }
  await phone(rennesPoint(0, 4), rennesPoint(0, -22));
  await page.keyboard.press('h');
  await aim(rennesPoint(28, 4), -0.14);
  await page.keyboard.press('h');
  await page.waitForTimeout(480);
  await restore('phone-below', 'lower', true);
  await page.getByRole('button', { name: 'Map', exact: true }).click();
  assert.equal(new URL(page.url()).search, '');
});
